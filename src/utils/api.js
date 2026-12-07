const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const fetchWithAuth = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  // Nếu upload file (FormData) thì không set Content-Type để trình duyệt tự xử lý boundary
  if (options.body instanceof FormData) {
    delete headers['Content-Type'];
  }

  const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.message || 'Lỗi kết nối API');
  }
  return res.json();
};

export const authApi = {
  login: (credentials) => fetchWithAuth('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (data) => fetchWithAuth('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => fetchWithAuth('/auth/me')
};

export const jobsApi = {
  getAll: (params) => {
    const filteredParams = Object.fromEntries(Object.entries(params || {}).filter(([_, v]) => v != null && v !== ''));
    const query = new URLSearchParams(filteredParams).toString();
    return fetchWithAuth(`/jobs${query ? `?${query}` : ''}`);
  },
  getById: (id) => fetchWithAuth(`/jobs/${id}`),
  create: (data) => fetchWithAuth('/jobs', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => fetchWithAuth(`/jobs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) => fetchWithAuth(`/jobs/${id}`, { method: 'DELETE' })
};

export const candidatesApi = {
  getSavedJobs: () => fetchWithAuth('/candidates/saved-jobs'),
  toggleSaveJob: (jobId) => fetchWithAuth('/candidates/saved-jobs', {
    method: 'POST',
    body: JSON.stringify({ job_id: jobId })
  }),
  getProfile: () => fetchWithAuth('/candidates/profile'),
  updateProfile: (data) => fetchWithAuth('/candidates/profile', { method: 'PUT', body: JSON.stringify(data) })
};

export const applicationsApi = {
  getAll: () => fetchWithAuth('/applications'),
  getMy: () => fetchWithAuth('/applications/my'),
  getEmployerApps: () => fetchWithAuth('/applications/employer'),
  create: (data) => fetchWithAuth('/applications', { method: 'POST', body: data }),
  updateStatus: (id, status) => fetchWithAuth(`/applications/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })
};

export const employersApi = {
  getDashboard: () => fetchWithAuth('/employers/dashboard'),
  getCompany: () => fetchWithAuth('/employers/company'),
  updateCompany: (data) => fetchWithAuth('/employers/company', { method: 'PUT', body: JSON.stringify(data) })
};

export const adminApi = {
  // Thống kê
  getStats: () => fetchWithAuth('/admin/stats'),
  getReports: () => fetchWithAuth('/admin/reports'),

  // Người dùng
  getUsers: (params) => {
    const q = new URLSearchParams(Object.fromEntries(Object.entries(params || {}).filter(([,v]) => v != null && v !== ''))).toString();
    return fetchWithAuth(`/admin/users${q ? `?${q}` : ''}`);
  },
  createUser: (data) => fetchWithAuth('/admin/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id, data) => fetchWithAuth(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteUser: (id) => fetchWithAuth(`/admin/users/${id}`, { method: 'DELETE' }),

  // Công ty / Nhà tuyển dụng
  getCompanies: (params) => {
    const q = new URLSearchParams(Object.fromEntries(Object.entries(params || {}).filter(([,v]) => v != null && v !== ''))).toString();
    return fetchWithAuth(`/admin/companies${q ? `?${q}` : ''}`);
  },
  updateCompany: (id, data) => fetchWithAuth(`/admin/companies/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCompany: (id) => fetchWithAuth(`/admin/companies/${id}`, { method: 'DELETE' }),

  // Đơn ứng tuyển
  getApplications: (params) => {
    const q = new URLSearchParams(Object.fromEntries(Object.entries(params || {}).filter(([,v]) => v != null && v !== ''))).toString();
    return fetchWithAuth(`/admin/applications${q ? `?${q}` : ''}`);
  },
  updateApplicationStatus: (id, status) => fetchWithAuth(`/admin/applications/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }),
  deleteApplication: (id) => fetchWithAuth(`/admin/applications/${id}`, { method: 'DELETE' }),

  // Tin tuyển dụng
  getJobs: (params) => {
    const q = new URLSearchParams(Object.fromEntries(Object.entries(params || {}).filter(([,v]) => v != null && v !== ''))).toString();
    return fetchWithAuth(`/admin/jobs${q ? `?${q}` : ''}`);
  },
  updateJob: (id, data) => fetchWithAuth(`/admin/jobs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteJob: (id) => fetchWithAuth(`/admin/jobs/${id}`, { method: 'DELETE' }),
};


export const notificationsApi = {
  getAll: () => fetchWithAuth('/notifications'),
  markAsRead: (id) => fetchWithAuth(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllAsRead: () => fetchWithAuth('/notifications/read-all', { method: 'PUT' })
};

export const resumesApi = {
  getAll: () => fetchWithAuth('/resumes'),
  create: (title) => fetchWithAuth('/resumes', { method: 'POST', body: JSON.stringify({ title }) }),
  upload: (data) => fetchWithAuth('/resumes', { method: 'POST', body: data }),
  delete: (id) => fetchWithAuth(`/resumes/${id}`, { method: 'DELETE' }),
  setPrimary: (id) => fetchWithAuth(`/resumes/${id}/primary`, { method: 'PUT' }),

  // Experiences
  getExperiences: (resumeId) => fetchWithAuth(`/resumes/${resumeId}/experiences`),
  addExperience: (resumeId, data) => fetchWithAuth(`/resumes/${resumeId}/experiences`, { method: 'POST', body: JSON.stringify(data) }),
  updateExperience: (resumeId, expId, data) => fetchWithAuth(`/resumes/${resumeId}/experiences/${expId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteExperience: (resumeId, expId) => fetchWithAuth(`/resumes/${resumeId}/experiences/${expId}`, { method: 'DELETE' }),

  // Educations
  getEducations: (resumeId) => fetchWithAuth(`/resumes/${resumeId}/educations`),
  addEducation: (resumeId, data) => fetchWithAuth(`/resumes/${resumeId}/educations`, { method: 'POST', body: JSON.stringify(data) }),
  updateEducation: (resumeId, eduId, data) => fetchWithAuth(`/resumes/${resumeId}/educations/${eduId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEducation: (resumeId, eduId) => fetchWithAuth(`/resumes/${resumeId}/educations/${eduId}`, { method: 'DELETE' }),

  // Skills
  addSkill: (name, level) => fetchWithAuth('/resumes/skills', { method: 'POST', body: JSON.stringify({ name, level }) }),
  deleteSkill: (skillId) => fetchWithAuth(`/resumes/skills/${skillId}`, { method: 'DELETE' })
};