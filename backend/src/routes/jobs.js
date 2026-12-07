const express = require('express');
const pool = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Cấu hình multer để upload logo công ty
const logoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../../uploads/logos');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `logo-${req.user.id}-${Date.now()}${ext}`);
  }
});

const logoUpload = multer({
  storage: logoStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp|svg/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext && mime) return cb(null, true);
    cb(new Error('Chỉ chấp nhận file ảnh (JPG, PNG, GIF, WEBP, SVG)'));
  }
});

// ==========================================================
// 1. GET /api/jobs — Lấy danh sách việc làm
// ==========================================================
router.get('/', async (req, res) => {
  try {
    const {
      search = '',
      location = '',
      job_type = '',
      industry = '',
      salary_min = 0,
      page = 1,
      limit = 10
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const conditions = ["j.status = 'active'"];
    const params = [];
    let paramCount = 1;

    if (search) {
      conditions.push(`(j.title ILIKE $${paramCount} OR e.company_name ILIKE $${paramCount})`);
      params.push(`%${search}%`);
      paramCount++;
    }
    if (location && location !== 'all') {
      conditions.push(`j.location ILIKE $${paramCount}`);
      params.push(`%${location}%`);
      paramCount++;
    }
   if (job_type && job_type !== 'all') {
      conditions.push(`(j.job_type = $${paramCount} OR j.job_type ILIKE $${paramCount + 1})`);
      params.push(job_type, `%${job_type}%`);
      paramCount += 2;
    }
    if (industry) {
      conditions.push(`j.industry = $${paramCount}`);
      params.push(industry);
      paramCount++;
    }
    if (parseInt(salary_min) > 0) {
      conditions.push(`j.salary_min >= $${paramCount}`);
      params.push(parseInt(salary_min));
      paramCount++;
    }

    const whereClause = conditions.join(' AND ');

    const jobsQuery = `
      SELECT
        j.*,
        e.company_name, e.logo_url, e.location AS company_location,
        COUNT(*) OVER() AS total_count
      FROM jobs j
      JOIN employers e ON j.employer_id = e.id
      WHERE ${whereClause}
      ORDER BY j.created_at DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;

    params.push(parseInt(limit), offset);
    const result = await pool.query(jobsQuery, params);

    const total = result.rows[0]?.total_count || 0;

    res.json({
      jobs: result.rows,
      pagination: {
        total: parseInt(total),
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (err) {
    console.error('Get jobs error:', err);
    res.status(500).json({ error: 'Lỗi lấy danh sách việc làm.' });
  }
});

// ==========================================================
// 2. GET /api/jobs/:id — Lấy chi tiết 1 việc làm
// ==========================================================
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Tăng lượt xem
    await pool.query('UPDATE jobs SET views_count = views_count + 1 WHERE id = $1', [id]);

    const result = await pool.query(`
      SELECT
        j.*,
        e.company_name, e.logo_url, e.description AS company_desc,
        e.company_size, e.website, e.is_verified
      FROM jobs j
      JOIN employers e ON j.employer_id = e.id
      WHERE j.id = $1
    `, [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Không tìm thấy việc làm.' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get job detail error:', err);
    res.status(500).json({ error: 'Lỗi server.' });
  }
});

// ==========================================================
// 3. POST /api/jobs — Đăng tin tuyển dụng mới
// ==========================================================
router.post('/', authenticate, requireRole('employer'), async (req, res) => {
  try {
    const {
      title, description, requirements, benefits,
      location, salary_min, salary_max, salary_currency, // Đã đổi thành salary_currency
      job_type, experience_level, expires_at,
      industry, skills_tags
    } = req.body;

    const empRes = await pool.query('SELECT id FROM employers WHERE user_id = $1', [req.user.id]);
    const employer_id = empRes.rows[0]?.id;
    
    if (!employer_id) {
      return res.status(403).json({ error: 'Không tìm thấy thông tin nhà tuyển dụng.' });
    }

    const tagsArray = Array.isArray(skills_tags) ? skills_tags : [];

    const result = await pool.query(`
      INSERT INTO jobs (
        employer_id, title, description, requirements, benefits,
        location, salary_min, salary_max, salary_currency,
        job_type, experience_level, expires_at,
        industry, skills_tags, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::text[], 'active')
      RETURNING *
    `, [
      employer_id, 
      title, 
      description, 
      requirements, 
      benefits,
      location, 
      salary_min ? Number(salary_min) : null, 
      salary_max ? Number(salary_max) : null, 
      salary_currency || 'VND', // Sử dụng đúng tên cột
      job_type || 'full_time', 
      experience_level || 'mid', 
      expires_at || null,
      industry || null, 
      tagsArray
    ]);

    res.status(201).json({ message: 'Đăng tin thành công!', job: result.rows[0] });
  } catch (err) {
    console.error('Create job error:', err);
    res.status(500).json({ error: 'Lỗi khi đăng tin tuyển dụng.' });
  }
});

// ==========================================================
// 4. PUT /api/jobs/:id — Cập nhật tin tuyển dụng
// ==========================================================
router.put('/:id', authenticate, requireRole('employer'), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title, description, requirements, benefits,
      location, job_type, salary_min, salary_max, salary_currency, // Đã thêm salary_currency
      experience_level, expires_at, status,
      industry, skills_tags
    } = req.body;

    const tagsArray = Array.isArray(skills_tags) ? skills_tags : [];

    const result = await pool.query(`
      UPDATE jobs SET
        title=$1, description=$2, requirements=$3, benefits=$4,
        location=$5, job_type=$6, salary_min=$7, salary_max=$8,
        experience_level=$9, expires_at=$10, status=$11,
        industry=$12, skills_tags=$13::text[], salary_currency=$14, updated_at=NOW()
      WHERE id=$15
      RETURNING *
    `, [
      title, description, requirements, benefits,
      location, job_type, salary_min ? Number(salary_min) : null, salary_max ? Number(salary_max) : null,
      experience_level, expires_at || null, status || 'active',
      industry || null, tagsArray, salary_currency || 'VND', id
    ]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Không tìm thấy việc làm.' });
    }

    res.json({ message: 'Cập nhật thành công!', job: result.rows[0] });
  } catch (err) {
    console.error('Update job error:', err);
    res.status(500).json({ error: 'Lỗi cập nhật tin tuyển dụng.' });
  }
});

// ==========================================================
// 5. DELETE /api/jobs/:id — Xóa tin tuyển dụng
// ==========================================================
router.delete('/:id', authenticate, requireRole('employer', 'admin'), async (req, res) => {
  try {
    await pool.query('DELETE FROM jobs WHERE id = $1', [req.params.id]);
    res.json({ message: 'Đã xóa tin tuyển dụng.' });
  } catch (err) {
    console.error('Delete job error:', err);
    res.status(500).json({ error: 'Lỗi xóa tin.' });
  }
});

// ==========================================================
// 6. POST /api/jobs/upload-logo — Upload logo công ty
// ==========================================================
router.post('/upload-logo', authenticate, requireRole('employer'), logoUpload.single('logo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Vui lòng chọn file ảnh logo.' });
    }

    const logoUrl = `/uploads/logos/${req.file.filename}`;

    // Cập nhật logo_url trong bảng employers
    const result = await pool.query(
      'UPDATE employers SET logo_url = $1 WHERE user_id = $2 RETURNING logo_url',
      [logoUrl, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ nhà tuyển dụng.' });
    }

    res.json({
      message: 'Upload logo thành công!',
      logo_url: logoUrl,
      logo_full_url: `http://localhost:5000${logoUrl}`
    });
  } catch (err) {
    console.error('Upload logo error:', err);
    res.status(500).json({ error: err.message || 'Lỗi upload logo.' });
  }
});

module.exports = router;