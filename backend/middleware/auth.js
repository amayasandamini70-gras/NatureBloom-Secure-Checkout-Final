const jwt = require('jsonwebtoken');
const pool = require('../config/db');

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Login required' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'naturebloom_secret_key_2026');
    const [rows] = await pool.query('SELECT id, full_name, email, phone, address, city, role, delivery_status FROM users WHERE id = ?', [decoded.id]);
    if (!rows.length) return res.status(401).json({ message: 'Invalid user' });

    req.user = rows[0];
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
}

function requireDelivery(req, res, next) {
  if (!req.user || req.user.role !== 'delivery') {
    return res.status(403).json({ message: 'Delivery staff access required' });
  }
  next();
}

function requireAdminOrDelivery(req, res, next) {
  if (!req.user || !['admin', 'delivery'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Admin or delivery access required' });
  }
  next();
}

module.exports = { authenticate, requireAdmin, requireDelivery, requireAdminOrDelivery };
