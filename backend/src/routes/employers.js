const express = require('express');
const pool = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/employers/company — Lấy hồ sơ công ty của NTD đang đăng nhập
router.get('/company', authenticate, requireRole('employer'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.*, u.email
       FROM employers e
       JOIN users u ON e.user_id = u.id
       WHERE e.user_id = $1`,
      [req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ nhà tuyển dụng.' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Lỗi lấy hồ sơ công ty:', err);
    res.status(500).json({ error: 'Lỗi server.' });
  }
});

// PUT /api/employers/company — Cập nhật hồ sơ công ty
router.put('/company', authenticate, requireRole('employer'), async (req, res) => {
  try {
    const {
      company_name, industry, company_size,
      location, website, contact_email,
      contact_phone, description
    } = req.body;

    const result = await pool.query(
      `UPDATE employers SET
        company_name   = COALESCE($1, company_name),
        industry       = COALESCE($2, industry),
        company_size   = COALESCE($3, company_size),
        location       = COALESCE($4, location),
        website        = COALESCE($5, website),
        contact_email  = COALESCE($6, contact_email),
        contact_phone  = COALESCE($7, contact_phone),
        description    = COALESCE($8, description),
        updated_at     = NOW()
       WHERE user_id = $9
       RETURNING *`,
      [
        company_name, industry, company_size,
        location, website, contact_email,
        contact_phone, description,
        req.user.id
      ]
    );

    res.json({ message: 'Cập nhật hồ sơ công ty thành công!', company: result.rows[0] });
  } catch (err) {
    console.error('Lỗi cập nhật hồ sơ công ty:', err);
    res.status(500).json({ error: 'Lỗi server.' });
  }
});

// GET /api/employers/dashboard — Dashboard thống kê
router.get('/dashboard', authenticate, requireRole('employer'), async (req, res) => {
  try {
    const empRes = await pool.query(
      'SELECT id FROM employers WHERE user_id = $1', [req.user.id]
    );
    const employer_id = empRes.rows[0]?.id;

    const [jobsRes, appsRes, viewsRes] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM jobs WHERE employer_id = $1', [employer_id]),
      pool.query(
        `SELECT COUNT(*) FROM applications a
         JOIN jobs j ON a.job_id = j.id
         WHERE j.employer_id = $1`, [employer_id]
      ),
      pool.query(
        `SELECT COALESCE(SUM(views_count), 0) FROM jobs WHERE employer_id = $1`,
        [employer_id]
      )
    ]);

    res.json({
      total_jobs: parseInt(jobsRes.rows[0].count),
      total_applications: parseInt(appsRes.rows[0].count),
      total_views: parseInt(viewsRes.rows[0].coalesce)
    });
  } catch (err) {
    console.error('Lỗi lấy dashboard:', err);
    res.status(500).json({ error: 'Lỗi server.' });
  }
});

module.exports = router;
