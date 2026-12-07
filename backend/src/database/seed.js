// Script thêm dữ liệu mẫu phong phú
const { Client } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const client = new Client({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'job_portal',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

async function seed() {
  await client.connect();
  console.log('🌱 Bắt đầu thêm dữ liệu mẫu...\n');

  const hash = await bcrypt.hash('demo123456', 10);

  // ====== USERS ======
  const users = [
    { email: 'candidate@demo.com', role: 'candidate' },
    { email: 'employer@demo.com',  role: 'employer' },
    { email: 'admin@demo.com',     role: 'admin' },
    { email: 'nguyen.thi.lan@gmail.com', role: 'candidate' },
    { email: 'tran.van.duc@gmail.com',   role: 'candidate' },
    { email: 'le.minh.khoa@gmail.com',   role: 'candidate' },
    { email: 'fpt.software@company.vn',  role: 'employer' },
    { email: 'vingroup.hr@company.vn',   role: 'employer' },
    { email: 'viettel.tech@company.vn',  role: 'employer' },
    { email: 'momo.hr@company.vn',       role: 'employer' },
  ];

  const userIds = {};
  for (const u of users) {
    const res = await client.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET role = EXCLUDED.role
       RETURNING id`,
      [u.email, hash, u.role]
    );
    userIds[u.email] = res.rows[0].id;
    console.log(`✓ User: ${u.email}`);
  }

  // ====== CANDIDATES ======
  const candidates = [
    { email: 'candidate@demo.com', name: 'Nguyễn Văn An', phone: '0901234567', location: 'Hà Nội', headline: 'Senior React Developer', summary: 'Lập trình viên Frontend 5 năm kinh nghiệm, chuyên React và TypeScript. Đam mê xây dựng sản phẩm đẹp và hiệu quả.' },
    { email: 'nguyen.thi.lan@gmail.com', name: 'Nguyễn Thị Lan', phone: '0912345678', location: 'TP. Hồ Chí Minh', headline: 'Full Stack Developer', summary: 'Phát triển web với Node.js và React, 3 năm kinh nghiệm tại các startup.' },
    { email: 'tran.van.duc@gmail.com', name: 'Trần Văn Đức', phone: '0923456789', location: 'Đà Nẵng', headline: 'Backend Developer - Java Spring', summary: 'Chuyên gia Java Spring Boot, kinh nghiệm xây dựng microservices và REST API.' },
    { email: 'le.minh.khoa@gmail.com', name: 'Lê Minh Khoa', phone: '0934567890', location: 'Hà Nội', headline: 'Mobile Developer (React Native)', summary: 'Phát triển ứng dụng di động iOS/Android với React Native, có 2 app trên store.' },
  ];

  const candidateIds = {};
  for (const c of candidates) {
    const userId = userIds[c.email];
    const res = await client.query(
      `INSERT INTO candidates (user_id, full_name, phone, location, headline, summary)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id) DO UPDATE SET full_name=EXCLUDED.full_name, headline=EXCLUDED.headline
       RETURNING id`,
      [userId, c.name, c.phone, c.location, c.headline, c.summary]
    );
    candidateIds[c.email] = res.rows[0].id;
    console.log(`✓ Candidate: ${c.name}`);
  }

  // ====== EMPLOYERS ======
  const employers = [
    { email: 'employer@demo.com',       name: 'TechVision Corp',    industry: 'Công nghệ thông tin', size: '51-200',    location: 'TP. HCM',   desc: 'Công ty công nghệ hàng đầu chuyên phát triển phần mềm và giải pháp AI.' },
    { email: 'fpt.software@company.vn', name: 'FPT Software',       industry: 'Công nghệ thông tin', size: '5000+',     location: 'Hà Nội',    desc: 'Tập đoàn FPT - Công ty phần mềm lớn nhất Việt Nam, hoạt động tại 30+ quốc gia.' },
    { email: 'vingroup.hr@company.vn',  name: 'VinGroup Tech',      industry: 'Công nghệ - Bất động sản', size: '1000-5000', location: 'Hà Nội', desc: 'Bộ phận công nghệ của Tập đoàn Vingroup, phát triển VinAI, VinBigData.' },
    { email: 'viettel.tech@company.vn', name: 'Viettel Cyber Sec',  industry: 'Viễn thông - An ninh mạng', size: '500-1000', location: 'Hà Nội', desc: 'Đơn vị an ninh mạng thuộc Tập đoàn Viettel, bảo vệ hạ tầng quốc gia.' },
    { email: 'momo.hr@company.vn',      name: 'MoMo (M_Service)',   industry: 'Fintech',             size: '500-1000',  location: 'TP. HCM',   desc: 'Ví điện tử MoMo - nền tảng thanh toán số hàng đầu Việt Nam với 31 triệu người dùng.' },
  ];

  const employerIds = {};
  for (const e of employers) {
    const userId = userIds[e.email];
    const res = await client.query(
      `INSERT INTO employers (user_id, company_name, industry, company_size, location, description, is_verified)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE)
       ON CONFLICT (user_id) DO UPDATE SET company_name=EXCLUDED.company_name
       RETURNING id`,
      [userId, e.name, e.industry, e.size, e.location, e.desc]
    );
    employerIds[e.email] = res.rows[0].id;
    console.log(`✓ Employer: ${e.name}`);
  }

  // ====== SKILLS ======
  const skillNames = [
    'JavaScript', 'TypeScript', 'Python', 'Java', 'C#', 'Go', 'Rust',
    'React', 'Vue.js', 'Angular', 'Next.js', 'Node.js', 'Express',
    'Django', 'Spring Boot', 'Laravel', 'FastAPI',
    'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch',
    'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure',
    'Git', 'CI/CD', 'Linux', 'Nginx',
    'React Native', 'Flutter', 'Swift', 'Kotlin',
    'Figma', 'UI/UX', 'GraphQL', 'REST API',
    'Machine Learning', 'TensorFlow', 'PyTorch', 'Data Analysis',
  ];
  const skillIds = {};
  for (const name of skillNames) {
    const res = await client.query(
      `INSERT INTO skills (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name=EXCLUDED.name RETURNING id`,
      [name]
    );
    skillIds[name] = res.rows[0].id;
  }
  console.log(`✓ Đã tạo ${skillNames.length} kỹ năng`);

  // ====== JOBS ======
  const jobs = [
    {
      email: 'fpt.software@company.vn',
      title: 'Senior Frontend Developer (React)',
      description: 'Chúng tôi tìm kiếm Senior Frontend Developer có kinh nghiệm với React và TypeScript để tham gia đội ngũ phát triển sản phẩm SaaS toàn cầu. Bạn sẽ làm việc với các kỹ sư hàng đầu và xây dựng giao diện người dùng hiện đại.',
      requirements: '- Tối thiểu 3 năm kinh nghiệm React\n- Thành thạo TypeScript\n- Kinh nghiệm với Redux/Zustand\n- Hiểu biết về performance optimization\n- Tiếng Anh giao tiếp',
      benefits: '- Lương cạnh tranh: 30-50 triệu/tháng\n- Thưởng dự án, thưởng KPI\n- BHXH đầy đủ\n- Laptop MacBook\n- Du lịch công ty hàng năm\n- Đào tạo và chứng chỉ quốc tế',
      location: 'Hà Nội / Remote',
      job_type: 'full-time',
      salary_min: 30000000, salary_max: 50000000,
      experience_years: 3,
      skills: ['React', 'TypeScript', 'JavaScript', 'Redux', 'Git'],
    },
    {
      email: 'fpt.software@company.vn',
      title: 'Backend Developer - Node.js',
      description: 'Tham gia xây dựng hệ thống backend cho ứng dụng fintech xử lý hàng triệu giao dịch mỗi ngày. Môi trường làm việc quốc tế, cơ hội onsite nước ngoài.',
      requirements: '- 2+ năm kinh nghiệm Node.js\n- Thành thạo PostgreSQL/MongoDB\n- Hiểu về microservices\n- Kinh nghiệm với Docker/K8s là lợi thế',
      benefits: '- Lương: 20-35 triệu/tháng\n- Cơ hội onsite Nhật Bản, Singapore\n- Flexible working hours\n- Bảo hiểm sức khỏe cao cấp',
      location: 'TP. Hồ Chí Minh',
      job_type: 'full-time',
      salary_min: 20000000, salary_max: 35000000,
      experience_years: 2,
      skills: ['Node.js', 'Express', 'PostgreSQL', 'MongoDB', 'Docker'],
    },
    {
      email: 'vingroup.hr@company.vn',
      title: 'AI/ML Engineer - Computer Vision',
      description: 'Tham gia đội ngũ VinAI nghiên cứu và phát triển các model Computer Vision ứng dụng trong xe tự lái, nhận dạng khuôn mặt, và smart city. Cơ hội làm việc với các nhà khoa học hàng đầu.',
      requirements: '- Bằng Thạc sĩ/Tiến sĩ Computer Science hoặc liên quan\n- Kinh nghiệm với PyTorch/TensorFlow\n- Hiểu biết sâu về CNN, Object Detection\n- Có publication tại hội nghị quốc tế là lợi thế',
      benefits: '- Lương: 40-80 triệu/tháng\n- Stock options\n- Ngân sách R&D riêng\n- Hợp tác với MIT, Stanford\n- Publish research papers',
      location: 'Hà Nội',
      job_type: 'full-time',
      salary_min: 40000000, salary_max: 80000000,
      experience_years: 3,
      skills: ['Python', 'TensorFlow', 'PyTorch', 'Machine Learning', 'Data Analysis'],
    },
    {
      email: 'viettel.tech@company.vn',
      title: 'Chuyên viên An ninh mạng (Pentest)',
      description: 'Thực hiện kiểm thử xâm nhập (penetration testing) trên hệ thống hạ tầng quốc gia và doanh nghiệp. Nghiên cứu lỗ hổng bảo mật và xây dựng giải pháp phòng thủ.',
      requirements: '- 2+ năm kinh nghiệm bảo mật thông tin\n- Chứng chỉ CEH, OSCP, CISSP\n- Thành thạo Kali Linux, Metasploit\n- Kiến thức về network security',
      benefits: '- Lương: 25-45 triệu/tháng\n- Chế độ nhà nước\n- Được đào tạo chứng chỉ quốc tế\n- Môi trường bảo mật cao',
      location: 'Hà Nội',
      job_type: 'full-time',
      salary_min: 25000000, salary_max: 45000000,
      experience_years: 2,
      skills: ['Linux', 'Python', 'Git', 'CI/CD'],
    },
    {
      email: 'momo.hr@company.vn',
      title: 'React Native Developer (Senior)',
      description: 'Xây dựng và phát triển ứng dụng MoMo trên iOS và Android. Tối ưu performance cho hàng triệu người dùng đồng thời. Làm việc với đội ngũ product, design và backend.',
      requirements: '- 3+ năm React Native\n- Kinh nghiệm với native modules\n- Hiểu về App Store/Play Store submission\n- Kinh nghiệm tối ưu performance\n- Thành thạo Git Flow',
      benefits: '- Lương: 35-55 triệu/tháng\n- Thưởng cuối năm 2-4 tháng lương\n- Bảo hiểm PVI cao cấp\n- Cổ phiếu công ty\n- Làm việc tại văn phòng hiện đại quận 4',
      location: 'TP. Hồ Chí Minh',
      job_type: 'full-time',
      salary_min: 35000000, salary_max: 55000000,
      experience_years: 3,
      skills: ['React Native', 'JavaScript', 'TypeScript', 'REST API', 'Git'],
    },
    {
      email: 'employer@demo.com',
      title: 'Thực tập sinh Frontend (React)',
      description: 'Cơ hội thực tập tuyệt vời cho sinh viên năm 3-4 hoặc mới tốt nghiệp. Được mentor 1:1, tham gia dự án thực tế ngay từ đầu.',
      requirements: '- Biết cơ bản HTML, CSS, JavaScript\n- Đã học qua React\n- Chăm chỉ, ham học hỏi\n- Commit ít nhất 6 tháng',
      benefits: '- Trợ cấp: 3-5 triệu/tháng\n- Xét chuyển chính thức\n- Certificate thực tập\n- Mentor kinh nghiệm 5+ năm',
      location: 'Hà Nội',
      job_type: 'internship',
      salary_min: 3000000, salary_max: 5000000,
      experience_years: 0,
      skills: ['JavaScript', 'React', 'HTML/CSS'],
    },
    {
      email: 'momo.hr@company.vn',
      title: 'Data Engineer - Python/Spark',
      description: 'Xây dựng data pipeline xử lý dữ liệu giao dịch tài chính quy mô lớn. Thiết kế và vận hành data warehouse phục vụ phân tích kinh doanh.',
      requirements: '- 2+ năm Data Engineering\n- Thành thạo Python và Spark\n- Kinh nghiệm với Kafka, Airflow\n- Hiểu về data modeling\n- Kiến thức SQL nâng cao',
      benefits: '- Lương: 30-50 triệu/tháng\n- Fintech allowance\n- Flexible remote 3 ngày/tuần',
      location: 'TP. Hồ Chí Minh / Remote',
      job_type: 'remote',
      salary_min: 30000000, salary_max: 50000000,
      experience_years: 2,
      skills: ['Python', 'PostgreSQL', 'Docker', 'AWS'],
    },
    {
      email: 'fpt.software@company.vn',
      title: 'DevOps Engineer - AWS/Kubernetes',
      description: 'Xây dựng và vận hành hạ tầng cloud cho hệ thống SaaS phục vụ 50+ khách hàng enterprise. Tự động hóa CI/CD, monitoring và incident response.',
      requirements: '- 2+ năm DevOps/SRE\n- Chứng chỉ AWS Solutions Architect\n- Thành thạo Kubernetes\n- Kinh nghiệm Terraform, Ansible\n- Monitoring: Prometheus, Grafana',
      benefits: '- Lương: 28-45 triệu/tháng\n- AWS certification support\n- Remote-friendly',
      location: 'Hà Nội / Remote',
      job_type: 'full-time',
      salary_min: 28000000, salary_max: 45000000,
      experience_years: 2,
      skills: ['Docker', 'Kubernetes', 'AWS', 'Linux', 'CI/CD'],
    },
  ];

  const jobIds = [];
  for (const job of jobs) {
    const empId = employerIds[job.email];
    const res = await client.query(
      `INSERT INTO jobs (employer_id, title, description, requirements, benefits, location, job_type, salary_min, salary_max, experience_years, status, deadline)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'active', NOW() + INTERVAL '30 days')
       RETURNING id`,
      [empId, job.title, job.description, job.requirements, job.benefits, job.location, job.job_type, job.salary_min, job.salary_max, job.experience_years]
    );
    const jobId = res.rows[0].id;
    jobIds.push(jobId);

    // Thêm skills cho job
    for (const skillName of (job.skills || [])) {
      if (skillIds[skillName]) {
        await client.query(
          `INSERT INTO job_skills (job_id, skill_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
          [jobId, skillIds[skillName]]
        );
      }
    }
    console.log(`✓ Job: ${job.title}`);
  }

  // ====== RESUMES ======
  const resumeData = [
    { email: 'candidate@demo.com', title: 'CV React Developer 2026' },
    { email: 'nguyen.thi.lan@gmail.com', title: 'CV Full Stack Developer' },
    { email: 'tran.van.duc@gmail.com', title: 'CV Java Backend Developer' },
  ];

  const resumeIds = {};
  for (const r of resumeData) {
    const candId = candidateIds[r.email];
    const res = await client.query(
      `INSERT INTO resumes (candidate_id, title, is_primary) VALUES ($1,$2,TRUE) RETURNING id`,
      [candId, r.title]
    );
    resumeIds[r.email] = res.rows[0].id;
    console.log(`✓ Resume: ${r.title}`);
  }

  // ====== WORK EXPERIENCES ======
  const exp1 = resumeIds['candidate@demo.com'];
  if (exp1) {
    await client.query(
      `INSERT INTO work_experiences (resume_id, company_name, position, location, start_date, end_date, is_current, description)
       VALUES ($1,'FPT Software','Senior Frontend Developer','Hà Nội','2022-01-01',NULL,TRUE,'Phát triển ứng dụng SaaS cho thị trường Nhật Bản. Lead team 3 người. Cải thiện performance 40%.')`,
      [exp1]
    );
    await client.query(
      `INSERT INTO work_experiences (resume_id, company_name, position, location, start_date, end_date, is_current, description)
       VALUES ($1,'Topcoder Vietnam','Frontend Developer','Hà Nội','2020-06-01','2021-12-31',FALSE,'Freelance development cho các dự án quốc tế. Làm việc với React, Vue.js.')`,
      [exp1]
    );
    console.log(`✓ Work experiences cho candidate@demo.com`);
  }

  // ====== EDUCATIONS ======
  if (exp1) {
    await client.query(
      `INSERT INTO educations (resume_id, school_name, degree, field_of_study, start_date, end_date, gpa)
       VALUES ($1,'Đại học Bách Khoa Hà Nội','Kỹ sư','Công nghệ thông tin','2016-09-01','2021-06-30',3.6)`,
      [exp1]
    );
    console.log(`✓ Education cho candidate@demo.com`);
  }

  // ====== CANDIDATE SKILLS ======
  const candSkills = [
    { email: 'candidate@demo.com', skills: [['React','expert'],['JavaScript','expert'],['TypeScript','advanced'],['Node.js','intermediate'],['PostgreSQL','intermediate']] },
    { email: 'nguyen.thi.lan@gmail.com', skills: [['React','advanced'],['Node.js','advanced'],['MongoDB','intermediate'],['Python','beginner']] },
    { email: 'tran.van.duc@gmail.com', skills: [['Java','expert'],['Spring Boot','advanced'],['PostgreSQL','advanced'],['Docker','intermediate']] },
  ];

  for (const cs of candSkills) {
    const candId = candidateIds[cs.email];
    for (const [name, level] of cs.skills) {
      if (skillIds[name] && candId) {
        await client.query(
          `INSERT INTO candidate_skills (candidate_id, skill_id, level) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`,
          [candId, skillIds[name], level]
        );
      }
    }
    console.log(`✓ Skills cho ${cs.email}`);
  }

  // ====== APPLICATIONS ======
  const appData = [
    { cEmail: 'candidate@demo.com', jobIdx: 0, status: 'reviewing', cover: 'Kính gửi FPT Software, tôi là Senior React Developer với 5 năm kinh nghiệm. Tôi rất muốn đóng góp cho team của bạn...' },
    { cEmail: 'candidate@demo.com', jobIdx: 4, status: 'interview', cover: 'Xin chào MoMo, ứng dụng của các bạn rất tuyệt vời. Tôi có kinh nghiệm React Native 3 năm...' },
    { cEmail: 'nguyen.thi.lan@gmail.com', jobIdx: 1, status: 'pending', cover: 'Kính gửi FPT Software, tôi có kinh nghiệm Node.js 3 năm...' },
    { cEmail: 'tran.van.duc@gmail.com', jobIdx: 0, status: 'rejected', cover: 'Tôi muốn ứng tuyển vị trí này...' },
    { cEmail: 'le.minh.khoa@gmail.com', jobIdx: 4, status: 'offer', cover: 'Tôi rất quan tâm đến vị trí React Native tại MoMo...' },
  ];

  for (const app of appData) {
    const candId = candidateIds[app.cEmail];
    const jobId = jobIds[app.jobIdx];
    if (candId && jobId) {
      await client.query(
        `INSERT INTO applications (job_id, candidate_id, cover_letter, status)
         VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`,
        [jobId, candId, app.cover, app.status]
      ).catch(() => {}); // ignore duplicate
      console.log(`✓ Application: ${app.cEmail} → job[${app.jobIdx}] (${app.status})`);
    }
  }

  // ====== SAVED JOBS ======
  const cand1 = candidateIds['candidate@demo.com'];
  if (cand1 && jobIds[2]) {
    await client.query(`INSERT INTO saved_jobs (candidate_id, job_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [cand1, jobIds[2]]);
    await client.query(`INSERT INTO saved_jobs (candidate_id, job_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [cand1, jobIds[6]]);
    console.log(`✓ Saved jobs cho candidate@demo.com`);
  }

  // ====== NOTIFICATIONS ======
  const userId1 = userIds['candidate@demo.com'];
  if (userId1) {
    const notifs = [
      { type: 'application_update', title: 'Đơn của bạn đang được xem xét', message: 'FPT Software đang xem xét hồ sơ của bạn cho vị trí Senior Frontend Developer.', is_read: false },
      { type: 'application_update', title: 'Chúc mừng! Bạn được mời phỏng vấn', message: 'MoMo mời bạn phỏng vấn vị trí React Native Developer vào thứ Năm 19/10/2026.', is_read: false },
      { type: 'new_job', title: 'Có 3 việc làm mới phù hợp với bạn', message: 'React Developer tại Shopee, Frontend Lead tại VNPAY, và 1 vị trí khác.', is_read: true },
    ];
    for (const n of notifs) {
      await client.query(
        `INSERT INTO notifications (user_id, type, title, message, is_read) VALUES ($1,$2,$3,$4,$5)`,
        [userId1, n.type, n.title, n.message, n.is_read]
      );
    }
    console.log(`✓ Notifications cho candidate@demo.com`);
  }

  await client.end();
  console.log('\n✅ Seed xong! Dữ liệu mẫu đã được thêm thành công.');
  console.log('\n📌 Tài khoản demo:');
  console.log('   Ứng viên: candidate@demo.com / demo123456');
  console.log('   NTD:      employer@demo.com  / demo123456');
}

seed().catch(err => {
  console.error('❌ Lỗi seed:', err.message);
  process.exit(1);
});
