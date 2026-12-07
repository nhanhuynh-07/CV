import { useState, useEffect, useRef } from 'react';
import { MapPin, DollarSign, Bookmark, Search, Upload, FileText, X, Briefcase, Clock, Building2, ChevronRight } from 'lucide-react';
import { formatSalary, employmentTypeLabel, getCompanyColor, timeAgo } from '../../utils/helpers';
import { useApp } from '../../context/AppContext';
import { jobsApi, applicationsApi, candidatesApi } from '../../utils/api';
import { useFetch, LoadingSpinner, ErrorState, EmptyState } from '../../utils/useFetch';

const INDUSTRIES = [
  "Công nghệ thông tin / Phần mềm",
  "Kế toán / Kiểm toán",
  "Marketing / Truyền thông",
  "Nhân sự / Hành chính",
  "Kinh doanh / Bán hàng",
  "Tài chính / Ngân hàng",
  "Giáo dục / Đào tạo",
  "Y tế / Chăm sóc sức khỏe",
  "Thiết kế / Kiến trúc",
  "Kỹ thuật / Cơ khí",
  "Dịch vụ / Du lịch / Nhà hàng",
  "Khác"
];

function ApplyModal({ job, onClose, onSuccess }) {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [cvFile, setCvFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);
  const { addToast } = useApp();

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        addToast('Dung lượng file không được vượt quá 5MB', 'error');
        return;
      }
      setCvFile(file);
    }
  };

  const handleRemoveFile = () => {
    setCvFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async () => {
    if (!email || !phone) {
      addToast('Vui lòng nhập đầy đủ Email và Số điện thoại', 'error');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('job_id', job.id);
      formData.append('candidate_email', email);
      formData.append('candidate_phone', phone);
      formData.append('cover_letter', coverLetter);
      if (cvFile) {
        formData.append('cv', cvFile);
      }

      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/applications', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || 'Lỗi khi nộp đơn ứng tuyển');

      addToast(`Đã nộp đơn ứng tuyển vào ${job.title}!`, 'success');
      onSuccess();
      onClose();
    } catch (err) {
      addToast('Lỗi: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(15,23,42,0.6)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200,
        animation: 'fadeIn 0.15s ease',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: 540, maxWidth: '92vw',
          background: '#ffffff',
          borderRadius: '20px',
          padding: '32px',
          boxShadow: '0 24px 60px rgba(0,0,0,0.18), 0 0 0 1px rgba(0,0,0,0.05)',
          animation: 'slideUp 0.22s cubic-bezier(0.4,0,0.2,1)',
          maxHeight: '90vh',
          overflowY: 'auto'
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '28px' }}>
          <div
            style={{
              width: 52, height: 52, borderRadius: '14px',
              background: job.logo_url ? 'transparent' : `linear-gradient(135deg, ${getCompanyColor(job.company_name || 'NTD')}, #6366f1)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontWeight: 800, fontSize: '18px', flexShrink: 0,
              boxShadow: '0 4px 12px rgba(99,102,241,0.3)',
              overflow: 'hidden',
            }}
          >
            {job.logo_url
              ? <img src={`http://localhost:5000${job.logo_url}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : (job.company_name || 'N').charAt(0)
            }
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ marginBottom: '4px', fontSize: '18px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em' }}>
              Ứng tuyển vị trí
            </h3>
            <p style={{ fontSize: '15px', color: '#6366f1', fontWeight: 600, margin: 0 }}>{job.title}</p>
            <p style={{ fontSize: '13px', color: '#64748b', margin: '2px 0 0' }}>
              {job.company_name || 'Nhà tuyển dụng'} · {job.location}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 32, height: 32, border: '1.5px solid #e2e8f0', background: 'none',
              borderRadius: '8px', cursor: 'pointer', color: '#94a3b8',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => { e.target.style.background = '#f1f5f9'; e.target.style.color = '#475569'; }}
            onMouseLeave={e => { e.target.style.background = 'none'; e.target.style.color = '#94a3b8'; }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '8px', color: '#334155' }}>
              ✉️ Email liên hệ <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              type="email"
              required
              placeholder="VD: email@gmail.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={{
                width: '100%', padding: '12px 14px',
                borderRadius: '10px', border: '1.5px solid #e2e8f0',
                fontFamily: 'inherit', fontSize: '14px', color: '#334155',
                outline: 'none', transition: 'border-color 0.15s ease',
                boxSizing: 'border-box'
              }}
              onFocus={e => e.target.style.borderColor = '#6366f1'}
              onBlur={e => e.target.style.borderColor = '#e2e8f0'}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '8px', color: '#334155' }}>
              📞 Số điện thoại <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              type="tel"
              required
              placeholder="VD: 0901234567"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              style={{
                width: '100%', padding: '12px 14px',
                borderRadius: '10px', border: '1.5px solid #e2e8f0',
                fontFamily: 'inherit', fontSize: '14px', color: '#334155',
                outline: 'none', transition: 'border-color 0.15s ease',
                boxSizing: 'border-box'
              }}
              onFocus={e => e.target.style.borderColor = '#6366f1'}
              onBlur={e => e.target.style.borderColor = '#e2e8f0'}
            />
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '8px', color: '#334155' }}>
            📎 Đính kèm CV <span style={{ color: '#94a3b8', fontWeight: 400 }}>(PDF, DOC, DOCX)</span>
          </label>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".pdf,.doc,.docx"
            style={{ display: 'none' }}
          />

          {!cvFile ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '2px dashed #c7d2fe',
                borderRadius: '12px',
                padding: '24px 16px',
                textAlign: 'center',
                cursor: 'pointer',
                background: 'linear-gradient(135deg, #fafbff 0%, #f0f4ff 100%)',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#6366f1'; e.currentTarget.style.background = '#eef2ff'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#c7d2fe'; e.currentTarget.style.background = 'linear-gradient(135deg, #fafbff 0%, #f0f4ff 100%)'; }}
            >
              <div style={{
                width: 40, height: 40, margin: '0 auto 10px',
                background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
                borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Upload size={20} color="white" />
              </div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#334155' }}>
                Nhấn để chọn file CV tải lên
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>
                Hỗ trợ PDF, DOC, DOCX · Tối đa 5MB
              </div>
            </div>
          ) : (
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '12px 16px', border: '1.5px solid #c7d2fe',
              background: 'linear-gradient(135deg, #f0f4ff 0%, #eef2ff 100%)',
              borderRadius: '12px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: '8px',
                  background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <FileText size={16} color="white" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#3730a3', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {cvFile.name}
                  </div>
                  <div style={{ fontSize: '11px', color: '#818cf8' }}>
                    {(cvFile.size / 1024 / 1024).toFixed(2)} MB
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRemoveFile}
                style={{
                  background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
                  cursor: 'pointer', color: '#ef4444', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', borderRadius: '8px', width: 30, height: 30, flexShrink: 0,
                }}
                title="Bỏ chọn file"
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>

        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '8px', color: '#334155' }}>
            ✍️ Thư xin việc <span style={{ color: '#94a3b8', fontWeight: 400 }}>(không bắt buộc)</span>
          </label>
          <textarea
            placeholder="Giới thiệu bản thân và lý do bạn muốn ứng tuyển vào vị trí này..."
            value={coverLetter}
            onChange={e => setCoverLetter(e.target.value)}
            rows={4}
            style={{
              width: '100%', padding: '12px 14px',
              borderRadius: '10px', border: '1.5px solid #e2e8f0',
              fontFamily: 'inherit', fontSize: '14px', lineHeight: 1.6,
              color: '#334155', resize: 'vertical', outline: 'none',
              transition: 'border-color 0.15s ease', boxSizing: 'border-box'
            }}
            onFocus={e => e.target.style.borderColor = '#6366f1'}
            onBlur={e => e.target.style.borderColor = '#e2e8f0'}
          />
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            className="btn btn-outline"
            onClick={onClose}
            disabled={loading}
            style={{ padding: '10px 20px' }}
          >
            Hủy
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={loading}
            style={{ padding: '10px 24px', minWidth: 120 }}
          >
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
                Đang gửi...
              </span>
            ) : '🚀 Nộp đơn ngay'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function JobList() {
  const { addToast } = useApp();
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [industryFilter, setIndustryFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);
  const [applyingJob, setApplyingJob] = useState(null);
  const [savedIds, setSavedIds] = useState([]);
  const [searchInput, setSearchInput] = useState('');

  const { data: result, loading, error, refetch } = useFetch(
    () => jobsApi.getAll({ search, location: locationFilter, job_type: typeFilter, industry: industryFilter }),
    [search, locationFilter, typeFilter, industryFilter]
  );

  const { data: savedJobs } = useFetch(() => candidatesApi.getSavedJobs());

  useEffect(() => {
    if (savedJobs && Array.isArray(savedJobs)) {
      setSavedIds(savedJobs.map(j => j.id));
    }
  }, [savedJobs]);

  const jobs = Array.isArray(result) ? result : (result?.jobs || result?.data || []);

  useEffect(() => {
    if (jobs.length > 0 && !selectedJob) {
      setSelectedJob(jobs[0]);
    }
  }, [jobs, selectedJob]);

  const locations = [...new Set(jobs.map(j => j.location).filter(Boolean))];

  const handleSearch = () => setSearch(searchInput);

  const handleSave = async (jobId) => {
    const isSaved = savedIds.includes(jobId);
    setSavedIds(prev => isSaved ? prev.filter(id => id !== jobId) : [...prev, jobId]);
    try {
      await candidatesApi.toggleSaveJob(jobId);
      addToast(isSaved ? 'Đã bỏ lưu việc làm' : 'Đã lưu việc làm!', 'info');
    } catch (err) {
      setSavedIds(prev => isSaved ? [...prev, jobId] : prev.filter(id => id !== jobId));
      addToast('Lỗi: ' + err.message, 'error');
    }
  };

  if (loading && !result) return <LoadingSpinner text="Đang tải việc làm..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div style={{ display: 'flex', gap: '20px', height: 'calc(100vh - var(--header-height) - 48px)', minHeight: 0 }}>
      <div style={{
        width: 360, flexShrink: 0,
        display: 'flex', flexDirection: 'column', gap: '10px',
        overflowY: 'auto', paddingRight: '2px',
      }}>
        <div style={{
          background: 'var(--color-white)',
          border: '1px solid var(--color-gray-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '14px',
          boxShadow: '0 1px 4px rgba(15,23,42,0.05)',
        }}>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="Tìm kiếm vị trí, công ty..."
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                style={{
                  paddingLeft: '36px', width: '100%',
                  border: '1.5px solid var(--color-gray-200)', borderRadius: 'var(--radius-lg)',
                  padding: '9px 12px 9px 36px',
                  fontSize: '13px', outline: 'none',
                  transition: 'border-color 0.15s ease',
                  fontFamily: 'var(--font-body)',
                  background: 'var(--color-gray-50)',
                }}
                onFocus={e => { e.target.style.borderColor = 'var(--color-primary)'; e.target.style.background = 'white'; }}
                onBlur={e => { e.target.style.borderColor = 'var(--color-gray-200)'; e.target.style.background = 'var(--color-gray-50)'; }}
              />
            </div>
            <button
              className="btn btn-primary btn-sm"
              onClick={handleSearch}
              style={{ borderRadius: 'var(--radius-lg)', padding: '0 16px', fontWeight: 600 }}
            >
              Tìm
            </button>
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            <select
              className="filter-select"
              style={{ flex: 1, fontSize: '12px', borderRadius: '8px', padding: '7px 8px' }}
              value={locationFilter}
              onChange={e => setLocationFilter(e.target.value)}
            >
              <option value="">📍 Địa điểm</option>
              <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
              <option value="Hà Nội">Hà Nội</option>
              <option value="Đà Nẵng">Đà Nẵng</option>
              <option value="Cần Thơ">Cần Thơ</option>
              <option value="Trà Vinh">Trà Vinh</option>
              <option value="Bình Dương">Bình Dương</option>
              <option value="Đồng Nai">Đồng Nai</option>
              <option value="Bà Rịa - Vũng Tàu">Bà Rịa - Vũng Tàu</option>
              <option value="Long An">Long An</option>
              <option value="Tiền Giang">Tiền Giang</option>
              <option value="Lâm Đồng">Lâm Đồng</option>
              <option value="Khánh Hòa">Khánh Hòa</option>
              <option value="Hải Phòng">Hải Phòng</option>
              {locations.filter(l => ![
                'TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Cần Thơ', 'Trà Vinh',
                'Bình Dương', 'Đồng Nai', 'Bà Rịa - Vũng Tàu', 'Long An',
                'Tiền Giang', 'Lâm Đồng', 'Khánh Hòa', 'Hải Phòng'
              ].includes(l)).map(l => <option key={l} value={l}>{l}</option>)}
            </select>

            <select
              className="filter-select"
              style={{ flex: 1, fontSize: '12px', borderRadius: '8px', padding: '7px 8px' }}
              value={industryFilter}
              onChange={e => setIndustryFilter(e.target.value)}
            >
              <option value="">🏢 Ngành nghề</option>
              {INDUSTRIES.map((ind, idx) => (
                <option key={idx} value={ind}>{ind}</option>
              ))}
            </select>

            <select
              className="filter-select"
              style={{ flex: 1, fontSize: '12px', borderRadius: '8px', padding: '7px 8px' }}
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
            >
              <option value="">⏱ Loại hình</option>
              <option value="full_time">Toàn thời gian</option>
              <option value="part_time">Bán thời gian</option>
              <option value="contract">Hợp đồng</option>
              <option value="internship">Thực tập</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px' }}>
          <span style={{ fontSize: '13px', color: '#64748b' }}>
            <strong style={{ color: '#0f172a', fontWeight: 700 }}>{result?.pagination?.total || jobs.length}</strong> việc làm phù hợp
          </span>
          {(search || locationFilter || industryFilter || typeFilter) && (
            <button
              onClick={() => { setSearch(''); setSearchInput(''); setLocationFilter(''); setIndustryFilter(''); setTypeFilter(''); }}
              style={{ fontSize: '12px', color: '#6366f1', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
            >
              Xóa bộ lọc ×
            </button>
          )}
        </div>

        {jobs.length === 0 ? (
          <EmptyState icon="🔍" title="Không tìm thấy việc làm" subtitle="Thử thay đổi từ khóa tìm kiếm" />
        ) : jobs.map(job => {
          const empType = job.employment_type || job.job_type;
          const compName = job.company_name || 'Nhà tuyển dụng';
          const isActive = selectedJob?.id === job.id;
          return (
            <div
              key={job.id}
              className={`job-card ${isActive ? 'active' : ''}`}
              onClick={() => setSelectedJob(job)}
            >
              <div className="job-card-header">
                <div
                  className="company-logo"
                  style={{ background: job.logo_url ? 'transparent' : `linear-gradient(135deg, ${getCompanyColor(compName)}, #6366f1)`, overflow: 'hidden' }}
                >
                  {job.logo_url
                    ? <img src={`http://localhost:5000${job.logo_url}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : compName.charAt(0)
                  }
                </div>
                <div className="job-card-meta">
                  <div className="job-card-title">{job.title}</div>
                  <div className="job-card-company">{compName}</div>
                </div>
                <button
                  className={`job-save-btn ${savedIds.includes(job.id) ? 'saved' : ''}`}
                  onClick={e => { e.stopPropagation(); handleSave(job.id); }}
                >
                  <Bookmark size={13} fill={savedIds.includes(job.id) ? 'currentColor' : 'none'} />
                </button>
              </div>

              <div className="job-card-body">
                <div className="job-card-info">
                  <MapPin size={11} style={{ color: '#6366f1' }} />
                  <span>{job.location}</span>
                </div>
                <div className="job-card-info">
                  <DollarSign size={11} style={{ color: '#10b981' }} />
                  <span style={{ color: '#10b981', fontWeight: 600 }}>
                    {job.salary_min ? `${(job.salary_min / 1e6).toFixed(0)}–${(job.salary_max / 1e6).toFixed(0)} tr` : 'Thương lượng'}
                  </span>
                </div>
              </div>

              <div className="job-card-footer">
                <span className="badge badge-blue" style={{ fontSize: '11px' }}>
                  {employmentTypeLabel[empType] || empType || 'Toàn thời gian'}
                </span>
                <span style={{ fontSize: '11px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Clock size={10} />
                  {timeAgo(job.created_at || Date.now())}
                </span>
              </div>

              {isActive && (
                <div style={{
                  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                  color: '#6366f1', opacity: 0.5,
                }}>
                  <ChevronRight size={16} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {selectedJob && (
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--color-white)',
          border: '1px solid var(--color-gray-200)',
          borderRadius: 'var(--radius-2xl)',
          boxShadow: '0 1px 4px rgba(15,23,42,0.05), 0 8px 32px rgba(15,23,42,0.04)',
          overflow: 'hidden',
          animation: 'fadeIn 0.2s ease',
        }}>
          <div style={{
            padding: '24px 28px 20px',
            borderBottom: '1px solid var(--color-gray-100)',
            background: 'var(--color-white)',
            flexShrink: 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '18px' }}>
              <div
                style={{
                  width: 60, height: 60, borderRadius: '16px',
                  background: selectedJob.logo_url ? 'transparent' : `linear-gradient(135deg, ${getCompanyColor(selectedJob.company_name || 'NTD')}, var(--color-primary))`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '22px', fontWeight: 800, color: 'white', flexShrink: 0,
                  boxShadow: `0 6px 20px ${getCompanyColor(selectedJob.company_name || 'NTD')}55`,
                  overflow: 'hidden',
                }}
              >
                {selectedJob.logo_url
                  ? <img src={`http://localhost:5000${selectedJob.logo_url}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : (selectedJob.company_name || 'N').charAt(0)
                }
              </div>
              <div style={{ flex: 1 }}>
                <h2 style={{ marginBottom: '6px', fontSize: '20px', letterSpacing: '-0.03em', lineHeight: 1.2 }}>{selectedJob.title}</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ color: 'var(--color-primary)', fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Building2 size={13} />
                    {selectedJob.company_name || 'Nhà tuyển dụng'}
                  </span>
                  {selectedJob.is_verified && (
                    <span className="badge badge-green">✓ Đã xác minh</span>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                <button
                  className={`btn btn-outline ${savedIds.includes(selectedJob.id) ? 'btn-primary' : ''}`}
                  onClick={() => handleSave(selectedJob.id)}
                  style={{ borderRadius: 'var(--radius-lg)', padding: '8px 14px', fontSize: '13px' }}
                >
                  <Bookmark size={14} fill={savedIds.includes(selectedJob.id) ? 'white' : 'none'} />
                  {savedIds.includes(selectedJob.id) ? 'Đã lưu' : 'Lưu'}
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => setApplyingJob(selectedJob)}
                  style={{ borderRadius: 'var(--radius-lg)', padding: '8px 18px', fontSize: '13px' }}
                >
                  🚀 Ứng tuyển
                </button>
              </div>
            </div>

            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '10px',
            }}>
              {[
                { icon: MapPin, label: 'Địa điểm', value: selectedJob.location, color: 'var(--color-primary)', bg: '#eff0fe' },
                { icon: DollarSign, label: 'Mức lương', value: selectedJob.salary_min ? `${(selectedJob.salary_min / 1e6).toFixed(0)}–${(selectedJob.salary_max / 1e6).toFixed(0)} triệu` : 'Thương lượng', color: '#059669', bg: '#d1fae5' },
                { icon: Briefcase, label: 'Loại hình', value: employmentTypeLabel[selectedJob.employment_type || selectedJob.job_type] || selectedJob.employment_type || 'Toàn thời gian', color: '#d97706', bg: '#fef3c7' },
              ].map((info, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '12px 14px',
                  background: info.bg,
                  borderRadius: 'var(--radius-lg)',
                }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: '8px',
                    background: 'rgba(255,255,255,0.6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <info.icon size={14} style={{ color: info.color }} />
                  </div>
                  <div>
                    <div style={{ fontSize: '10px', color: info.color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.8 }}>{info.label}</div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-gray-800)', marginTop: 1 }}>{info.value}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
            {selectedJob.description && (
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{
                  marginBottom: '10px', fontSize: '14px', fontWeight: 700,
                  color: 'var(--color-gray-900)', display: 'flex', alignItems: 'center', gap: 8,
                }}>
                  <span style={{
                    width: 26, height: 26, borderRadius: '7px',
                    background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px',
                  }}>📋</span>
                  Mô tả công việc
                </h4>
                <div style={{
                  background: 'var(--color-gray-50)', borderRadius: 'var(--radius-lg)', padding: '14px 16px',
                  border: '1px solid var(--color-gray-150)',
                }}>
                  <p style={{ lineHeight: 1.8, whiteSpace: 'pre-line', fontSize: '13.5px', color: 'var(--color-gray-600)' }}>
                    {selectedJob.description}
                  </p>
                </div>
              </div>
            )}

            {selectedJob.requirements && (
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{
                  marginBottom: '10px', fontSize: '14px', fontWeight: 700,
                  color: 'var(--color-gray-900)', display: 'flex', alignItems: 'center', gap: 8,
                }}>
                  <span style={{
                    width: 26, height: 26, borderRadius: '7px',
                    background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px',
                  }}>✅</span>
                  Yêu cầu ứng viên
                </h4>
                <div style={{
                  background: '#fffbeb', borderRadius: 'var(--radius-lg)', padding: '14px 16px',
                  border: '1px solid #fde68a',
                }}>
                  <p style={{ lineHeight: 1.8, whiteSpace: 'pre-line', fontSize: '13.5px', color: '#78350f' }}>
                    {selectedJob.requirements}
                  </p>
                </div>
              </div>
            )}

            {selectedJob.benefits && (
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{
                  marginBottom: '10px', fontSize: '14px', fontWeight: 700,
                  color: 'var(--color-gray-900)', display: 'flex', alignItems: 'center', gap: 8,
                }}>
                  <span style={{
                    width: 26, height: 26, borderRadius: '7px',
                    background: 'linear-gradient(135deg, #10b981, #06b6d4)',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px',
                  }}>🎁</span>
                  Phúc lợi
                </h4>
                <div style={{
                  background: '#f0fdf4', borderRadius: 'var(--radius-lg)', padding: '14px 16px',
                  border: '1px solid #bbf7d0',
                }}>
                  <p style={{ lineHeight: 1.8, whiteSpace: 'pre-line', fontSize: '13.5px', color: '#14532d' }}>
                    {selectedJob.benefits}
                  </p>
                </div>
              </div>
            )}

            <div style={{
              padding: '18px 20px',
              background: 'linear-gradient(135deg, var(--color-primary) 0%, var(--color-accent) 100%)',
              borderRadius: 'var(--radius-xl)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              gap: 12,
            }}>
              <div>
                <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '12px', marginBottom: 2 }}>Bạn phù hợp với vị trí này?</div>
                <div style={{ color: '#ffffff', fontWeight: 700, fontSize: '15px' }}>Nộp đơn ứng tuyển ngay hôm nay!</div>
              </div>
              <button
                className="btn"
                onClick={() => setApplyingJob(selectedJob)}
                style={{
                  background: 'rgba(255,255,255,0.18)',
                  color: 'white',
                  border: '1.5px solid rgba(255,255,255,0.35)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '9px 20px',
                  fontWeight: 700,
                  fontSize: '13px',
                  backdropFilter: 'blur(4px)',
                  flexShrink: 0,
                }}
              >
                🚀 Ứng tuyển ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {applyingJob && (
        <ApplyModal
          job={applyingJob}
          onClose={() => setApplyingJob(null)}
          onSuccess={refetch}
        />
      )}

    </div>
  );
}