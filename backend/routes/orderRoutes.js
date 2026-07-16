const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { sendOrderConfirmation, sendDeliveryStatusNotification } = require('../services/emailService');

const router = express.Router();
router.use(authenticate);

const parsedCancelWindow = Number.parseInt(process.env.ORDER_CANCEL_WINDOW_SECONDS || '300', 10);
const ORDER_CANCEL_WINDOW_SECONDS = Number.isFinite(parsedCancelWindow) && parsedCancelWindow >= 30
  ? parsedCancelWindow
  : 300;
const CUSTOMER_CANCELLABLE_STATUSES = new Set(['Pending', 'Payment Confirmed', 'Processing']);

function orderCode() {
  return 'NB-' + Date.now().toString().slice(-8) + '-' + Math.floor(Math.random() * 900 + 100);
}

function paymentReference() {
  return 'PAY-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(Math.random() * 9000 + 1000);
}

function getPaymentState(paymentMethod) {
  if (paymentMethod === 'Card Payment') {
    return {
      paymentStatus: 'Paid',
      orderStatus: 'Payment Confirmed',
      paymentReference: paymentReference(),
      paidAt: new Date()
    };
  }
  return {
    paymentStatus: 'Pay on Delivery',
    orderStatus: 'Processing',
    paymentReference: null,
    paidAt: null
  };
}

