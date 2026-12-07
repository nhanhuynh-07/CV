const express = require('express');
const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// Tất cả routes admin đều cần authenticate + requireRole('admin')
router.use(authenticate, requireRole('admin'));

// ==========================================================
// GET /api/admin/stats — Thống kê tổng quan
// ==========================================================
router.get('/stats', async (req, res) => {
  try {
    const [
      usersRes, employersRes, jobsRes, applicationsRes,
      pendingJobsRes, newUsersRes, newJobsRes, activeJobsRes,
    ] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM users'),
      pool.query("SELECT COUNT(*) FROM users WHERE role = 'employer'"),
      pool.query('SELECT COUNT(*) FROM jobs'),
      pool.query('SELECT COUNT(*) FROM applications'),
      pool.query("SELECT COUNT(*) FROM jobs WHERE status = 'draft'"),
      pool.query("SELECT COUNT(*) FROM users WHERE created_at >= NOW() - INTERVAL '7 days'"),
      pool.query("SELECT COUNT(*) FROM jobs WHERE created_at >= NOW() - INTERVAL '1 day'"),
      pool.query("SELECT COUNT(*) FROM jobs WHERE status = 'active'"),
    ]);

    const prevMonthApps = await pool.query(`
      SELECT COUNT(*) FROM applications
      WHERE applied_at >= NOW() - INTERVAL '60 days'
        AND applied_at < NOW() - INTERVAL '30 days'
    `);
    const currentMonthApps = await pool.query(
      `SELECT COUNT(*) FROM applications WHERE applied_at >= NOW() - INTERVAL '30 days'`
    );

    const prevCount = parseInt(prevMonthApps.rows[0].count) || 1;
    const currCount = parseInt(currentMonthApps.rows[0].count);
    const appGrowth = Math.round(((currCount - prevCount) / prevCount) * 100);

    res.json({
      total_users: parseInt(usersRes.rows[0].count),
      total_employers: parseInt(employersRes.rows[0].count),
      total_jobs: parseInt(jobsRes.rows[0].count),
      total_applications: parseInt(applicationsRes.rows[0].count),
      pending_jobs: parseInt(pendingJobsRes.rows[0].count),
      new_users_week: parseInt(newUsersRes.rows[0].count),
      new_jobs_today: parseInt(newJobsRes.rows[0].count),
      active_jobs: parseInt(activeJobsRes.rows[0].count),
      app_growth_percent: appGrowth,
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Loi lay thong ke.' });
  }
});

