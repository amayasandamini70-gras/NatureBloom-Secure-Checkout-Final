const express = require('express');
const pool = require('../config/db');
const { authenticate, requireDelivery } = require('../middleware/auth');
const {
  sendDeliveryStatusNotification
} = require('../services/emailService');

const router = express.Router();

router.use(authenticate, requireDelivery);

const DELIVERY_STATUSES = [
  'Processing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered'
];

const OPEN_ORDER_STATUSES = [
  'Payment Confirmed',
  'Processing',
  'Ready for Delivery'
];

/**
 * Attach order items to an order.
 */
async function attachItems(order, connection = pool) {
  const [items] = await connection.query(
    'SELECT * FROM order_items WHERE order_id = ?',
    [order.id]
  );

  order.items = items;

  return order;
}

/**
 * Count active orders assigned to a delivery person.
 */
async function activeOrderCount(userId, connection = pool) {
  const [[row]] = await connection.query(
    `SELECT COUNT(*) AS count
     FROM orders
     WHERE delivery_user_id = ?
       AND status NOT IN ('Delivered', 'Cancelled')`,
    [userId]
  );

  return Number(row.count || 0);
}

/**
 * Get delivery person's information.
 */
async function getDeliveryPerson(userId, connection = pool) {
  const [rows] = await connection.query(
    `SELECT id, full_name, email, phone
     FROM users
     WHERE id = ?
       AND role = 'delivery'`,
    [userId]
  );

  return rows[0] || null;
}

/**
 * Delivery dashboard.
 */
