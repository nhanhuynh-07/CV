const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// 1. Lấy danh sách thông báo của tài khoản đang đăng nhập
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM notifications 
       WHERE user_id = $1 
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Lỗi lấy thông báo:', err);
    res.status(500).json({ error: 'Lỗi server khi lấy thông báo.' });
  }
});

// 2. Đánh dấu 1 thông báo là đã đọc
router.patch('/:id/read', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE notifications 
       SET is_read = TRUE 
       WHERE id = $1 AND user_id = $2 
       RETURNING *`,
      [req.params.id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Không tìm thấy thông báo.' });
    }

    res.json({ message: 'Đã đánh dấu đã đọc.', notification: result.rows[0] });
  } catch (err) {
    console.error('Lỗi cập nhật thông báo:', err);
    res.status(500).json({ error: 'Lỗi server khi cập nhật thông báo.' });
  }
});

// 3. Đánh dấu tất cả thông báo là đã đọc
router.patch('/read-all', authenticate, async (req, res) => {
  try {
    await pool.query(
      `UPDATE notifications 
       SET is_read = TRUE 
       WHERE user_id = $1`,
      [req.user.id]
    );
    res.json({ message: 'Đã đánh dấu tất cả thông báo là đã đọc.' });
  } catch (err) {
    console.error('Lỗi cập nhật tất cả thông báo:', err);
    res.status(500).json({ error: 'Lỗi server khi cập nhật thông báo.' });
  }
});

module.exports = router;