router.get('/my', async (req, res, next) => {
  try {
    const [orders] = await pool.query(
      `SELECT orders.*,
              GREATEST(
                0,
                ? - GREATEST(0, TIMESTAMPDIFF(SECOND, created_at, NOW()))
              ) AS cancel_seconds_remaining
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [ORDER_CANCEL_WINDOW_SECONDS, req.user.id]
    );
    for (const order of orders) {
      const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
      const [history] = await pool.query(
        'SELECT status, note, changed_by_role, created_at FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC, id ASC',
        [order.id]
      );
      order.items = items;
      order.history = history;
      order.cancel_window_seconds = ORDER_CANCEL_WINDOW_SECONDS;
      order.cancel_seconds_remaining = Number(order.cancel_seconds_remaining || 0);
      order.can_cancel = CUSTOMER_CANCELLABLE_STATUSES.has(order.status) && order.cancel_seconds_remaining > 0;
    }
    res.json(orders);
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  const connection = await pool.getConnection();
  let savedOrder = null;
  try {
    const { items = [], customer = {}, paymentMethod = 'Cash on Delivery', paymentCompleted = false } = req.body;
    if (!Array.isArray(items) || !items.length) {
      connection.release();
      return res.status(400).json({ message: 'Cart is empty' });
    }

    const allowedPayments = ['Cash on Delivery', 'Card Payment'];
    if (!allowedPayments.includes(paymentMethod)) {
      connection.release();
      return res.status(400).json({ message: 'Invalid payment method' });
    }
    if (paymentMethod === 'Card Payment' && paymentCompleted !== true) {
      connection.release();
      return res.status(400).json({ message: 'Card payment was not completed' });
    }

    await connection.beginTransaction();
    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const quantity = Number(item.quantity || 1);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        throw new Error('Invalid cart quantity');
      }

      if (item.type === 'plant') {
        const [rows] = await connection.query(
          'SELECT id, name, price, discount_price, stock, image_url FROM plants WHERE id = ? AND status = ? FOR UPDATE',
          [item.id, 'active']
        );
        if (!rows.length) throw new Error('Plant not found');
        const plant = rows[0];
        if (Number(plant.stock) < quantity) throw new Error(`${plant.name} stock is not enough`);
        const price = Number(plant.discount_price || plant.price);
        subtotal += price * quantity;
        orderItems.push({ type: 'plant', id: plant.id, name: plant.name, price, quantity, image_url: plant.image_url });
        await connection.query('UPDATE plants SET stock = stock - ? WHERE id = ?', [quantity, plant.id]);
      } else if (item.type === 'package') {
        const [rows] = await connection.query(
          'SELECT id, name, price, stock, image_url FROM plant_packages WHERE id = ? AND status = ? FOR UPDATE',
          [item.id, 'active']
        );
        if (!rows.length) throw new Error('Package not found');
        const pack = rows[0];
        if (Number(pack.stock) < quantity) throw new Error(`${pack.name} stock is not enough`);
        const price = Number(pack.price);
        subtotal += price * quantity;
        orderItems.push({ type: 'package', id: pack.id, name: pack.name, price, quantity, image_url: pack.image_url });
        await connection.query('UPDATE plant_packages SET stock = stock - ? WHERE id = ?', [quantity, pack.id]);
      } else {
        throw new Error('Invalid item type in cart');
      }
    }

    if (!orderItems.length) throw new Error('No valid items found in cart');

    const deliveryFee = subtotal >= 5000 ? 0 : 450;
    const total = subtotal + deliveryFee;
    const code = orderCode();
    const customerName = String(customer.fullName || req.user.full_name || '').trim();
    const email = String(customer.email || req.user.email || '').trim();
    const phone = String(customer.phone || req.user.phone || '').trim();
    const address = String(customer.address || req.user.address || '').trim();
    const city = String(customer.city || req.user.city || '').trim();

    if (!customerName || !email || !phone || !address || !city) {
      throw new Error('Complete customer and delivery details are required');
    }

    const payment = getPaymentState(paymentMethod);
    const [result] = await connection.query(
      `INSERT INTO orders (
        order_code, user_id, customer_name, email, phone, address, city,
        subtotal, delivery_fee, total, payment_method, payment_status,
        payment_reference, payment_paid_at, status, customer_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code, req.user.id, customerName, email, phone, address, city,
        subtotal, deliveryFee, total, paymentMethod, payment.paymentStatus,
        payment.paymentReference, payment.paidAt, payment.orderStatus, customer.notes || null
      ]
    );

    for (const oi of orderItems) {
      await connection.query(
        `INSERT INTO order_items (order_id, item_type, item_id, name, price, quantity, image_url)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [result.insertId, oi.type, oi.id, oi.name, oi.price, oi.quantity, oi.image_url]
      );
    }

    await connection.query(
      `INSERT INTO order_status_history (order_id, status, note, changed_by_user_id, changed_by_role)
       VALUES (?, ?, ?, ?, ?)`,
      [
        result.insertId,
        payment.orderStatus,
        payment.paymentStatus === 'Paid'
          ? 'Order placed and demo payment completed successfully.'
          : 'Order placed with Cash on Delivery.',
        req.user.id,
        'customer'
      ]
    );

    await connection.commit();
    savedOrder = {
      id: result.insertId,
      order_code: code,
      customer_name: customerName,
      email,
      phone,
      address,
      city,
      payment_method: paymentMethod,
      payment_status: payment.paymentStatus,
      payment_reference: payment.paymentReference,
      status: payment.orderStatus,
      subtotal,
      delivery_fee: deliveryFee,
      total,
      items: orderItems
    };
  } catch (error) {
    try { await connection.rollback(); } catch (_) {}
    connection.release();
    return next(error);
  }
  connection.release();

  let emailResult = {
    status: 'skipped',
    message: 'Order confirmation email was not sent.'
  };

  try {
    emailResult = await sendOrderConfirmation({
      to: savedOrder.email,
      customerName: savedOrder.customer_name,
      orderCode: savedOrder.order_code,
      paymentMethod: savedOrder.payment_method,
      paymentStatus: savedOrder.payment_status,
      paymentReference: savedOrder.payment_reference,
      orderStatus: savedOrder.status,
      total: savedOrder.total,
      subtotal: savedOrder.subtotal,
      deliveryFee: savedOrder.delivery_fee,
      items: savedOrder.items,
      address: savedOrder.address,
      city: savedOrder.city,
      phone: savedOrder.phone
    });
  } catch (emailError) {
    console.error('Order confirmation email error:', emailError.message || emailError);
    emailResult = {
      status: 'failed',
      message: emailError.message || 'Failed to send order confirmation email.'
    };
  }

  res.status(201).json({
    success: true,
    message: savedOrder.payment_status === 'Paid'
      ? 'Payment successful and order placed successfully.'
      : 'Order placed successfully. Payment will be collected on delivery.',
    orderId: savedOrder.id,
    orderCode: savedOrder.order_code,
    status: savedOrder.status,
    payment_method: savedOrder.payment_method,
    paymentStatus: savedOrder.payment_status,
    paymentReference: savedOrder.payment_reference,
    total: savedOrder.total,
    items: savedOrder.items,
    email: emailResult,
    cancelWindowSeconds: ORDER_CANCEL_WINDOW_SECONDS,
    cancelSecondsRemaining: ORDER_CANCEL_WINDOW_SECONDS
  });
});

router.post('/:id/cancel', async (req, res, next) => {
  const connection = await pool.getConnection();
  let cancelledOrder = null;
  let orderItems = [];
  let cancelNote = '';

  try {
    await connection.beginTransaction();

    const [orderRows] = await connection.query(
      'SELECT * FROM orders WHERE id = ? AND user_id = ? FOR UPDATE',
      [req.params.id, req.user.id]
    );
    if (!orderRows.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }

    const currentOrder = orderRows[0];
    if (currentOrder.status === 'Cancelled') {
      await connection.rollback();
      return res.status(409).json({ message: 'This order is already cancelled' });
    }
    if (!CUSTOMER_CANCELLABLE_STATUSES.has(currentOrder.status)) {
      await connection.rollback();
      return res.status(409).json({
        message: `This order cannot be cancelled because it is already ${currentOrder.status}`
      });
    }

    const [[clock]] = await connection.query(
      'SELECT GREATEST(0, TIMESTAMPDIFF(SECOND, created_at, NOW())) AS elapsed_seconds FROM orders WHERE id = ?',
      [currentOrder.id]
    );
    const elapsedSeconds = Number(clock?.elapsed_seconds || 0);
    const remainingSeconds = Math.max(0, ORDER_CANCEL_WINDOW_SECONDS - elapsedSeconds);
    if (remainingSeconds <= 0) {
      await connection.rollback();
      return res.status(409).json({
        message: `The ${Math.ceil(ORDER_CANCEL_WINDOW_SECONDS / 60)} minute cancellation period has ended`,
        cancelSecondsRemaining: 0
      });
    }

    const [items] = await connection.query('SELECT * FROM order_items WHERE order_id = ? FOR UPDATE', [currentOrder.id]);
    orderItems = items;

    for (const item of orderItems) {
      if (item.item_type === 'plant') {
        await connection.query('UPDATE plants SET stock = stock + ? WHERE id = ?', [item.quantity, item.item_id]);
      } else if (item.item_type === 'package') {
        await connection.query('UPDATE plant_packages SET stock = stock + ? WHERE id = ?', [item.quantity, item.item_id]);
      }
    }

    cancelNote = currentOrder.payment_status === 'Paid'
      ? 'Customer cancelled the order within the allowed time. Stock was restored. The demo paid amount requires refund handling.'
      : 'Customer cancelled the order within the allowed time. Reserved stock was restored.';

    await connection.query(
      `UPDATE orders
       SET status = 'Cancelled',
           delivery_user_id = NULL,
           delivery_assigned_at = NULL,
           delivery_notes = ?
       WHERE id = ?`,
      [cancelNote, currentOrder.id]
    );

    await connection.query(
      `INSERT INTO order_status_history (order_id, status, note, changed_by_user_id, changed_by_role)
       VALUES (?, 'Cancelled', ?, ?, 'customer')`,
      [currentOrder.id, cancelNote, req.user.id]
    );

    if (currentOrder.delivery_user_id) {
      const [[remaining]] = await connection.query(
        "SELECT COUNT(*) AS count FROM orders WHERE delivery_user_id = ? AND status NOT IN ('Delivered','Cancelled')",
        [currentOrder.delivery_user_id]
      );
      await connection.query(
        'UPDATE users SET delivery_status = ? WHERE id = ?',
        [Number(remaining.count) > 0 ? 'busy' : 'available', currentOrder.delivery_user_id]
      );
    }

    const [freshRows] = await connection.query('SELECT * FROM orders WHERE id = ?', [currentOrder.id]);
    cancelledOrder = freshRows[0];
    await connection.commit();
  } catch (error) {
    try { await connection.rollback(); } catch (_) {}
    return next(error);
  } finally {
    connection.release();
  }

  const email = await sendDeliveryStatusNotification({
    order: cancelledOrder,
    status: 'Cancelled',
    notes: cancelNote
  });

  res.json({
    success: true,
    message: 'Order cancelled successfully. Reserved stock was restored.',
    order: { ...cancelledOrder, items: orderItems },
    email
  });
});

module.exports = router;
