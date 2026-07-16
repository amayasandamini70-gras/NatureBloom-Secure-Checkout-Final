const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function cleanText(value) {
  return String(value || '').trim();
}

function publicUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone || '',
    address: user.address || '',
    city: user.city || '',
    role: user.role,
    delivery_status: user.delivery_status || 'offline'
  };
}

function makeToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'naturebloom_secret_key_2026',
    { expiresIn: '7d' }
  );
}

async function passwordMatches(inputPassword, savedPassword) {
  if (!inputPassword || !savedPassword) return false;
  const stored = String(savedPassword);
  if (inputPassword === stored) return true; // supports the demo users in the SQL file
  if (!stored.startsWith('$2')) return false;

  try {
    return await bcrypt.compare(inputPassword, stored);
  } catch {
    return false;
  }
}

router.post('/register', async (req, res, next) => {
  try {
    const fullName = cleanText(req.body.fullName);
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');
    const phone = cleanText(req.body.phone);
    const address = cleanText(req.body.address);
    const city = cleanText(req.body.city);

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: 'Enter a valid email address' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    const [existing] = await pool.query(
      'SELECT id FROM users WHERE LOWER(TRIM(email)) = ? LIMIT 1',
      [email]
    );
    if (existing.length) {
      return res.status(409).json({ message: 'This email is already registered. Please login instead.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (full_name, email, password, phone, address, city, role) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [fullName, email, hash, phone, address, city, 'customer']
    );

    return res.status(201).json({
      success: true,
      message: 'Registration successful. Please login with your new account.',
      registeredEmail: email,
      userId: result.insertId
    });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'This email is already registered. Please login instead.' });
    }
    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const [rows] = await pool.query(
      'SELECT * FROM users WHERE LOWER(TRIM(email)) = ? LIMIT 1',
      [email]
    );
    if (!rows.length) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = rows[0];
    const isMatch = await passwordMatches(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const safeUser = publicUser(user);
    return res.json({
      token: makeToken(safeUser),
      user: safeUser,
      message: 'Login successful'
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const fullName = cleanText(req.body.fullName) || req.user.full_name;
    const phone = cleanText(req.body.phone);
    const address = cleanText(req.body.address);
    const city = cleanText(req.body.city);

    await pool.query(
      'UPDATE users SET full_name = ?, phone = ?, address = ?, city = ? WHERE id = ?',
      [fullName, phone, address, city, req.user.id]
    );
    const [rows] = await pool.query(
      'SELECT id, full_name, email, phone, address, city, role, delivery_status FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json({ user: rows[0], message: 'Profile updated successfully' });
  } catch (error) {
    next(error);
  }
});

router.post('/change-password', authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters long' });
    }

    const [rows] = await pool.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
    if (!rows.length) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isMatch = await passwordMatches(currentPassword, rows[0].password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hash, req.user.id]);

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
