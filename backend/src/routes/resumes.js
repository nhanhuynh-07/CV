const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// =============================================
// 1. CẬP NHẬT NGÀNH NGHỀ & TAGS (ĐẶT ĐẦU FILE ĐỂ KHÔNG ĐỤNG /:id)
// PUT /api/resumes/categories-skills
// =============================================
router.put('/categories-skills', authenticate, async (req, res) => {
  try {
    const { industry, skills_tags } = req.body;
    const tagsArray = Array.isArray(skills_tags) ? skills_tags : [];

    const result = await pool.query(
      `UPDATE candidates 
       SET industry = $1, skills_tags = $2 
       WHERE user_id = $3 
       RETURNING id, industry, skills_tags`,
      [industry || null, tagsArray, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ ứng viên.' });
    }

    res.json({ message: 'Lưu ngành nghề & tags thành công!', data: result.rows[0] });
  } catch (err) {
    console.error('Lỗi categories-skills:', err);
    res.status(500).json({ error: err.message || 'Lỗi lưu phân loại.' });
  }
});

// ========================
// 2. RESUMES (CV)
// ========================

// GET /api/resumes — Lấy tất cả CV của tôi
router.get('/', authenticate, async (req, res) => {
  try {
    const candRes = await pool.query('SELECT id, industry, skills_tags FROM candidates WHERE user_id=$1', [req.user.id]);
    const candidate = candRes.rows[0];
    if (!candidate) return res.status(404).json({ error: 'Không tìm thấy hồ sơ ứng viên.' });

    const result = await pool.query(`
      SELECT r.*,
        $2::varchar AS industry,
        $3::text[] AS skills_tags,
        COALESCE(
          json_agg(DISTINCT jsonb_build_object('skill_id', cs.skill_id, 'name', s.name, 'level', cs.level))
          FILTER (WHERE s.id IS NOT NULL), '[]'
        ) AS skills
      FROM resumes r
      LEFT JOIN candidate_skills cs ON r.candidate_id = cs.candidate_id
      LEFT JOIN skills s ON cs.skill_id = s.id
      WHERE r.candidate_id = $1
      GROUP BY r.id
      ORDER BY r.is_primary DESC, r.created_at DESC
    `, [candidate.id, candidate.industry || '', candidate.skills_tags || []]);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Lỗi lấy danh sách CV.' });
  }
});

// GET /api/resumes/:id/detail — Chi tiết CV trực tuyến cho Nhà tuyển dụng xem
router.get('/:id/detail', authenticate, async (req, res) => {
  try {
    const resumeId = req.params.id;

    const resumeRes = await pool.query(`
      SELECT 
        r.id, r.title, r.is_primary, r.created_at,
        c.id AS candidate_id, c.full_name, c.headline, c.phone, c.location,
        c.industry, c.skills_tags,
        u.email
      FROM resumes r
      JOIN candidates c ON r.candidate_id = c.id
      JOIN users u ON c.user_id = u.id
      WHERE r.id = $1
    `, [resumeId]);

    if (resumeRes.rowCount === 0) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ CV.' });
    }

    const resumeData = resumeRes.rows[0];

    const [expRes, eduRes, skillsRes] = await Promise.all([
      pool.query('SELECT * FROM work_experiences WHERE resume_id = $1 ORDER BY is_current DESC, end_date DESC NULLS FIRST', [resumeId]),
      pool.query('SELECT * FROM educations WHERE resume_id = $1 ORDER BY is_current DESC, end_date DESC NULLS FIRST', [resumeId]),
      pool.query(`
        SELECT s.id, s.name, cs.level
        FROM candidate_skills cs
        JOIN skills s ON cs.skill_id = s.id
        WHERE cs.candidate_id = $1
      `, [resumeData.candidate_id])
    ]);

    res.json({
      resume: resumeData,
      experiences: expRes.rows,
      educations: eduRes.rows,
      skills: skillsRes.rows
    });
  } catch (err) {
    console.error('Lỗi lấy chi tiết CV:', err);
    res.status(500).json({ error: 'Lỗi máy chủ khi lấy chi tiết CV.' });
  }
});

// POST /api/resumes — Tạo CV mới
router.post('/', authenticate, async (req, res) => {
  try {
    const { title } = req.body;
    const candRes = await pool.query('SELECT id FROM candidates WHERE user_id=$1', [req.user.id]);
    const candidate_id = candRes.rows[0]?.id;

    const count = await pool.query('SELECT COUNT(*) FROM resumes WHERE candidate_id=$1', [candidate_id]);
    const is_primary = parseInt(count.rows[0].count) === 0;

    const result = await pool.query(
      'INSERT INTO resumes (candidate_id, title, is_primary) VALUES ($1,$2,$3) RETURNING *',
      [candidate_id, title, is_primary]
    );
    res.status(201).json({ message: 'Tạo CV thành công!', resume: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi tạo CV.' });
  }
});

// PUT /api/resumes/:id — Cập nhật CV
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { title, is_primary } = req.body;
    const result = await pool.query(
      'UPDATE resumes SET title=$1, is_primary=$2 WHERE id=$3 RETURNING *',
      [title, is_primary, req.params.id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Không tìm thấy CV.' });
    res.json({ message: 'Cập nhật thành công!', resume: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi cập nhật.' });
  }
});

// DELETE /api/resumes/:id
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.query('DELETE FROM resumes WHERE id=$1', [req.params.id]);
    res.json({ message: 'Đã xóa CV.' });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi xóa CV.' });
  }
});

