const express = require('express');
const multer = require('multer');
const path = require('path');
const pool = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/cvs'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Chỉ chấp nhận file định dạng PDF, DOC, DOCX'));
    }
  }
});

router.post('/', authenticate, requireRole('candidate'), upload.single('cv'), async (req, res) => {
  try {
    const { job_id, cover_letter, candidate_email, candidate_phone } = req.body;
    const cv_url = req.file ? `/uploads/cvs/${req.file.filename}` : null;

    const candRes = await pool.query(
      'SELECT id, full_name FROM candidates WHERE user_id = $1', [req.user.id]
    );
    if (candRes.rowCount === 0) {
      return res.status(403).json({ error: 'Tài khoản không phải ứng viên.' });
    }
    const candidate_id = candRes.rows[0].id;
    const candidate_name = candRes.rows[0].full_name || 'Một ứng viên';

    const existing = await pool.query(
      'SELECT id FROM applications WHERE job_id = $1 AND candidate_id = $2',
      [job_id, candidate_id]
    );
    if (existing.rowCount > 0) {
      return res.status(409).json({ error: 'Bạn đã nộp đơn cho vị trí này rồi.' });
    }

    const result = await pool.query(`
      INSERT INTO applications (job_id, candidate_id, cover_letter, cv_url, candidate_email, candidate_phone)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [job_id, candidate_id, cover_letter, cv_url, candidate_email, candidate_phone]);

    const employerUserRes = await pool.query(`
      SELECT e.user_id, j.title 
      FROM jobs j 
      JOIN employers e ON j.employer_id = e.id 
      WHERE j.id = $1
    `, [job_id]);

    if (employerUserRes.rowCount > 0) {
      const { user_id: employerUserId, title: jobTitle } = employerUserRes.rows[0];
      await pool.query(`
        INSERT INTO notifications (user_id, title, content)
        VALUES ($1, $2, $3)
      `, [
        employerUserId,
        'Ứng viên mới nộp hồ sơ!',
        `${candidate_name} vừa nộp đơn vào vị trí "${jobTitle}". Kiểm tra ngay trong mục Đơn ứng tuyển.`
      ]);
    }

    res.status(201).json({ message: 'Nộp đơn thành công!', application: result.rows[0] });
  } catch (err) {
    console.error('Apply error:', err);
    res.status(500).json({ error: err.message || 'Lỗi nộp đơn.' });
  }
});

router.get('/my', authenticate, requireRole('candidate'), async (req, res) => {
  try {
    const candRes = await pool.query(
      'SELECT id FROM candidates WHERE user_id = $1', [req.user.id]
    );
    const candidate_id = candRes.rows[0]?.id;

    const result = await pool.query(`
      SELECT
        a.id, a.status, a.applied_at, a.updated_at, a.cv_url,
        j.title AS job_title, j.location AS job_location, j.job_type,
        j.salary_min, j.salary_max,
        e.company_name, e.logo_url
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN employers e ON j.employer_id = e.id
      WHERE a.candidate_id = $1
      ORDER BY a.applied_at DESC
    `, [candidate_id]);

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Lỗi lấy danh sách đơn.' });
  }
});

router.get('/employer', authenticate, requireRole('employer'), async (req, res) => {
  try {
    const empRes = await pool.query(
      'SELECT id FROM employers WHERE user_id = $1', [req.user.id]
    );
    const employer_id = empRes.rows[0]?.id;

    if (!employer_id) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ nhà tuyển dụng.' });
    }

    const result = await pool.query(`
      SELECT
        a.id, a.status, a.applied_at, a.cover_letter, a.cv_url, a.candidate_email, a.candidate_phone,
        j.title AS job_title, j.id AS job_id,
        c.id AS candidate_id, c.full_name, c.phone, c.headline, c.location AS candidate_location,
        c.industry, c.skills_tags,
        u.email,
        COALESCE(
          (
            SELECT r.id 
            FROM resumes r 
            WHERE r.candidate_id = c.id 
            ORDER BY r.is_primary DESC, r.created_at DESC 
            LIMIT 1
          ),
          (
            SELECT r.id 
            FROM resumes r 
            ORDER BY r.created_at DESC 
            LIMIT 1
          )
        ) AS primary_resume_id
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN candidates c ON a.candidate_id = c.id
      JOIN users u ON c.user_id = u.id
      WHERE j.employer_id = $1
      ORDER BY a.applied_at DESC
    `, [employer_id]);

    res.json(result.rows);
  } catch (err) {
    console.error('Employer applications error:', err);
    res.status(500).json({ error: 'Lỗi lấy danh sách đơn ứng tuyển.' });
  }
});

router.patch('/:id/status', authenticate, requireRole('employer', 'admin', 'candidate'), async (req, res) => {
  try {
    const { status } = req.body;
    console.log('[PATCH status] user:', req.user.id, 'role:', req.user.role, 'appId:', req.params.id, 'newStatus:', status);
    const validStatuses = ['pending', 'reviewing', 'interview', 'offer', 'rejected', 'withdrawn'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Trạng thái không hợp lệ.' });
    }

    // Candidate chỉ được rút đơn (withdrawn) của chính mình
    if (req.user.role === 'candidate') {
      if (status !== 'withdrawn') {
        return res.status(403).json({ error: 'Bạn chỉ có thể rút đơn ứng tuyển.' });
      }
      const ownerCheck = await pool.query(
        'SELECT a.id FROM applications a JOIN candidates c ON a.candidate_id = c.id WHERE a.id = $1 AND c.user_id = $2',
        [req.params.id, req.user.id]
      );
      if (ownerCheck.rowCount === 0) {
        return res.status(403).json({ error: 'Bạn không có quyền thao tác đơn này.' });
      }
    }

    const result = await pool.query(
      'UPDATE applications SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Không tìm thấy đơn ứng tuyển.' });
    }

    const application = result.rows[0];

    const candUserRes = await pool.query(`
      SELECT c.user_id, j.title 
      FROM applications a
      JOIN candidates c ON a.candidate_id = c.id
      JOIN jobs j ON a.job_id = j.id
      WHERE a.id = $1
    `, [req.params.id]);

    if (candUserRes.rowCount > 0) {
      const { user_id: candidateUserId, title: jobTitle } = candUserRes.rows[0];
      const statusLabels = {
        reviewing: 'Đang xem xét',
        interview: 'Mời phỏng vấn',
        offer: 'Được nhận việc (Offer)',
        rejected: 'Từ chối hồ sơ'
      };
      const label = statusLabels[status] || status;

      await pool.query(`
        INSERT INTO notifications (user_id, title, content)
        VALUES ($1, $2, $3)
      `, [
        candidateUserId,
        'Cập nhật trạng thái ứng tuyển',
        `Hồ sơ của bạn cho vị trí "${jobTitle}" đã chuyển sang trạng thái: ${label}.`
      ]);
    }

    res.json({ message: 'Cập nhật trạng thái thành công!', application });
  } catch (err) {
    console.error('Update status error:', err);
    res.status(500).json({ error: 'Lỗi cập nhật.' });
  }
});

module.exports = router;