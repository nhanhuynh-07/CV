const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/candidates/profile — Hồ sơ của tôi
router.get('/profile', authenticate, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        c.*,
        u.email,
        COALESCE(
          json_agg(
            json_build_object('name', s.name, 'level', cs.level)
          ) FILTER (WHERE s.id IS NOT NULL), '[]'
        ) AS skills
      FROM candidates c
      JOIN users u ON c.user_id = u.id
      LEFT JOIN candidate_skills cs ON c.id = cs.candidate_id
      LEFT JOIN skills s ON cs.skill_id = s.id
      WHERE c.user_id = $1
      GROUP BY c.id, u.email
    `, [req.user.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ.' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Lỗi lấy hồ sơ.' });
  }
});

// PUT /api/candidates/profile — Cập nhật hồ sơ
router.put('/profile', authenticate, async (req, res) => {
  try {
    const { full_name, phone, date_of_birth, gender, location, headline, summary } = req.body;

    const result = await pool.query(`
      UPDATE candidates SET
        full_name=$1, phone=$2, date_of_birth=$3, gender=$4,
        location=$5, headline=$6, summary=$7, updated_at=NOW()
      WHERE user_id=$8
      RETURNING *
    `, [full_name, phone, date_of_birth, gender, location, headline, summary, req.user.id]);

    res.json({ message: 'Cập nhật hồ sơ thành công!', candidate: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi cập nhật hồ sơ.' });
  }
});

// GET /api/candidates/saved-jobs — Việc đã lưu
router.get('/saved-jobs', authenticate, async (req, res) => {
  try {
    const candRes = await pool.query(
      'SELECT id FROM candidates WHERE user_id = $1', [req.user.id]
    );
    const candidate_id = candRes.rows[0]?.id;

    const result = await pool.query(`
      SELECT j.id, j.title, j.location, j.job_type, j.salary_min, j.salary_max,
             j.deadline, sj.saved_at,
             e.company_name, e.logo_url
      FROM saved_jobs sj
      JOIN jobs j ON sj.job_id = j.id
      JOIN employers e ON j.employer_id = e.id
      WHERE sj.candidate_id = $1
      ORDER BY sj.saved_at DESC
    `, [candidate_id]);

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Lỗi lấy danh sách việc đã lưu.' });
  }
});

// POST /api/candidates/saved-jobs/:jobId — Lưu / bỏ lưu việc làm
router.post('/saved-jobs/:jobId', authenticate, async (req, res) => {
  try {
    const candRes = await pool.query(
      'SELECT id FROM candidates WHERE user_id = $1', [req.user.id]
    );
    const candidate_id = candRes.rows[0]?.id;
    const job_id = parseInt(req.params.jobId);

    const existing = await pool.query(
      'SELECT 1 FROM saved_jobs WHERE candidate_id=$1 AND job_id=$2',
      [candidate_id, job_id]
    );

    if (existing.rowCount > 0) {
      await pool.query('DELETE FROM saved_jobs WHERE candidate_id=$1 AND job_id=$2',
        [candidate_id, job_id]);
      return res.json({ saved: false, message: 'Đã bỏ lưu việc làm.' });
    } else {
      await pool.query('INSERT INTO saved_jobs (candidate_id, job_id) VALUES ($1, $2)',
        [candidate_id, job_id]);
      return res.json({ saved: true, message: 'Đã lưu việc làm.' });
    }
  } catch (err) {
    res.status(500).json({ error: 'Lỗi.' });
  }
});
// PUT /api/candidates/categories-skills — Cập nhật ngành nghề và tags phân loại
router.put('/categories-skills', authenticate, async (req, res) => {
  try {
    const { industry, skills_tags } = req.body;
    const userId = req.user.id;

    const result = await pool.query(
      `UPDATE candidates 
       SET industry = $1, skills_tags = $2 
       WHERE user_id = $3 
       RETURNING id, industry, skills_tags`,
      [industry, skills_tags, userId]
    );

    res.json({ message: 'Cập nhật phân loại thành công!', data: result.rows[0] });
  } catch (err) {
    console.error('Lỗi cập nhật tags ngành nghề:', err);
    res.status(500).json({ error: 'Lỗi server khi lưu thông tin phân loại.' });
  }
});

module.exports = router;