router.get('/dashboard', async (req, res, next) => {
  try {
    const activeCount = await activeOrderCount(req.user.id);

    const effectiveAvailability =
      activeCount > 0
        ? 'busy'
        : req.user.delivery_status || 'offline';

    if (effectiveAvailability !== req.user.delivery_status) {
      await pool.query(
        'UPDATE users SET delivery_status = ? WHERE id = ?',
        [effectiveAvailability, req.user.id]
      );
    }

    const [[assigned]] = await pool.query(
      `SELECT COUNT(*) AS count
       FROM orders
       WHERE delivery_user_id = ?`,
      [req.user.id]
    );

    const [[outForDelivery]] = await pool.query(
      `SELECT COUNT(*) AS count
       FROM orders
       WHERE delivery_user_id = ?
         AND status = 'Out for Delivery'`,
      [req.user.id]
    );

    const [[delivered]] = await pool.query(
      `SELECT COUNT(*) AS count
       FROM orders
       WHERE delivery_user_id = ?
         AND status = 'Delivered'`,
      [req.user.id]
    );

    const [[availableOrders]] = await pool.query(
      `SELECT COUNT(*) AS count
       FROM orders
       WHERE delivery_user_id IS NULL
         AND status IN (
           ${OPEN_ORDER_STATUSES.map(() => '?').join(',')}
         )`,
      OPEN_ORDER_STATUSES
    );

    const [latest] = await pool.query(
      `SELECT *
       FROM orders
       WHERE delivery_user_id = ?
       ORDER BY FIELD(
         status,
         'Out for Delivery',
         'Ready for Delivery',
         'Processing',
         'Payment Confirmed',
         'Pending',
         'Delivered',
         'Cancelled'
       ),
       created_at DESC
       LIMIT 6`,
      [req.user.id]
    );

    return res.json({
      availability: effectiveAvailability,

      cards: {
        assigned: Number(assigned.count || 0),
        active: activeCount,
        outForDelivery: Number(outForDelivery.count || 0),
        delivered: Number(delivered.count || 0),
        availableOrders: Number(availableOrders.count || 0)
      },

      latest
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * Change delivery person's availability.
 */
router.put('/availability', async (req, res, next) => {
  try {
    const requested = req.body?.status;

    if (!['available', 'offline'].includes(requested)) {
      return res.status(400).json({
        message: 'Availability must be available or offline'
      });
    }

    const active = await activeOrderCount(req.user.id);

    if (requested === 'available' && active > 0) {
      await pool.query(
        `UPDATE users
         SET delivery_status = 'busy'
         WHERE id = ?`,
        [req.user.id]
      );

      return res.status(409).json({
        message:
          'Complete your active delivery before becoming available again'
      });
    }

    await pool.query(
      `UPDATE users
       SET delivery_status = ?
       WHERE id = ?`,
      [requested, req.user.id]
    );

    return res.json({
      success: true,
      availability: requested,
      message:
        requested === 'available'
          ? 'You are now available for new orders'
          : 'You are now offline'
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * Get all orders that have not yet been claimed.
 */
router.get('/available-orders', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         id,
         order_code,
         customer_name,
         email,
         phone,
         address,
         city,
         subtotal,
         delivery_fee,
         total,
         payment_method,
         payment_status,
         status,
         customer_notes,
         delivery_notes,
         created_at
       FROM orders
       WHERE delivery_user_id IS NULL
         AND status IN (
           ${OPEN_ORDER_STATUSES.map(() => '?').join(',')}
         )
       ORDER BY FIELD(
         status,
         'Ready for Delivery',
         'Processing',
         'Payment Confirmed'
       ),
       created_at ASC
       LIMIT 30`,
      OPEN_ORDER_STATUSES
    );

    for (const order of rows) {
      await attachItems(order);
    }

    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

/**
 * Allow an available delivery person to claim an order.
 */
router.post('/available-orders/:id/claim', async (req, res, next) => {
  const connection = await pool.getConnection();

  let claimedOrder = null;
  let deliveryPerson = null;

  try {
    await connection.beginTransaction();

    const [users] = await connection.query(
      `SELECT
         id,
         full_name,
         email,
         phone,
         delivery_status
       FROM users
       WHERE id = ?
         AND role = 'delivery'
       FOR UPDATE`,
      [req.user.id]
    );

    if (!users.length) {
      await connection.rollback();

      return res.status(403).json({
        message: 'Delivery staff account not found'
      });
    }

    deliveryPerson = users[0];

    const active = await activeOrderCount(
      req.user.id,
      connection
    );

    if (
      active > 0 ||
      deliveryPerson.delivery_status === 'busy'
    ) {
      await connection.query(
        `UPDATE users
         SET delivery_status = 'busy'
         WHERE id = ?`,
        [req.user.id]
      );

      await connection.commit();

      return res.status(409).json({
        message:
          'You already have an active order. Complete it before accepting another one.'
      });
    }

    if (deliveryPerson.delivery_status !== 'available') {
      await connection.rollback();

      return res.status(409).json({
        message:
          'Set yourself as Available before accepting an order'
      });
    }

    const [orders] = await connection.query(
      `SELECT *
       FROM orders
       WHERE id = ?
       FOR UPDATE`,
      [req.params.id]
    );

    if (!orders.length) {
      await connection.rollback();

      return res.status(404).json({
        message: 'Order not found'
      });
    }

    const order = orders[0];

    if (order.delivery_user_id) {
      await connection.rollback();

      return res.status(409).json({
        message:
          'Another delivery person has already accepted this order'
      });
    }

    if (!OPEN_ORDER_STATUSES.includes(order.status)) {
      await connection.rollback();

      return res.status(409).json({
        message:
          'This order is no longer available for delivery'
      });
    }

    const nextStatus =
      order.status === 'Payment Confirmed'
        ? 'Processing'
        : order.status;

    const [updateResult] = await connection.query(
      `UPDATE orders
       SET
         delivery_user_id = ?,
         delivery_assigned_at = NOW(),
         status = ?
       WHERE id = ?
         AND delivery_user_id IS NULL`,
      [
        req.user.id,
        nextStatus,
        order.id
      ]
    );

    if (updateResult.affectedRows === 0) {
      await connection.rollback();

      return res.status(409).json({
        message:
          'Another delivery person has already accepted this order'
      });
    }

    await connection.query(
      `UPDATE users
       SET delivery_status = 'busy'
       WHERE id = ?`,
      [req.user.id]
    );

    await connection.query(
      `INSERT INTO order_status_history
       (
         order_id,
         status,
         note,
         changed_by_user_id,
         changed_by_role
       )
       VALUES (?, ?, ?, ?, 'delivery')`,
      [
        order.id,
        nextStatus,
        `${deliveryPerson.full_name} accepted the delivery order.`,
        req.user.id
      ]
    );

    await connection.commit();

    claimedOrder = {
      ...order,
      status: nextStatus,
      delivery_user_id: req.user.id
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch (_) {
      // Ignore rollback errors.
    }

    return next(error);
  } finally {
    connection.release();
  }

  try {
    const email = await sendDeliveryStatusNotification({
      order: claimedOrder,
      status: claimedOrder.status,
      deliveryPerson,
      notes:
        `${deliveryPerson.full_name} accepted your order ` +
        'and will manage the delivery.'
    });

    return res.json({
      success: true,
      orderId: claimedOrder.id,
      email,
      message:
        `${claimedOrder.order_code} accepted successfully. ` +
        'It is now in My Deliveries.'
    });
  } catch (emailError) {
    console.error(
      'Delivery claim email error:',
      emailError
    );

    return res.json({
      success: true,
      orderId: claimedOrder.id,
      email: {
        status: 'failed',
        message:
          'Order accepted, but the notification email could not be sent.'
      },
      message:
        `${claimedOrder.order_code} accepted successfully. ` +
        'It is now in My Deliveries.'
    });
  }
});

/**
 * Get orders assigned to the logged-in delivery person.
 */
router.get('/orders', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT *
       FROM orders
       WHERE delivery_user_id = ?
       ORDER BY FIELD(
         status,
         'Out for Delivery',
         'Ready for Delivery',
         'Processing',
         'Payment Confirmed',
         'Pending',
         'Delivered',
         'Cancelled'
       ),
       created_at DESC`,
      [req.user.id]
    );

    for (const order of rows) {
      await attachItems(order);
    }

    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

/**
 * Update the status of an assigned delivery order.
 */
router.put('/orders/:id/status', async (req, res, next) => {
  const connection = await pool.getConnection();

  let updatedOrder = null;
  let deliveryPerson = null;
  let changed = false;

  // Must be defined outside the try block because it is also
  // used when sending the email after the transaction finishes.
  let deliveryNotes = '';

  try {
    const {
      status,
      delivery_notes = '',
      estimated_delivery = null
    } = req.body || {};

    deliveryNotes = delivery_notes;

    if (!DELIVERY_STATUSES.includes(status)) {
      return res.status(400).json({
        message: 'Invalid delivery status'
      });
    }

    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT *
       FROM orders
       WHERE id = ?
       FOR UPDATE`,
      [req.params.id]
    );

    if (!rows.length) {
      await connection.rollback();

      return res.status(404).json({
        message: 'Order not found'
      });
    }

    const currentOrder = rows[0];

    if (
      Number(currentOrder.delivery_user_id) !==
      Number(req.user.id)
    ) {
      await connection.rollback();

      return res.status(403).json({
        message: 'This order is not assigned to you'
      });
    }

    if (currentOrder.status === 'Delivered') {
      await connection.rollback();

      return res.status(409).json({
        message: 'Delivered orders cannot be changed'
      });
    }

    if (
      currentOrder.status === status &&
      !deliveryNotes &&
      !estimated_delivery
    ) {
      await connection.rollback();

      return res.json({
        success: true,
        message: `Order is already ${status}`,
        email: {
          status: 'skipped'
        }
      });
    }

    const pickedSql =
      status === 'Out for Delivery'
        ? `
          , picked_up_at =
              COALESCE(picked_up_at, NOW())
        `
        : '';

    const deliveredSql =
      status === 'Delivered'
        ? `
          , delivered_at =
              COALESCE(delivered_at, NOW())
        `
        : '';

    const paymentSql =
      status === 'Delivered' &&
      currentOrder.payment_method === 'Cash on Delivery'
        ? `
          , payment_status = 'Paid'
          , payment_paid_at =
              COALESCE(payment_paid_at, NOW())
          , payment_reference =
              COALESCE(
                payment_reference,
                CONCAT('COD-', order_code)
              )
        `
        : '';

    await connection.query(
      `UPDATE orders
       SET
         status = ?,
         delivery_notes =
           COALESCE(
             NULLIF(?, ''),
             delivery_notes
           ),
         estimated_delivery =
           COALESCE(
             ?,
             estimated_delivery
           )
         ${pickedSql}
         ${deliveredSql}
         ${paymentSql}
       WHERE id = ?
         AND delivery_user_id = ?`,
      [
        status,
        deliveryNotes,
        estimated_delivery || null,
        req.params.id,
        req.user.id
      ]
    );

    await connection.query(
      `INSERT INTO order_status_history
       (
         order_id,
         status,
         note,
         changed_by_user_id,
         changed_by_role
       )
       VALUES (?, ?, ?, ?, 'delivery')`,
      [
        currentOrder.id,
        status,
        deliveryNotes ||
          `Order updated from ${currentOrder.status} to ${status}.`,
        req.user.id
      ]
    );

    if (status === 'Delivered') {
      const remaining = await activeOrderCount(
        req.user.id,
        connection
      );

      await connection.query(
        `UPDATE users
         SET delivery_status = ?
         WHERE id = ?`,
        [
          remaining > 0
            ? 'busy'
            : 'available',
          req.user.id
        ]
      );
    } else {
      await connection.query(
        `UPDATE users
         SET delivery_status = 'busy'
         WHERE id = ?`,
        [req.user.id]
      );
    }

    const [freshRows] = await connection.query(
      `SELECT *
       FROM orders
       WHERE id = ?`,
      [currentOrder.id]
    );

    updatedOrder = freshRows[0];

    deliveryPerson = await getDeliveryPerson(
      req.user.id,
      connection
    );

    changed = currentOrder.status !== status;

    await connection.commit();
  } catch (error) {
    try {
      await connection.rollback();
    } catch (_) {
      // Ignore rollback errors.
    }

    return next(error);
  } finally {
    connection.release();
  }

  let email = {
    status: 'skipped',
    message: 'Status did not change'
  };

  if (changed) {
    try {
      email = await sendDeliveryStatusNotification({
        order: updatedOrder,
        status: updatedOrder.status,
        deliveryPerson,
        notes: deliveryNotes
      });
    } catch (emailError) {
      console.error(
        'Delivery status email error:',
        emailError
      );

      email = {
        status: 'failed',
        message:
          'Order status updated, but the email could not be sent.'
      };
    }
  }

  return res.json({
    success: true,
    email,
    message:
      `Order updated to ${updatedOrder.status}`
  });
});

module.exports = router;