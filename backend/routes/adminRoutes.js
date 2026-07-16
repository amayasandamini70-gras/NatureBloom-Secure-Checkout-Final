const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { sendDeliveryStatusNotification } = require('../services/emailService');

const router = express.Router();
router.use(authenticate, requireAdmin);

const ORDER_STATUSES = ['Pending', 'Payment Confirmed', 'Processing', 'Ready for Delivery', 'Out for Delivery', 'Delivered', 'Cancelled'];

function slugify(text = '') {
  return String(text).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `item-${Date.now()}`;
}

async function savePackageItems(connection, packageId, items = []) {
  await connection.query('DELETE FROM package_items WHERE package_id = ?', [packageId]);
  for (const item of items) {
    const plantId = Number(item.plant_id || item.id);
    const quantity = Number(item.quantity || 1);
    if (plantId > 0) {
      await connection.query('INSERT INTO package_items (package_id, plant_id, quantity) VALUES (?, ?, ?)', [packageId, plantId, quantity]);
    }
  }
}

router.get('/dashboard', async (req, res, next) => {
  try {
    const [[plants]] = await pool.query('SELECT COUNT(*) AS count FROM plants');
    const [[packages]] = await pool.query('SELECT COUNT(*) AS count FROM plant_packages');
    const [[orders]] = await pool.query('SELECT COUNT(*) AS count, COALESCE(SUM(total),0) AS revenue FROM orders');
    const [[customers]] = await pool.query("SELECT COUNT(*) AS count FROM users WHERE role = 'customer'");
    const [[deliveryStaff]] = await pool.query("SELECT COUNT(*) AS count FROM users WHERE role = 'delivery'");
    const [[assignedOrders]] = await pool.query('SELECT COUNT(*) AS count FROM orders WHERE delivery_user_id IS NOT NULL');
    const [latestOrders] = await pool.query(
      `SELECT o.*, du.full_name AS delivery_person_name
       FROM orders o
       LEFT JOIN users du ON o.delivery_user_id = du.id
       ORDER BY o.created_at DESC LIMIT 6`
    );
    const [monthly] = await pool.query(`SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS orders, COALESCE(SUM(total),0) AS sales FROM orders GROUP BY month ORDER BY month DESC LIMIT 6`);
    res.json({
      cards: {
        plants: plants.count,
        packages: packages.count,
        orders: orders.count,
        revenue: orders.revenue,
        customers: customers.count,
        deliveryStaff: deliveryStaff.count,
        assignedOrders: assignedOrders.count
      },
      latestOrders,
      monthly
    });
  } catch (error) { next(error); }
});

router.get('/customers', async (req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT id, full_name, email, phone, address, city, role, created_at FROM users WHERE role = 'customer' ORDER BY id DESC");
    res.json(rows);
  } catch (error) { next(error); }
});

router.get('/delivery-users', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, full_name, email, phone, address, city, role, delivery_status, created_at,
              (SELECT COUNT(*) FROM orders o WHERE o.delivery_user_id = users.id AND o.status <> 'Delivered') AS active_orders,
              (SELECT COUNT(*) FROM orders o WHERE o.delivery_user_id = users.id AND o.status = 'Delivered') AS delivered_orders
       FROM users
       WHERE role = 'delivery'
       ORDER BY id DESC`
    );
    res.json(rows);
  } catch (error) { next(error); }
});

router.post('/delivery-users', async (req, res, next) => {
  try {
    const { fullName, email, password, phone = '', address = '', city = '' } = req.body;
    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) return res.status(409).json({ message: 'Email already registered' });
    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (full_name, email, password, phone, address, city, role, delivery_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [fullName, email, hash, phone, address, city, 'delivery', 'available']
    );
    res.status(201).json({ id: result.insertId, message: 'Delivery staff account created successfully' });
  } catch (error) { next(error); }
});

router.get('/orders', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT o.*, du.full_name AS delivery_person_name, du.email AS delivery_person_email, du.phone AS delivery_person_phone
       FROM orders o
       LEFT JOIN users du ON o.delivery_user_id = du.id
       ORDER BY o.created_at DESC`
    );
    for (const order of rows) {
      const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
      order.items = items;
    }
    res.json(rows);
  } catch (error) { next(error); }
});