// ==========================================================
// GET /api/admin/users — Danh sach nguoi dung
// ==========================================================
router.get('/users', async (req, res) => {
  try {
    const { search = '', role = '', page = 1, limit = 15 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const conditions = [];
    const params = [];
    let pc = 1;

    if (search) {
      conditions.push(`(u.email ILIKE $${pc} OR COALESCE(c.full_name, e.company_name, '') ILIKE $${pc})`);
      params.push(`%${search}%`);
      pc++;
    }
    if (role && role !== 'all') {
      conditions.push(`u.role = $${pc}`);
      params.push(role);
      pc++;
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(parseInt(limit), offset);

    const query = `
      SELECT
        u.id, u.email, u.role, u.is_active, u.created_at,
        COALESCE(c.full_name, e.company_name, 'N/A') AS display_name,
        COALESCE(c.phone, '') AS phone,
        COALESCE(c.location, e.location, '') AS location,
        COUNT(*) OVER() AS total_count
      FROM users u
      LEFT JOIN candidates c ON c.user_id = u.id
      LEFT JOIN employers e ON e.user_id = u.id
      ${where}
      ORDER BY u.created_at DESC
      LIMIT $${pc} OFFSET $${pc + 1}
    `;
    const result = await pool.query(query, params);
    const total = result.rows[0]?.total_count || 0;

    res.json({
      users: result.rows,
      pagination: {
        total: parseInt(total),
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Admin get users error:', err);
    res.status(500).json({ error: 'Loi lay danh sach nguoi dung.' });
  }
});

// ==========================================================
// POST /api/admin/users — Tao nguoi dung moi
// ==========================================================
router.post('/users', async (req, res) => {
  try {
    const { email, password, role = 'candidate', full_name, company_name } = req.body;
    if (!email || !password || !full_name) {
      return res.status(400).json({ error: 'Vui long dien day du thong tin.' });
    }

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rowCount > 0) {
      return res.status(409).json({ error: 'Email da ton tai.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const userResult = await pool.query(
      'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id, email, role',
      [email, password_hash, role]
    );
    const user = userResult.rows[0];

    if (role === 'candidate') {
      await pool.query('INSERT INTO candidates (user_id, full_name) VALUES ($1, $2)', [user.id, full_name]);
    } else if (role === 'employer') {
      await pool.query('INSERT INTO employers (user_id, company_name) VALUES ($1, $2)', [user.id, company_name || full_name]);
    }

    res.status(201).json({ message: 'Tao nguoi dung thanh cong!', user });
  } catch (err) {
    console.error('Admin create user error:', err);
    res.status(500).json({ error: 'Loi tao nguoi dung.' });
  }
});

// ==========================================================
// PUT /api/admin/users/:id — Cap nhat trang thai user
// ==========================================================
router.put('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active, role } = req.body;

    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ error: 'Khong the thay doi tai khoan cua chinh minh.' });
    }

    const fields = [];
    const values = [];
    let pc = 1;

    if (is_active !== undefined) { fields.push(`is_active = $${pc++}`); values.push(is_active); }
    if (role) { fields.push(`role = $${pc++}`); values.push(role); }
    fields.push(`updated_at = NOW()`);
    values.push(parseInt(id));

    const result = await pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${pc} RETURNING id, email, role, is_active`,
      values
    );

    if (result.rowCount === 0) return res.status(404).json({ error: 'Khong tim thay nguoi dung.' });
    res.json({ message: 'Cap nhat thanh cong!', user: result.rows[0] });
  } catch (err) {
    console.error('Admin update user error:', err);
    res.status(500).json({ error: 'Loi cap nhat nguoi dung.' });
  }
});

// ==========================================================
// DELETE /api/admin/users/:id — Xoa nguoi dung
// ==========================================================
router.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ error: 'Khong the xoa tai khoan cua chinh minh.' });
    }
    await pool.query('DELETE FROM users WHERE id = $1', [id]);
    res.json({ message: 'Da xoa nguoi dung.' });
  } catch (err) {
    console.error('Admin delete user error:', err);
    res.status(500).json({ error: 'Loi xoa nguoi dung.' });
  }
});

// ==========================================================
// GET /api/admin/companies — Danh sach nha tuyen dung / cong ty
// ==========================================================
router.get('/companies', async (req, res) => {
  try {
    const { search = '', verified = '', active = '', page = 1, limit = 15 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const conditions = [];
    const params = [];
    let pc = 1;

    if (search) {
      conditions.push(`(e.company_name ILIKE $${pc} OR COALESCE(e.industry, '') ILIKE $${pc} OR COALESCE(e.location, '') ILIKE $${pc} OR u.email ILIKE $${pc})`);
      params.push(`%${search}%`);
      pc++;
    }
    if (verified === 'verified') {
      conditions.push(`e.is_verified = TRUE`);
    } else if (verified === 'unverified') {
      conditions.push(`e.is_verified = FALSE`);
    }
    if (active === 'active') {
      conditions.push(`u.is_active = TRUE`);
    } else if (active === 'locked') {
      conditions.push(`u.is_active = FALSE`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(parseInt(limit), offset);

    const query = `
      SELECT
        e.*,
        u.email, u.is_active, u.created_at AS user_created_at,
        (SELECT COUNT(*) FROM jobs j WHERE j.employer_id = e.id) AS total_jobs,
        (SELECT COUNT(*) FROM jobs j WHERE j.employer_id = e.id AND j.status = 'active') AS active_jobs,
        (SELECT COUNT(*) FROM applications a JOIN jobs j ON a.job_id = j.id WHERE j.employer_id = e.id) AS total_applications,
        COUNT(*) OVER() AS total_count
      FROM employers e
      JOIN users u ON e.user_id = u.id
      ${where}
      ORDER BY e.created_at DESC
      LIMIT $${pc} OFFSET $${pc + 1}
    `;

    const result = await pool.query(query, params);
    const total = result.rows[0]?.total_count || 0;

    res.json({
      companies: result.rows,
      pagination: {
        total: parseInt(total),
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Admin get companies error:', err);
    res.status(500).json({ error: 'Loi lay danh sach nha tuyen dung.' });
  }
});

// ==========================================================
// PUT /api/admin/companies/:id — Duyet / khoa / cap nhat nha tuyen dung
// ==========================================================
router.put('/companies/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { is_verified, is_active, company_name, industry, company_size, website, location, description } = req.body;

    const existing = await pool.query('SELECT * FROM employers WHERE id = $1', [id]);
    if (existing.rowCount === 0) {
      return res.status(404).json({ error: 'Khong tim thay nha tuyen dung.' });
    }
    const employer = existing.rows[0];

    if (is_active !== undefined) {
      await pool.query(
        'UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2',
        [is_active, employer.user_id]
      );
    }

    const fields = [];
    const values = [];
    let pc = 1;
    if (is_verified !== undefined) { fields.push(`is_verified = $${pc++}`); values.push(is_verified); }
    if (company_name !== undefined) { fields.push(`company_name = $${pc++}`); values.push(company_name); }
    if (industry !== undefined) { fields.push(`industry = $${pc++}`); values.push(industry); }
    if (company_size !== undefined) { fields.push(`company_size = $${pc++}`); values.push(company_size); }
    if (website !== undefined) { fields.push(`website = $${pc++}`); values.push(website); }
    if (location !== undefined) { fields.push(`location = $${pc++}`); values.push(location); }
    if (description !== undefined) { fields.push(`description = $${pc++}`); values.push(description); }

    let updatedCompany = employer;
    if (fields.length > 0) {
      fields.push('updated_at = NOW()');
      values.push(id);
      const result = await pool.query(
        `UPDATE employers SET ${fields.join(', ')} WHERE id = $${pc} RETURNING *`,
        values
      );
      updatedCompany = result.rows[0];
    }

    const userRes = await pool.query('SELECT email, is_active FROM users WHERE id = $1', [employer.user_id]);
    res.json({
      message: 'Cap nhat nha tuyen dung thanh cong!',
      company: {
        ...updatedCompany,
        email: userRes.rows[0]?.email,
        is_active: userRes.rows[0]?.is_active
      }
    });
  } catch (err) {
    console.error('Admin update company error:', err);
    res.status(500).json({ error: 'Loi cap nhat nha tuyen dung.' });
  }
});

// ==========================================================
// DELETE /api/admin/companies/:id — Xoa nha tuyen dung
// ==========================================================
router.delete('/companies/:id', async (req, res) => {
  try {
    const existing = await pool.query('SELECT user_id FROM employers WHERE id = $1', [req.params.id]);
    if (existing.rowCount === 0) {
      return res.status(404).json({ error: 'Khong tim thay nha tuyen dung.' });
    }
    await pool.query('DELETE FROM users WHERE id = $1', [existing.rows[0].user_id]);
    res.json({ message: 'Da xoa nha tuyen dung.' });
  } catch (err) {
    console.error('Admin delete company error:', err);
    res.status(500).json({ error: 'Loi xoa nha tuyen dung.' });
  }
});

// ==========================================================
// GET /api/admin/applications — Tat ca don ung tuyen
// ==========================================================
router.get('/applications', async (req, res) => {
  try {
    const { search = '', status = '', employer_id = '', page = 1, limit = 15 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const conditions = [];
    const params = [];
    let pc = 1;

    if (search) {
      conditions.push(`(c.full_name ILIKE $${pc} OR u.email ILIKE $${pc} OR COALESCE(a.candidate_email, '') ILIKE $${pc} OR j.title ILIKE $${pc} OR e.company_name ILIKE $${pc})`);
      params.push(`%${search}%`);
      pc++;
    }
    if (status && status !== 'all') {
      conditions.push(`a.status = $${pc}`);
      params.push(status);
      pc++;
    }
    if (employer_id) {
      conditions.push(`e.id = $${pc}`);
      params.push(parseInt(employer_id));
      pc++;
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(parseInt(limit), offset);

    const query = `
      SELECT
        a.id, a.status, a.applied_at, a.updated_at, a.cover_letter, a.cv_url,
        a.candidate_email, a.candidate_phone,
        j.id AS job_id, j.title AS job_title, j.location AS job_location, j.job_type,
        e.id AS employer_id, e.company_name, e.logo_url,
        c.id AS candidate_id, c.full_name AS candidate_name, c.phone AS profile_phone,
        c.location AS candidate_location, c.headline,
        u.email AS account_email,
        (SELECT r.id FROM resumes r WHERE r.candidate_id = c.id ORDER BY r.is_primary DESC, r.created_at DESC LIMIT 1) AS primary_resume_id,
        COUNT(*) OVER() AS total_count
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN employers e ON j.employer_id = e.id
      JOIN candidates c ON a.candidate_id = c.id
      JOIN users u ON c.user_id = u.id
      ${where}
      ORDER BY a.applied_at DESC
      LIMIT $${pc} OFFSET $${pc + 1}
    `;

    const [result, countsRes] = await Promise.all([
      pool.query(query, params),
      pool.query('SELECT status, COUNT(*)::int AS count FROM applications GROUP BY status')
    ]);

    const total = result.rows[0]?.total_count || 0;
    const status_counts = {};
    let allCount = 0;
    for (const row of countsRes.rows) {
      status_counts[row.status] = row.count;
      allCount += row.count;
    }
    status_counts.all = allCount;

    res.json({
      applications: result.rows,
      status_counts,
      pagination: {
        total: parseInt(total),
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Admin get applications error:', err);
    res.status(500).json({ error: 'Loi lay danh sach don ung tuyen.' });
  }
});

// ==========================================================
// PUT /api/admin/applications/:id — Cap nhat trang thai don ung tuyen
// ==========================================================
router.put('/applications/:id', async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'reviewing', 'interview', 'offer', 'rejected', 'withdrawn'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Trang thai khong hop le.' });
    }

    const result = await pool.query(
      'UPDATE applications SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Khong tim thay don ung tuyen.' });
    }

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
        pending: 'Chờ duyệt',
        reviewing: 'Đang xem xét',
        interview: 'Mời phỏng vấn',
        offer: 'Được nhận việc (Offer)',
        rejected: 'Từ chối hồ sơ',
        withdrawn: 'Đã rút đơn'
      };
      await pool.query(
        `INSERT INTO notifications (user_id, type, title, message) VALUES ($1, $2, $3, $4)`,
        [
          candidateUserId,
          'application_update',
          'Cập nhật trạng thái ứng tuyển',
          `Hồ sơ của bạn cho vị trí "${jobTitle}" đã được quản trị viên chuyển sang trạng thái: ${statusLabels[status] || status}.`
        ]
      );
    }

    res.json({ message: 'Cap nhat don ung tuyen thanh cong!', application: result.rows[0] });
  } catch (err) {
    console.error('Admin update application error:', err);
    res.status(500).json({ error: 'Loi cap nhat don ung tuyen.' });
  }
});

// ==========================================================
// DELETE /api/admin/applications/:id — Xoa don ung tuyen
// ==========================================================
router.delete('/applications/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM applications WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Khong tim thay don ung tuyen.' });
    }
    res.json({ message: 'Da xoa don ung tuyen.' });
  } catch (err) {
    console.error('Admin delete application error:', err);
    res.status(500).json({ error: 'Loi xoa don ung tuyen.' });
  }
});

// ==========================================================
// GET /api/admin/jobs — Tat ca tin tuyen dung
// ==========================================================
router.get('/jobs', async (req, res) => {
  try {
    const { search = '', status = '', employer_id = '', page = 1, limit = 15 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const conditions = [];
    const params = [];
    let pc = 1;

    if (search) {
      conditions.push(`(j.title ILIKE $${pc} OR e.company_name ILIKE $${pc})`);
      params.push(`%${search}%`);
      pc++;
    }
    if (status && status !== 'all') {
      conditions.push(`j.status = $${pc}`);
      params.push(status);
      pc++;
    }
    if (employer_id) {
      conditions.push(`j.employer_id = $${pc}`);
      params.push(parseInt(employer_id));
      pc++;
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(parseInt(limit), offset);

    const query = `
      SELECT
        j.id, j.title, j.status, j.location, j.job_type,
        j.salary_min, j.salary_max, j.salary_currency,
        j.views_count, j.created_at,
        e.company_name, e.logo_url, e.is_verified,
        (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS application_count,
        COUNT(*) OVER() AS total_count
      FROM jobs j
      JOIN employers e ON j.employer_id = e.id
      ${where}
      ORDER BY j.created_at DESC
      LIMIT $${pc} OFFSET $${pc + 1}
    `;

    const result = await pool.query(query, params);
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
    console.error('Admin get jobs error:', err);
    res.status(500).json({ error: 'Loi lay danh sach tin tuyen dung.' });
  }
});

// ==========================================================
// PUT /api/admin/jobs/:id — Cap nhat trang thai tin
// ==========================================================
router.put('/jobs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const result = await pool.query(
      'UPDATE jobs SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, title, status',
      [status, id]
    );

    if (result.rowCount === 0) return res.status(404).json({ error: 'Khong tim thay tin tuyen dung.' });
    res.json({ message: 'Cap nhat tin thanh cong!', job: result.rows[0] });
  } catch (err) {
    console.error('Admin update job error:', err);
    res.status(500).json({ error: 'Loi cap nhat tin.' });
  }
});

// ==========================================================
// DELETE /api/admin/jobs/:id — Xoa tin tuyen dung
// ==========================================================
router.delete('/jobs/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM jobs WHERE id = $1', [req.params.id]);
    res.json({ message: 'Da xoa tin tuyen dung.' });
  } catch (err) {
    console.error('Admin delete job error:', err);
    res.status(500).json({ error: 'Loi xoa tin.' });
  }
});

// ==========================================================
// GET /api/admin/reports — Bao cao thong ke
// ==========================================================
router.get('/reports', async (req, res) => {
  try {
    const [dailyUsers, dailyJobs, dailyApps, jobsByType, jobsByIndustry, appsByStatus, topCompanies] = await Promise.all([
      pool.query(`
        SELECT DATE(created_at) AS date, COUNT(*) AS count
        FROM users WHERE created_at >= NOW() - INTERVAL '7 days'
        GROUP BY DATE(created_at) ORDER BY date ASC
      `),
      pool.query(`
        SELECT DATE(created_at) AS date, COUNT(*) AS count
        FROM jobs WHERE created_at >= NOW() - INTERVAL '7 days'
        GROUP BY DATE(created_at) ORDER BY date ASC
      `),
      pool.query(`
        SELECT DATE(applied_at) AS date, COUNT(*) AS count
        FROM applications WHERE applied_at >= NOW() - INTERVAL '7 days'
        GROUP BY DATE(applied_at) ORDER BY date ASC
      `),
      pool.query(`SELECT job_type, COUNT(*) AS count FROM jobs GROUP BY job_type ORDER BY count DESC`),
      pool.query(`
        SELECT COALESCE(industry, 'Khac') AS industry, COUNT(*) AS count
        FROM jobs GROUP BY industry ORDER BY count DESC LIMIT 8
      `),
      pool.query(`SELECT status, COUNT(*) AS count FROM applications GROUP BY status`),
      pool.query(`
        SELECT e.company_name, COUNT(j.id) AS job_count
        FROM employers e LEFT JOIN jobs j ON j.employer_id = e.id
        GROUP BY e.id, e.company_name ORDER BY job_count DESC LIMIT 5
      `)
    ]);

    res.json({
      daily_users: dailyUsers.rows,
      daily_jobs: dailyJobs.rows,
      daily_applications: dailyApps.rows,
      jobs_by_type: jobsByType.rows,
      jobs_by_industry: jobsByIndustry.rows,
      apps_by_status: appsByStatus.rows,
      top_companies: topCompanies.rows,
    });
  } catch (err) {
    console.error('Admin reports error:', err);
    res.status(500).json({ error: 'Loi lay bao cao.' });
  }
});

module.exports = router;
