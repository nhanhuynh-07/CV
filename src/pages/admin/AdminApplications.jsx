import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search, ClipboardList, Mail, Phone, MapPin, FileText,
  ExternalLink, Trash2, Eye, X, Building2, Calendar
} from 'lucide-react';
import { adminApi } from '../../utils/api';
import { useApp } from '../../context/AppContext';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Chờ duyệt', color: '#d97706', bg: '#fef3c7' },
  { value: 'reviewing', label: 'Đang xem xét', color: '#2563eb', bg: '#eff6ff' },
  { value: 'interview', label: 'Mời phỏng vấn', color: '#7c3aed', bg: '#f5f3ff' },
  { value: 'offer', label: 'Đề nghị (Offer)', color: '#059669', bg: '#d1fae5' },
  { value: 'rejected', label: 'Từ chối', color: '#dc2626', bg: '#fee2e2' },
  { value: 'withdrawn', label: 'Đã rút đơn', color: '#64748b', bg: '#f1f5f9' },
];

const STATUS_MAP = Object.fromEntries(STATUS_OPTIONS.map(s => [s.value, s]));

export default function AdminApplications() {
  const { addToast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const employerIdParam = searchParams.get('employer_id') || '';

  const [applications, setApplications] = useState([]);
  const [statusCounts, setStatusCounts] = useState({});
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedApp, setSelectedApp] = useState(null);
  const [onlineResume, setOnlineResume] = useState(null);
  const [loadingResume, setLoadingResume] = useState(false);

  const loadApplications = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const data = await adminApi.getApplications({
        search,
        status: statusFilter === 'all' ? '' : statusFilter,
        employer_id: employerIdParam,
        page,
        limit: 15,
      });
      setApplications(data.applications || []);
      setStatusCounts(data.status_counts || {});
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      addToast(err.message || 'Lỗi tải danh sách đơn ứng tuyển', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, employerIdParam, addToast]);

  useEffect(() => {
    loadApplications(1);
  }, [loadApplications]);

  const handleOpenDetail = async (app) => {
    setSelectedApp(app);
    setOnlineResume(null);
    if (app.primary_resume_id) {
      setLoadingResume(true);
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_BASE}/api/resumes/${app.primary_resume_id}/detail`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setOnlineResume(data);
        }
      } catch {
        // Bỏ qua nếu không tải được CV online
      } finally {
        setLoadingResume(false);
      }
    }
  };

  const handleStatusChange = async (appId, newStatus) => {
    try {
      await adminApi.updateApplicationStatus(appId, newStatus);
      setApplications(prev => prev.map(a => a.id === appId ? { ...a, status: newStatus } : a));
      if (selectedApp?.id === appId) {
        setSelectedApp(prev => ({ ...prev, status: newStatus }));
      }
      addToast('Đã cập nhật trạng thái đơn ứng tuyển!', 'success');
      loadApplications(pagination.page);
    } catch (err) {
      addToast(err.message || 'Lỗi cập nhật trạng thái', 'error');
    }
  };

  const handleDelete = async (app) => {
    if (!confirm(`Xóa đơn ứng tuyển của "${app.candidate_name}" vào vị trí "${app.job_title}"?`)) return;
    try {
      await adminApi.deleteApplication(app.id);
      if (selectedApp?.id === app.id) setSelectedApp(null);
      addToast('Đã xóa đơn ứng tuyển!', 'success');
      loadApplications(pagination.page);
    } catch (err) {
      addToast(err.message || 'Lỗi xóa đơn ứng tuyển', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '20px', color: '#0f172a' }}>Quản lý Tất cả Đơn ứng tuyển</h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>
            Tổng cộng {statusCounts.all ?? pagination.total} đơn ứng tuyển trên toàn hệ thống
          </p>
        </div>
        {employerIdParam && (
          <button
            className="btn btn-outline btn-sm"
            onClick={() => {
              searchParams.delete('employer_id');
              setSearchParams(searchParams);
            }}
          >
            ✕ Bỏ lọc theo nhà tuyển dụng (#{employerIdParam})
          </button>
        )}
      </div>

      {/* Status Filter Pills */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          className={`btn btn-sm ${statusFilter === 'all' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setStatusFilter('all')}
        >
          Tất cả ({statusCounts.all || 0})
        </button>
        {STATUS_OPTIONS.map(s => (
          <button
            key={s.value}
            className={`btn btn-sm ${statusFilter === s.value ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setStatusFilter(s.value)}
          >
            {s.label} ({statusCounts[s.value] || 0})
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="card" style={{ padding: '16px', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
          <Search size={16} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            className="input"
            style={{ paddingLeft: 34, width: '100%' }}
            placeholder="Tìm theo tên ứng viên, email, vị trí tuyển dụng, công ty..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                {['Ứng viên', 'Vị trí & Công ty', 'CV đính kèm', 'Trạng thái', 'Ngày nộp', 'Thao tác'].map(h => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#64748b', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i}>
                    {Array(6).fill(0).map((_, j) => (
                      <td key={j} style={{ padding: '14px 16px' }}>
                        <div style={{ height: 16, background: '#f1f5f9', borderRadius: 4, animation: 'pulse 1.5s infinite' }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : applications.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '48px', textAlign: 'center', color: '#94a3b8' }}>
                    <ClipboardList size={42} style={{ marginBottom: 8, opacity: 0.3 }} />
                    <div>Không tìm thấy đơn ứng tuyển nào</div>
                  </td>
                </tr>
              ) : (
                applications.map(app => {
                  const st = STATUS_MAP[app.status] || { label: app.status, color: '#64748b', bg: '#f1f5f9' };
                  const email = app.candidate_email || app.account_email;
                  const phone = app.candidate_phone || app.profile_phone;
                  return (
                    <tr
                      key={app.id}
                      style={{ borderBottom: '1px solid #f1f5f9' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                      onMouseLeave={e => e.currentTarget.style.background = ''}
                    >
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '14px', color: '#0f172a' }}>{app.candidate_name}</div>
                        <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', flexDirection: 'column', gap: 2, marginTop: 2 }}>
                          {email && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Mail size={11} /> {email}</span>}
                          {phone && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Phone size={11} /> {phone}</span>}
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px', color: '#0f172a' }}>{app.job_title}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                          <div style={{
                            width: 20, height: 20, borderRadius: 4, overflow: 'hidden', flexShrink: 0,
                            background: app.logo_url ? 'transparent' : '#eff6ff',
                            color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 10, fontWeight: 700
                          }}>
                            {app.logo_url
                              ? <img src={`${API_BASE}${app.logo_url}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              : (app.company_name || 'C')[0]
                            }
                          </div>
                          <span style={{ fontSize: '12px', color: '#475569' }}>{app.company_name}</span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        {app.cv_url ? (
                          <a
                            href={`${API_BASE}${app.cv_url}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '12px', color: '#2563eb', fontWeight: 500, textDecoration: 'none' }}
                          >
                            <FileText size={13} /> Xem file CV <ExternalLink size={11} />
                          </a>
                        ) : app.primary_resume_id ? (
                          <button
                            className="btn btn-outline btn-sm"
                            style={{ fontSize: '11px', padding: '3px 8px' }}
                            onClick={() => handleOpenDetail(app)}
                          >
                            CV trực tuyến
                          </button>
                        ) : (
                          <span style={{ fontSize: '12px', color: '#94a3b8' }}>Không có file</span>
                        )}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <select
                          value={app.status}
                          onChange={e => handleStatusChange(app.id, e.target.value)}
                          style={{
                            padding: '4px 8px',
                            borderRadius: 99,
                            border: '1px solid #e2e8f0',
                            fontSize: '12px',
                            fontWeight: 600,
                            background: st.bg,
                            color: st.color,
                            cursor: 'pointer'
                          }}
                        >
                          {STATUS_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value} style={{ background: '#fff', color: '#0f172a' }}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                        {new Date(app.applied_at).toLocaleDateString('vi-VN')}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="btn btn-outline btn-sm"
                            title="Xem chi tiết"
                            style={{ padding: '5px 8px' }}
                            onClick={() => handleOpenDetail(app)}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            className="btn btn-outline btn-sm"
                            title="Xóa đơn"
                            style={{ padding: '5px 8px', color: '#ef4444' }}
                            onClick={() => handleDelete(app)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div style={{ padding: '12px 16px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: '#64748b' }}>
              Hiển thị {applications.length} / {pagination.total} đơn ứng tuyển
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(pg => (
                <button
                  key={pg}
                  className={`btn btn-sm ${pg === pagination.page ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => loadApplications(pg)}
                  style={{ minWidth: 32, padding: '4px 10px' }}
                >
                  {pg}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal Chi tiết Đơn ứng tuyển */}
      {selectedApp && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 680, padding: '24px', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>Chi tiết Đơn ứng tuyển #{selectedApp.id}</h3>
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>
                  {selectedApp.job_title} · {selectedApp.company_name}
                </p>
              </div>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }} onClick={() => setSelectedApp(null)}>
                <X size={20} />
              </button>
            </div>

            {/* Thông tin ứng viên & công việc */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, background: '#f8fafc', padding: 14, borderRadius: 10 }}>
              <div>
                <div style={{ fontSize: '12px', color: '#64748b', marginBottom: 4 }}>Ứng viên</div>
                <div style={{ fontWeight: 600, color: '#0f172a', marginBottom: 4 }}>{selectedApp.candidate_name}</div>
                {selectedApp.headline && <div style={{ fontSize: '12px', color: '#475569', marginBottom: 4 }}>{selectedApp.headline}</div>}
                <div style={{ fontSize: '12px', color: '#475569', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Mail size={12} /> {selectedApp.candidate_email || selectedApp.account_email}
                </div>
                {(selectedApp.candidate_phone || selectedApp.profile_phone) && (
                  <div style={{ fontSize: '12px', color: '#475569', display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                    <Phone size={12} /> {selectedApp.candidate_phone || selectedApp.profile_phone}
                  </div>
                )}
                {selectedApp.candidate_location && (
                  <div style={{ fontSize: '12px', color: '#475569', display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                    <MapPin size={12} /> {selectedApp.candidate_location}
                  </div>
                )}
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#64748b', marginBottom: 4 }}>Nhà tuyển dụng & Trạng thái</div>
                <div style={{ fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                  <Building2 size={13} /> {selectedApp.company_name}
                </div>
                <div style={{ fontSize: '12px', color: '#475569', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 8 }}>
                  <Calendar size={12} /> Nộp ngày {new Date(selectedApp.applied_at).toLocaleString('vi-VN')}
                </div>
                <select
                  className="input"
                  style={{ width: '100%', padding: '6px 10px', fontSize: '13px' }}
                  value={selectedApp.status}
                  onChange={e => handleStatusChange(selectedApp.id, e.target.value)}
                >
                  {STATUS_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Thư giới thiệu */}
            {selectedApp.cover_letter && (
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', marginBottom: 6 }}>Thư giới thiệu</div>
                <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, fontSize: '13px', color: '#334155', whiteSpace: 'pre-line', border: '1px solid #e2e8f0' }}>
                  {selectedApp.cover_letter}
                </div>
              </div>
            )}

            {/* File CV đã tải lên */}
            {selectedApp.cv_url && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>File CV đã tải lên</span>
                  <a
                    href={`${API_BASE}${selectedApp.cv_url}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, textDecoration: 'none' }}
                  >
                    <ExternalLink size={13} /> Mở CV trong tab mới
                  </a>
                </div>
                {selectedApp.cv_url.toLowerCase().endsWith('.pdf') && (
                  <iframe
                    src={`${API_BASE}${selectedApp.cv_url}`}
                    title="CV Preview"
                    style={{ width: '100%', height: 340, border: '1px solid #e2e8f0', borderRadius: 8 }}
                  />
                )}
              </div>
            )}

            {/* CV trực tuyến */}
            {loadingResume && <div style={{ fontSize: '13px', color: '#64748b' }}>Đang tải CV trực tuyến...</div>}
            {onlineResume && !loadingResume && (
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', marginBottom: 6 }}>
                  CV trực tuyến: {onlineResume.resume?.title}
                </div>
                <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '13px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {onlineResume.experiences?.length > 0 && (
                    <div>
                      <strong>Kinh nghiệm ({onlineResume.experiences.length}):</strong>
                      <ul style={{ margin: '4px 0 0 18px', padding: 0 }}>
                        {onlineResume.experiences.map(exp => (
                          <li key={exp.id}>{exp.position} tại {exp.company_name}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {onlineResume.educations?.length > 0 && (
                    <div>
                      <strong>Học vấn ({onlineResume.educations.length}):</strong>
                      <ul style={{ margin: '4px 0 0 18px', padding: 0 }}>
                        {onlineResume.educations.map(edu => (
                          <li key={edu.id}>{edu.school_name} - {edu.degree} {edu.field_of_study}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
              <button className="btn btn-danger btn-sm" onClick={() => handleDelete(selectedApp)}>
                <Trash2 size={14} /> Xóa đơn
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => setSelectedApp(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
