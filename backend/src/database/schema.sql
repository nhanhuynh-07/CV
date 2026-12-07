-- =============================================
-- JOB PORTAL DATABASE SCHEMA
-- PostgreSQL
-- Chạy lệnh: psql -U postgres -d job_portal -f schema.sql
-- =============================================

-- Tạo database (chạy với user postgres)
-- CREATE DATABASE job_portal;

-- =============================================
-- BẢNG USERS (Tài khoản)
-- =============================================
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20) NOT NULL DEFAULT 'candidate'
                CHECK (role IN ('candidate', 'employer', 'admin')),
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW()
);

-- =============================================
-- BẢNG CANDIDATES (Hồ sơ ứng viên)
-- =============================================
CREATE TABLE IF NOT EXISTS candidates (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  full_name      VARCHAR(255) NOT NULL,
  phone          VARCHAR(20),
  date_of_birth  DATE,
  gender         VARCHAR(10) CHECK (gender IN ('male', 'female', 'other')),
  location       VARCHAR(255),
  avatar_url     TEXT,
  headline       TEXT,       -- "Senior React Developer"
  summary        TEXT,       -- Giới thiệu bản thân
  created_at     TIMESTAMP DEFAULT NOW(),
  updated_at     TIMESTAMP DEFAULT NOW()
);

-- =============================================
-- BẢNG EMPLOYERS (Nhà tuyển dụng)
-- =============================================
CREATE TABLE IF NOT EXISTS employers (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(255) NOT NULL,
  industry     VARCHAR(100),
  company_size VARCHAR(50),   -- "1-50", "51-200", "201-500",...
  website      VARCHAR(255),
  logo_url     TEXT,
  description  TEXT,
  location     VARCHAR(255),
  is_verified  BOOLEAN DEFAULT FALSE,
  created_at   TIMESTAMP DEFAULT NOW(),
  updated_at   TIMESTAMP DEFAULT NOW()
);