router.put('/orders/:id/status', async (req, res, next) => {
  const connection = await pool.getConnection();
  let updatedOrder = null;
  let deliveryPerson = null;
  let changed = false;
  try {
    const { status, delivery_notes = '', estimated_delivery = null } = req.body;
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    await connection.beginTransaction();
    const [orderRows] = await connection.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!orderRows.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }

    const currentOrder = orderRows[0];
    if (currentOrder.status === status && !delivery_notes && !estimated_delivery) {
      await connection.rollback();
      return res.json({ message: `Order is already ${status}`, email: { status: 'skipped' } });
    }

    const pickedSql = status === 'Out for Delivery' ? ', picked_up_at = COALESCE(picked_up_at, NOW())' : '';
    const deliveredSql = status === 'Delivered' ? ', delivered_at = COALESCE(delivered_at, NOW())' : '';
    const paymentConfirmedSql = status === 'Payment Confirmed'
      ? ", payment_status = 'Paid', payment_paid_at = COALESCE(payment_paid_at, NOW()), payment_reference = COALESCE(payment_reference, CONCAT('ADMIN-', order_code))"
      : '';
    const codDeliveredSql = status === 'Delivered' && currentOrder.payment_method === 'Cash on Delivery'
      ? ", payment_status = 'Paid', payment_paid_at = COALESCE(payment_paid_at, NOW()), payment_reference = COALESCE(payment_reference, CONCAT('COD-', order_code))"
      : '';

    await connection.query(
      `UPDATE orders
       SET status = ?,
           delivery_notes = COALESCE(NULLIF(?, ''), delivery_notes),
           estimated_delivery = COALESCE(?, estimated_delivery)
           ${pickedSql}
           ${deliveredSql}
           ${paymentConfirmedSql}
           ${codDeliveredSql}
       WHERE id = ?`,
      [status, delivery_notes, estimated_delivery || null, req.params.id]
    );

    await connection.query(
      `INSERT INTO order_status_history (order_id, status, note, changed_by_user_id, changed_by_role)
       VALUES (?, ?, ?, ?, 'admin')`,
      [currentOrder.id, status, delivery_notes || `Admin updated order from ${currentOrder.status} to ${status}.`, req.user.id]
    );

    const deliveryUserId = currentOrder.delivery_user_id;
    if (deliveryUserId && ['Delivered', 'Cancelled'].includes(status)) {
      const [[remaining]] = await connection.query(
        "SELECT COUNT(*) AS count FROM orders WHERE delivery_user_id = ? AND status NOT IN ('Delivered','Cancelled')",
        [deliveryUserId]
      );
      await connection.query('UPDATE users SET delivery_status = ? WHERE id = ?', [remaining.count > 0 ? 'busy' : 'available', deliveryUserId]);
    }

    const [freshRows] = await connection.query('SELECT * FROM orders WHERE id = ?', [currentOrder.id]);
    updatedOrder = freshRows[0];
    if (updatedOrder.delivery_user_id) {
      const [deliveryRows] = await connection.query(
        "SELECT id, full_name, email, phone FROM users WHERE id = ? AND role = 'delivery'",
        [updatedOrder.delivery_user_id]
      );
      deliveryPerson = deliveryRows[0] || null;
    }
    changed = currentOrder.status !== status;
    await connection.commit();
  } catch (error) {
    try { await connection.rollback(); } catch (_) {}
    return next(error);
  } finally {
    connection.release();
  }

  let email = { status: 'skipped', message: 'Status did not change' };
  if (changed) {
    try {
      email = await sendDeliveryStatusNotification({
        order: updatedOrder,
        status: updatedOrder.status,
        deliveryPerson,
        notes: delivery_notes || ''
      });
    } catch (emailError) {
      console.error('Admin delivery status notification error:', emailError.message || emailError);
      email = {
        status: 'failed',
        message: 'Order updated, but notification email failed to send.'
      };
    }
  }

  res.json({ message: 'Order status updated and customer notification processed', email });
});