// PATCH /api/resumes/:id/set-primary
router.patch('/:id/set-primary', authenticate, async (req, res) => {
  try {
    const candRes = await pool.query('SELECT id FROM candidates WHERE user_id=$1', [req.user.id]);
    const candidate_id = candRes.rows[0]?.id;

    await pool.query('UPDATE resumes SET is_primary=FALSE WHERE candidate_id=$1', [candidate_id]);
    await pool.query('UPDATE resumes SET is_primary=TRUE WHERE id=$1', [req.params.id]);

    res.json({ message: 'Đã đặt làm CV chính!' });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi.' });
  }
});

// ========================
// WORK EXPERIENCE
// ========================
router.get('/:resumeId/experiences', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM work_experiences WHERE resume_id=$1 ORDER BY is_current DESC, end_date DESC NULLS FIRST',
      [req.params.resumeId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Lỗi lấy kinh nghiệm.' });
  }
});

router.post('/:resumeId/experiences', authenticate, async (req, res) => {
  try {
    const { company_name, position, location, start_date, end_date, is_current, description } = req.body;
    const result = await pool.query(`
      INSERT INTO work_experiences (resume_id, company_name, position, location, start_date, end_date, is_current, description)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [req.params.resumeId, company_name, position, location, start_date, end_date || null, is_current, description]);
    res.status(201).json({ message: 'Thêm kinh nghiệm thành công!', experience: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi thêm kinh nghiệm.' });
  }
});

router.put('/:resumeId/experiences/:id', authenticate, async (req, res) => {
  try {
    const { company_name, position, location, start_date, end_date, is_current, description } = req.body;
    const result = await pool.query(`
      UPDATE work_experiences SET
        company_name=$1, position=$2, location=$3, start_date=$4,
        end_date=$5, is_current=$6, description=$7
      WHERE id=$8 AND resume_id=$9
      RETURNING *
    `, [company_name, position, location, start_date, end_date || null, is_current, description, req.params.id, req.params.resumeId]);
    res.json({ message: 'Cập nhật thành công!', experience: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi cập nhật.' });
  }
});

router.delete('/:resumeId/experiences/:id', authenticate, async (req, res) => {
  try {
    await pool.query('DELETE FROM work_experiences WHERE id=$1 AND resume_id=$2', [req.params.id, req.params.resumeId]);
    res.json({ message: 'Đã xóa kinh nghiệm.' });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi.' });
  }
});

// ========================
// EDUCATION
// ========================
router.get('/:resumeId/educations', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM educations WHERE resume_id=$1 ORDER BY is_current DESC, end_date DESC NULLS FIRST',
      [req.params.resumeId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Lỗi lấy học vấn.' });
  }
});

router.post('/:resumeId/educations', authenticate, async (req, res) => {
  try {
    const { school_name, degree, field_of_study, start_date, end_date, is_current, gpa, description } = req.body;
    const result = await pool.query(`
      INSERT INTO educations (resume_id, school_name, degree, field_of_study, start_date, end_date, is_current, gpa, description)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *
    `, [req.params.resumeId, school_name, degree, field_of_study, start_date, end_date || null, is_current, gpa || null, description]);
    res.status(201).json({ message: 'Thêm học vấn thành công!', education: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi thêm học vấn.' });
  }
});

router.put('/:resumeId/educations/:id', authenticate, async (req, res) => {
  try {
    const { school_name, degree, field_of_study, start_date, end_date, is_current, gpa, description } = req.body;
    const result = await pool.query(`
      UPDATE educations SET
        school_name=$1, degree=$2, field_of_study=$3, start_date=$4,
        end_date=$5, is_current=$6, gpa=$7, description=$8
      WHERE id=$9 AND resume_id=$10 RETURNING *
    `, [school_name, degree, field_of_study, start_date, end_date || null, is_current, gpa || null, description, req.params.id, req.params.resumeId]);
    res.json({ message: 'Cập nhật thành công!', education: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi.' });
  }
});

router.delete('/:resumeId/educations/:id', authenticate, async (req, res) => {
  try {
    await pool.query('DELETE FROM educations WHERE id=$1 AND resume_id=$2', [req.params.id, req.params.resumeId]);
    res.json({ message: 'Đã xóa.' });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi.' });
  }
});

// ========================
// SKILLS (candidate)
// ========================
router.post('/skills/add', authenticate, async (req, res) => {
  try {
    const { skill_name, level } = req.body;
    const candRes = await pool.query('SELECT id FROM candidates WHERE user_id=$1', [req.user.id]);
    const candidate_id = candRes.rows[0]?.id;

    const skillRes = await pool.query(
      'INSERT INTO skills (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name=EXCLUDED.name RETURNING id',
      [skill_name]
    );
    const skill_id = skillRes.rows[0].id;

    await pool.query(`
      INSERT INTO candidate_skills (candidate_id, skill_id, level)
      VALUES ($1,$2,$3)
      ON CONFLICT (candidate_id, skill_id) DO UPDATE SET level=$3
    `, [candidate_id, skill_id, level]);

    res.json({ message: `Đã thêm kỹ năng ${skill_name}!` });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi thêm kỹ năng.' });
  }
});

router.delete('/skills/:skillId', authenticate, async (req, res) => {
  try {
    const candRes = await pool.query('SELECT id FROM candidates WHERE user_id=$1', [req.user.id]);
    const candidate_id = candRes.rows[0]?.id;
    await pool.query('DELETE FROM candidate_skills WHERE candidate_id=$1 AND skill_id=$2', [candidate_id, req.params.skillId]);
    res.json({ message: 'Đã xóa kỹ năng.' });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi.' });
  }
});

module.exports = router;