-- =============================================
-- BẢNG JOBS (Tin tuyển dụng)
-- =============================================
CREATE TABLE IF NOT EXISTS jobs (
  id              SERIAL PRIMARY KEY,
  employer_id     INTEGER REFERENCES employers(id) ON DELETE CASCADE,
  title           VARCHAR(255) NOT NULL,
  description     TEXT NOT NULL,
  requirements    TEXT,
  benefits        TEXT,
  location        VARCHAR(255),
  job_type        VARCHAR(20) DEFAULT 'full-time'
                  CHECK (job_type IN ('full-time', 'part-time', 'remote', 'internship', 'contract')),
  salary_min      DECIMAL(15,0),
  salary_max      DECIMAL(15,0),
  salary_currency VARCHAR(10) DEFAULT 'VND',
  experience_years INTEGER DEFAULT 0,
  status          VARCHAR(20) DEFAULT 'active'
                  CHECK (status IN ('active', 'paused', 'closed', 'draft')),
  deadline        DATE,
  views_count     INTEGER DEFAULT 0,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

-- =============================================
-- BẢNG SKILLS (Kỹ năng)
-- =============================================
CREATE TABLE IF NOT EXISTS skills (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(100) UNIQUE NOT NULL,
  category   VARCHAR(100)
);

-- Kỹ năng của job
CREATE TABLE IF NOT EXISTS job_skills (
  job_id   INTEGER REFERENCES jobs(id) ON DELETE CASCADE,
  skill_id INTEGER REFERENCES skills(id) ON DELETE CASCADE,
  PRIMARY KEY (job_id, skill_id)
);

-- Kỹ năng của ứng viên
CREATE TABLE IF NOT EXISTS candidate_skills (
  candidate_id INTEGER REFERENCES candidates(id) ON DELETE CASCADE,
  skill_id     INTEGER REFERENCES skills(id) ON DELETE CASCADE,
  level        VARCHAR(20) DEFAULT 'intermediate'
               CHECK (level IN ('beginner', 'intermediate', 'advanced', 'expert')),
  PRIMARY KEY (candidate_id, skill_id)
);

-- =============================================
-- BẢNG APPLICATIONS (Đơn ứng tuyển)
-- =============================================
CREATE TABLE IF NOT EXISTS applications (
  id           SERIAL PRIMARY KEY,
  job_id       INTEGER REFERENCES jobs(id) ON DELETE CASCADE,
  candidate_id INTEGER REFERENCES candidates(id) ON DELETE CASCADE,
  cover_letter TEXT,
  status       VARCHAR(30) DEFAULT 'pending'
               CHECK (status IN ('pending', 'reviewing', 'interview', 'offer', 'rejected', 'withdrawn')),
  applied_at   TIMESTAMP DEFAULT NOW(),
  updated_at   TIMESTAMP DEFAULT NOW(),
  UNIQUE(job_id, candidate_id)
);

-- =============================================
-- BẢNG SAVED JOBS (Việc làm đã lưu)
-- =============================================
CREATE TABLE IF NOT EXISTS saved_jobs (
  candidate_id INTEGER REFERENCES candidates(id) ON DELETE CASCADE,
  job_id       INTEGER REFERENCES jobs(id) ON DELETE CASCADE,
  saved_at     TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (candidate_id, job_id)
);

-- =============================================
-- BẢNG RESUMES (CV)
-- =============================================
CREATE TABLE IF NOT EXISTS resumes (
  id           SERIAL PRIMARY KEY,
  candidate_id INTEGER REFERENCES candidates(id) ON DELETE CASCADE,
  title        VARCHAR(255) NOT NULL,
  file_url     TEXT,
  is_primary   BOOLEAN DEFAULT FALSE,
  created_at   TIMESTAMP DEFAULT NOW()
);

-- =============================================
-- BẢNG WORK EXPERIENCES (Kinh nghiệm làm việc)
-- =============================================
CREATE TABLE IF NOT EXISTS work_experiences (
  id           SERIAL PRIMARY KEY,
  resume_id    INTEGER REFERENCES resumes(id) ON DELETE CASCADE,
  company_name VARCHAR(255) NOT NULL,
  position     VARCHAR(255) NOT NULL,
  location     VARCHAR(255),
  start_date   DATE NOT NULL,
  end_date     DATE,
  is_current   BOOLEAN DEFAULT FALSE,
  description  TEXT,
  created_at   TIMESTAMP DEFAULT NOW()
);

-- =============================================
-- BẢNG EDUCATIONS (Học vấn)
-- =============================================
CREATE TABLE IF NOT EXISTS educations (
  id             SERIAL PRIMARY KEY,
  resume_id      INTEGER REFERENCES resumes(id) ON DELETE CASCADE,
  school_name    VARCHAR(255) NOT NULL,
  degree         VARCHAR(100),
  field_of_study VARCHAR(255),
  start_date     DATE,
  end_date       DATE,
  is_current     BOOLEAN DEFAULT FALSE,
  gpa            DECIMAL(3,2),
  description    TEXT,
  created_at     TIMESTAMP DEFAULT NOW()
);

-- =============================================
-- BẢNG NOTIFICATIONS (Thông báo)
-- =============================================
CREATE TABLE IF NOT EXISTS notifications (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
  type       VARCHAR(50),   -- 'application_update', 'new_job', 'message'
  title      VARCHAR(255),
  message    TEXT,
  is_read    BOOLEAN DEFAULT FALSE,
  link       VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW()
);

-- =============================================
-- INDEX để tăng performance
-- =============================================
CREATE INDEX IF NOT EXISTS idx_jobs_employer ON jobs(employer_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_created ON jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_job ON applications(job_id);
CREATE INDEX IF NOT EXISTS idx_applications_candidate ON applications(candidate_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);

-- =============================================
-- DỮ LIỆU MẪU (Sample Data)
-- =============================================

-- Skills
INSERT INTO skills (name, category) VALUES
  ('JavaScript', 'Programming'), ('TypeScript', 'Programming'),
  ('Python', 'Programming'), ('Java', 'Programming'),
  ('React', 'Frontend'), ('Vue.js', 'Frontend'), ('Angular', 'Frontend'),
  ('Node.js', 'Backend'), ('Express', 'Backend'), ('Django', 'Backend'),
  ('PostgreSQL', 'Database'), ('MySQL', 'Database'), ('MongoDB', 'Database'),
  ('Docker', 'DevOps'), ('Kubernetes', 'DevOps'), ('AWS', 'Cloud'),
  ('Figma', 'Design'), ('Photoshop', 'Design')
ON CONFLICT (name) DO NOTHING;

-- User mẫu - Ứng viên
INSERT INTO users (email, password_hash, role) VALUES
  ('candidate@demo.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'candidate'),
  ('employer@demo.com',  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'employer'),
  ('admin@demo.com',     '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'admin')
ON CONFLICT (email) DO NOTHING;
-- Mật khẩu: demo123456

-- Candidate mẫu
INSERT INTO candidates (user_id, full_name, phone, location, headline, summary)
SELECT id, 'Nguyễn Văn An', '0901234567', 'Hà Nội', 'Senior React Developer',
  'Lập trình viên Frontend với 5 năm kinh nghiệm, chuyên React và TypeScript.'
FROM users WHERE email = 'candidate@demo.com'
ON CONFLICT (user_id) DO NOTHING;

-- Employer mẫu
INSERT INTO employers (user_id, company_name, industry, company_size, location, description)
SELECT id, 'TechVision Corp', 'Công nghệ thông tin', '51-200', 'TP. Hồ Chí Minh',
  'Công ty công nghệ hàng đầu chuyên phát triển phần mềm và giải pháp AI.'
FROM users WHERE email = 'employer@demo.com'
ON CONFLICT (user_id) DO NOTHING;

-- Jobs mẫu
INSERT INTO jobs (employer_id, title, description, location, job_type, salary_min, salary_max, experience_years, status, deadline)
SELECT e.id,
  'Senior Frontend Developer',
  'Phát triển giao diện web hiện đại với React và TypeScript. Làm việc trong môi trường agile năng động.',
  'Hà Nội / Remote',
  'full-time',
  25000000, 45000000,
  3, 'active',
  NOW() + INTERVAL '30 days'
FROM employers e
JOIN users u ON e.user_id = u.id
WHERE u.email = 'employer@demo.com';