router.put('/orders/:id/assign-delivery', (req, res) => {
  res.status(403).json({
    message: 'Manual assignment is disabled. Available delivery staff must accept orders from the live delivery pool.'
  });
});

router.get('/plants', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT p.*, c.name AS category_name FROM plants p LEFT JOIN categories c ON p.category_id = c.id ORDER BY p.id DESC');
    res.json(rows);
  } catch (error) { next(error); }
});

router.post('/plants', async (req, res, next) => {
  try {
    const p = req.body;
    const slug = p.slug || slugify(p.name);
    const [r] = await pool.query(
      `INSERT INTO plants (category_id, name, slug, scientific_name, price, discount_price, stock, image_url, video_url, description, care_summary, sunlight, watering, soil, humidity, difficulty, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.category_id || 1, p.name, slug, p.scientific_name || '', p.price || 0, p.discount_price || null, p.stock || 0, p.image_url || '', p.video_url || '', p.description || '', p.care_summary || '', p.sunlight || '', p.watering || '', p.soil || '', p.humidity || '', p.difficulty || 'Easy', p.status || 'active']
    );
    res.status(201).json({ id: r.insertId, message: 'Plant created successfully' });
  } catch (error) { next(error); }
});

router.put('/plants/:id', async (req, res, next) => {
  try {
    const p = req.body;
    const slug = p.slug || slugify(p.name);
    await pool.query(
      `UPDATE plants SET category_id=?, name=?, slug=?, scientific_name=?, price=?, discount_price=?, stock=?, image_url=?, video_url=?, description=?, care_summary=?, sunlight=?, watering=?, soil=?, humidity=?, difficulty=?, status=? WHERE id=?`,
      [p.category_id || 1, p.name, slug, p.scientific_name || '', p.price || 0, p.discount_price || null, p.stock || 0, p.image_url || '', p.video_url || '', p.description || '', p.care_summary || '', p.sunlight || '', p.watering || '', p.soil || '', p.humidity || '', p.difficulty || 'Easy', p.status || 'active', req.params.id]
    );
    res.json({ message: 'Plant updated successfully' });
  } catch (error) { next(error); }
});

router.delete('/plants/:id', async (req, res, next) => {
  try { await pool.query('DELETE FROM plants WHERE id = ?', [req.params.id]); res.json({ message: 'Plant deleted' }); }
  catch (error) { next(error); }
});

router.get('/packages', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM plant_packages ORDER BY id DESC');
    for (const pack of rows) {
      const [items] = await pool.query(
        `SELECT pi.plant_id, pi.quantity, p.name, p.slug, p.image_url
         FROM package_items pi JOIN plants p ON pi.plant_id = p.id WHERE pi.package_id = ?`,
        [pack.id]
      );
      pack.items = items;
      pack.item_text = items.map((i) => `${i.plant_id}:${i.quantity}`).join(',');
    }
    res.json(rows);
  } catch (error) { next(error); }
});

router.post('/packages', async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const p = req.body;
    const [r] = await connection.query(
      `INSERT INTO plant_packages (name, subtitle, description, price, original_price, discount_percent, image_url, video_url, stock, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.name, p.subtitle || '', p.description || '', p.price || 0, p.original_price || null, p.discount_percent || 0, p.image_url || '', p.video_url || '', p.stock || 0, p.status || 'active']
    );
    await savePackageItems(connection, r.insertId, p.items || []);
    await connection.commit();
    res.status(201).json({ id: r.insertId, message: 'Package created successfully' });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

router.put('/packages/:id', async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const p = req.body;
    await connection.query(
      `UPDATE plant_packages SET name=?, subtitle=?, description=?, price=?, original_price=?, discount_percent=?, image_url=?, video_url=?, stock=?, status=? WHERE id=?`,
      [p.name, p.subtitle || '', p.description || '', p.price || 0, p.original_price || null, p.discount_percent || 0, p.image_url || '', p.video_url || '', p.stock || 0, p.status || 'active', req.params.id]
    );
    await savePackageItems(connection, req.params.id, p.items || []);
    await connection.commit();
    res.json({ message: 'Package updated successfully' });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

router.delete('/packages/:id', async (req, res, next) => {
  try { await pool.query('DELETE FROM plant_packages WHERE id = ?', [req.params.id]); res.json({ message: 'Package deleted' }); }
  catch (error) { next(error); }
});

router.get('/blog', async (req, res, next) => {
  try { const [rows] = await pool.query('SELECT * FROM blog_posts ORDER BY id DESC'); res.json(rows); }
  catch (error) { next(error); }
});

router.post('/blog', async (req, res, next) => {
  try {
    const b = req.body;
    const slug = b.slug || slugify(b.title);
    const [r] = await pool.query(
      `INSERT INTO blog_posts (title, slug, excerpt, content, image_url, author, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [b.title, slug, b.excerpt || '', b.content || '', b.image_url || '', b.author || 'NatureBloom Admin', b.status || 'published']
    );
    res.status(201).json({ id: r.insertId, message: 'Blog created successfully' });
  } catch (error) { next(error); }
});

router.put('/blog/:id', async (req, res, next) => {
  try {
    const b = req.body;
    const slug = b.slug || slugify(b.title);
    await pool.query(
      `UPDATE blog_posts SET title=?, slug=?, excerpt=?, content=?, image_url=?, author=?, status=? WHERE id=?`,
      [b.title, slug, b.excerpt || '', b.content || '', b.image_url || '', b.author || 'NatureBloom Admin', b.status || 'published', req.params.id]
    );
    res.json({ message: 'Blog updated successfully' });
  } catch (error) { next(error); }
});

router.delete('/blog/:id', async (req, res, next) => {
  try { await pool.query('DELETE FROM blog_posts WHERE id = ?', [req.params.id]); res.json({ message: 'Blog deleted' }); }
  catch (error) { next(error); }
});

router.get('/care-guides', async (req, res, next) => {
  try {
    const [rows] = await pool.query(`SELECT cg.*, p.name AS plant_name FROM care_guides cg LEFT JOIN plants p ON cg.plant_id = p.id ORDER BY cg.id DESC`);
    res.json(rows);
  } catch (error) { next(error); }
});

router.post('/care-guides', async (req, res, next) => {
  try {
    const g = req.body;
    const [r] = await pool.query(
      `INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [g.plant_id, g.title, g.guide_text || '', g.watering || '', g.sunlight || '', g.fertilizer || '', g.pruning || '', g.common_problems || '', g.video_url || '']
    );
    res.status(201).json({ id: r.insertId, message: 'Care guide created successfully' });
  } catch (error) { next(error); }
});

router.put('/care-guides/:id', async (req, res, next) => {
  try {
    const g = req.body;
    await pool.query(
      `UPDATE care_guides SET plant_id=?, title=?, guide_text=?, watering=?, sunlight=?, fertilizer=?, pruning=?, common_problems=?, video_url=? WHERE id=?`,
      [g.plant_id, g.title, g.guide_text || '', g.watering || '', g.sunlight || '', g.fertilizer || '', g.pruning || '', g.common_problems || '', g.video_url || '', req.params.id]
    );
    res.json({ message: 'Care guide updated successfully' });
  } catch (error) { next(error); }
});

router.delete('/care-guides/:id', async (req, res, next) => {
  try { await pool.query('DELETE FROM care_guides WHERE id = ?', [req.params.id]); res.json({ message: 'Care guide deleted' }); }
  catch (error) { next(error); }
});

module.exports = router;
