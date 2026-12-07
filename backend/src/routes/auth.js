const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { email, password, role = 'candidate', full_name, company_name } = req.body;

    if (!email || !password || !full_name) {
      return res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin.' });
    }

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rowCount > 0) {
      return res.status(409).json({ error: 'Email này đã được đăng ký.' });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const userResult = await pool.query(
      'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id, email, role',
      [email, password_hash, role]
    );
    const user = userResult.rows[0];

    let displayName = full_name;

    if (role === 'candidate') {
      await pool.query(
        'INSERT INTO candidates (user_id, full_name) VALUES ($1, $2)',
        [user.id, full_name]
      );
    } else if (role === 'employer') {
      displayName = company_name || full_name;
      await pool.query(
        'INSERT INTO employers (user_id, company_name) VALUES ($1, $2)',
        [user.id, displayName]
      );
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.status(201).json({
      message: 'Đăng ký thành công!',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        full_name: displayName
      }
    });

  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Lỗi server. Vui lòng thử lại.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Vui lòng nhập email và mật khẩu.' });
    }

    const result = await pool.query(
      'SELECT id, email, password_hash, role, is_active FROM users WHERE email = $1',
      [email]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng.' });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(403).json({ error: 'Tài khoản đã bị khóa.' });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng.' });
    }

    let fullName = '';
    if (user.role === 'candidate') {
      const candRes = await pool.query('SELECT full_name FROM candidates WHERE user_id = $1', [user.id]);
      fullName = candRes.rows[0]?.full_name || 'Ứng viên';
    } else if (user.role === 'employer') {
      const empRes = await pool.query('SELECT company_name FROM employers WHERE user_id = $1', [user.id]);
      fullName = empRes.rows[0]?.company_name || 'Nhà tuyển dụng';
    } else if (user.role === 'admin') {
      fullName = 'Quản trị viên';
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      message: 'Đăng nhập thành công!',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        full_name: fullName
      }
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Lỗi server. Vui lòng thử lại.' });
  }
});

const { authenticate } = require('../middleware/auth');
router.get('/me', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, email, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Lỗi server.' });
  }
});

module.exports = router;
