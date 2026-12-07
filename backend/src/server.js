const express = require('express');
require('dotenv').config();
const cors = require('cors');
const pool = require('./config/db');
const path = require('path');

// Import routes
const authRoutes = require('./routes/auth');
const jobRoutes = require('./routes/jobs');
const applicationRoutes = require('./routes/applications');
const candidateRoutes = require('./routes/candidates');
const resumeRoutes = require('./routes/resumes');
const notificationRoutes = require('./routes/notifications');
const employerRoutes = require('./routes/employers');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 5000;

// =============================================
// MIDDLEWARE
// =============================================
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
// =============================================
// ROUTES
// =============================================
app.get('/', (req, res) => {
  res.json({
    message: '🚀 Job Portal API đang chạy!',
    version: '1.0.0',
    endpoints: {
      auth:         '/api/auth',
      jobs:         '/api/jobs',
      applications: '/api/applications',
      candidates:   '/api/candidates',
    }
  });
});

app.use('/api/auth',          authRoutes);
app.use('/api/jobs',          jobRoutes);
app.use('/api/applications',  applicationRoutes);
app.use('/api/candidates',    candidateRoutes);
app.use('/api/resumes',       resumeRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/employers',    employerRoutes);
app.use('/api/admin',        adminRoutes);
app.use('/api/ai', require('./routes/ai'));

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected', timestamp: new Date() });
  } catch (err) {
    res.status(500).json({ status: 'error', database: 'disconnected', error: err.message });
  }
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} không tồn tại.` });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Lỗi server không xác định.' });
});

// =============================================
// START SERVER
// =============================================
app.listen(PORT, async () => {
  console.log('\n=================================');
  console.log(`🚀 Job Portal API đang chạy`);
  console.log(`📡 Port: ${PORT}`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
  console.log(`🔗 Frontend: ${process.env.FRONTEND_URL}`);
  console.log('=================================\n');

  // Kiểm tra kết nối DB
  try {
    await pool.query('SELECT NOW()');
    console.log('✅ Database: Đã kết nối PostgreSQL\n');
  } catch (err) {
    console.error('❌ Database: Lỗi kết nối -', err.message);
    console.error('   👉 Chạy npm run db:init để tạo database\n');
  }
});
