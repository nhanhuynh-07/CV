import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, Briefcase, MapPin, Eye, Trash2, CheckCircle, PauseCircle, XCircle, Users } from 'lucide-react';
import { adminApi } from '../../utils/api';
import { useApp } from '../../context/AppContext';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const JOB_STATUS = {
  active: { label: 'Đang tuyển', color: '#059669', bg: '#d1fae5' },
  paused: { label: 'Tạm dừng', color: '#d97706', bg: '#fef3c7' },
  closed: { label: 'Đã đóng', color: '#dc2626', bg: '#fee2e2' },
  draft: { label: 'Nháp / Chờ duyệt', color: '#64748b', bg: '#f1f5f9' },
};

export default function AdminJobs() {
  const { addToast } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const employerIdParam = searchParams.get('employer_id') || '';

  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadJobs = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const data = await adminApi.getJobs({
        search,
        status: statusFilter,
        employer_id: employerIdParam,
        page,
        limit: 15,
      });
      setJobs(data.jobs || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      addToast(err.message || 'Lỗi tải danh sách tin tuyển dụng', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, employerIdParam, addToast]);

  useEffect(() => {
    loadJobs(1);
  }, [loadJobs]);

  const handleStatusChange = async (job, newStatus) => {
    try {
      await adminApi.updateJob(job.id, { status: newStatus });
      setJobs(prev => prev.map(j => j.id === job.id ? { ...j, status: newStatus } : j));
      addToast(`Đã chuyển trạng thái tin "${job.title}"`, 'success');
    } catch (err) {
      addToast(err.message || 'Lỗi cập nhật tin', 'error');
    }
  };

  const handleDelete = async (job) => {
    if (!confirm(`Xóa tin tuyển dụng "${job.title}" của ${job.company_name}?`)) return;
    try {
      await adminApi.deleteJob(job.id);
      addToast('Đã xóa tin tuyển dụng!', 'success');
      loadJobs(pagination.page);
    } catch (err) {
      addToast(err.message || 'Lỗi xóa tin', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '20px', color: '#0f172a' }}>Kiểm duyệt Tin tuyển dụng</h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>
            Tổng cộng {pagination.total} tin tuyển dụng trên hệ thống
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
            ✕ Bỏ lọc nhà tuyển dụng (#{employerIdParam})
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <Search size={16} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            className="input"
            style={{ paddingLeft: 34, width: '100%' }}
            placeholder="Tìm theo tiêu đề tin, tên công ty..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="input" style={{ width: 170 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          <option value="active">Đang tuyển</option>
          <option value="draft">Chờ duyệt / Nháp</option>
          <option value="paused">Tạm dừng</option>
          <option value="closed">Đã đóng</option>
        </select>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                {['Tin tuyển dụng', 'Nhà tuyển dụng', 'Ứng tuyển / Lượt xem', 'Trạng thái', 'Ngày đăng', 'Thao tác'].map(h => (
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
              ) : jobs.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '48px', textAlign: 'center', color: '#94a3b8' }}>
                    <Briefcase size={42} style={{ marginBottom: 8, opacity: 0.3 }} />
                    <div>Không tìm thấy tin tuyển dụng nào</div>
                  </td>
                </tr>
              ) : (
                jobs.map(job => {
                  const st = JOB_STATUS[job.status] || { label: job.status, color: '#64748b', bg: '#f1f5f9' };
                  return (
                    <tr key={job.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '14px', color: '#0f172a' }}>{job.title}</div>
                        <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          <MapPin size={11} /> {job.location || 'Chưa cập nhật'} · {job.job_type}
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{
                            width: 26, height: 26, borderRadius: 6, overflow: 'hidden', flexShrink: 0,
                            background: job.logo_url ? 'transparent' : '#eff6ff',
                            color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 11, fontWeight: 700
                          }}>
                            {job.logo_url
                              ? <img src={`${API_BASE}${job.logo_url}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              : (job.company_name || 'C')[0]
                            }
                          </div>
                          <span style={{ fontSize: '13px', color: '#334155', fontWeight: 500 }}>{job.company_name}</span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: '13px', color: '#475569' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer', color: '#6366f1', fontWeight: 600 }} onClick={() => navigate('/admin/applications')}>
                            <Users size={13} /> {job.application_count || 0}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#64748b' }}>
                            <Eye size={13} /> {job.views_count || 0}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{ padding: '3px 10px', borderRadius: 99, fontSize: '12px', fontWeight: 600, background: st.bg, color: st.color }}>
                          {st.label}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                        {new Date(job.created_at).toLocaleDateString('vi-VN')}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {job.status !== 'active' && (
                            <button className="btn btn-outline btn-sm" title="Duyệt / Kích hoạt" style={{ padding: '5px 8px', color: '#059669' }} onClick={() => handleStatusChange(job, 'active')}>
                              <CheckCircle size={14} />
                            </button>
                          )}
                          {job.status === 'active' && (
                            <button className="btn btn-outline btn-sm" title="Tạm dừng" style={{ padding: '5px 8px', color: '#d97706' }} onClick={() => handleStatusChange(job, 'paused')}>
                              <PauseCircle size={14} />
                            </button>
                          )}
                          {job.status !== 'closed' && (
                            <button className="btn btn-outline btn-sm" title="Đóng tin" style={{ padding: '5px 8px', color: '#64748b' }} onClick={() => handleStatusChange(job, 'closed')}>
                              <XCircle size={14} />
                            </button>
                          )}
                          <button className="btn btn-outline btn-sm" title="Xóa tin" style={{ padding: '5px 8px', color: '#ef4444' }} onClick={() => handleDelete(job)}>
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

        {pagination.totalPages > 1 && (
          <div style={{ padding: '12px 16px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: '#64748b' }}>Hiển thị {jobs.length} / {pagination.total} tin</span>
            <div style={{ display: 'flex', gap: '6px' }}>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(pg => (
                <button
                  key={pg}
                  className={`btn btn-sm ${pg === pagination.page ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => loadJobs(pg)}
                  style={{ minWidth: 32, padding: '4px 10px' }}
                >
                  {pg}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
