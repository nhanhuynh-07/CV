import { useState, useEffect } from 'react';
import {
  Check, X, MessageSquare, Eye, Calendar, Download,
  Briefcase, GraduationCap, Tag, FileText, Mail, Phone
} from 'lucide-react';
import { applicationsApi } from '../../utils/api';
import { statusConfig, timeAgo, getAvatarColor, getInitials, formatDate } from '../../utils/helpers';
import { useApp } from '../../context/AppContext';
import { useFetch, LoadingSpinner, ErrorState, EmptyState } from '../../utils/useFetch';

const STATUS_ACTIONS = [
  { key: 'reviewing', label: 'Đang xem xét', icon: Eye, cls: 'btn-primary' },
  { key: 'interview', label: 'Mời phỏng vấn', icon: Calendar, cls: 'btn-success' },
  { key: 'offer', label: 'Gửi offer', icon: Check, cls: 'btn-outline' },
  { key: 'rejected', label: 'Từ chối', icon: X, cls: 'btn-danger' },
];

export default function EmployerApplications() {
  const { addToast, setApplications } = useApp();
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('all');
  const [localApps, setLocalApps] = useState(null);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [resumeDetail, setResumeDetail] = useState(null);
  const [loadingResume, setLoadingResume] = useState(false);

  const { data: applications, loading, error, refetch } = useFetch(() => applicationsApi.getEmployerApps());

  useEffect(() => {
    if (applications) {
      setLocalApps(applications);
      if (setApplications) {
        setApplications(applications);
      }
    }
  }, [applications, setApplications]);

  useEffect(() => {
    if (localApps?.length > 0 && !selected) {
      setSelected(localApps[0]);
    }
  }, [localApps, selected]);

  const apps = localApps || [];
  const filtered = filter === 'all' ? apps : apps.filter(a => a.status === filter);

  const updateStatus = async (appId, newStatus) => {
    const prev = apps.find(a => a.id === appId)?.status;
    const updated = apps.map(a => a.id === appId ? { ...a, status: newStatus } : a);

    setLocalApps(updated);
    if (setApplications) setApplications(updated);
    if (selected?.id === appId) setSelected(p => ({ ...p, status: newStatus }));

    try {
      await applicationsApi.updateStatus(appId, newStatus);
      addToast(`Đã cập nhật: "${statusConfig[newStatus]?.label || newStatus}"`, 'success');
    } catch (err) {
      const rolledBack = apps.map(a => a.id === appId ? { ...a, status: prev } : a);
      setLocalApps(rolledBack);
      if (setApplications) setApplications(rolledBack);
      addToast('Lỗi cập nhật: ' + err.message, 'error');
    }
  };

  const handleOpenResume = async (resumeId) => {
    if (!resumeId) {
      addToast('Ứng viên này chưa liên kết CV trực tuyến trên hệ thống!', 'error');
      return;
    }
    setLoadingResume(true);
    setShowResumeModal(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/resumes/${resumeId}/detail`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setResumeDetail(data);
      } else {
        throw new Error(data.error || 'Lỗi tải chi tiết CV');
      }
    } catch (err) {
      addToast('Lỗi: ' + err.message, 'error');
      setShowResumeModal(false);
    } finally {
      setLoadingResume(false);
    }
  };

  if (loading) return <LoadingSpinner text="Đang tải đơn ứng tuyển..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const filterOptions = ['all', 'pending', 'reviewing', 'interview', 'offer', 'rejected'];

  return (
    <div style={{ display: 'flex', gap: 'var(--spacing-6)' }}>
      <div style={{ width: 360, flexShrink: 0 }}>
        <div style={{ marginBottom: 'var(--spacing-4)' }}>
          <div style={{ display: 'flex', gap: 'var(--spacing-1)', flexWrap: 'wrap' }}>
            {filterOptions.map(f => (
              <button key={f} className={`tag ${filter === f ? 'active' : ''}`} style={{ fontSize: 11 }} onClick={() => setFilter(f)}>
                {f === 'all' ? `Tất cả (${apps.length})` : `${statusConfig[f]?.label || f} (${apps.filter(a => a.status === f).length})`}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon="📋" title="Không có đơn nào" subtitle="Chưa nhận được đơn ứng tuyển phù hợp." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
            {filtered.map(app => {
              const cfg = statusConfig[app.status] || statusConfig['pending'];
              return (
                <div
                  key={app.id}
                  className="card card-sm"
                  style={{ cursor: 'pointer', borderColor: selected?.id === app.id ? 'var(--color-primary)' : undefined, background: selected?.id === app.id ? 'var(--color-primary-light)' : undefined }}
                  onClick={() => setSelected(app)}
                >
                  <div style={{ display: 'flex', gap: 'var(--spacing-3)', alignItems: 'center' }}>
                    <div className="avatar avatar-md" style={{ background: getAvatarColor(app.full_name || 'UV') }}>
                      {getInitials(app.full_name || 'UV')}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-900)' }}>{app.full_name}</div>
                      <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{app.job_title}</div>
                      {(app.candidate_email || app.email) && (
                        <div style={{ fontSize: 11, color: 'var(--color-gray-500)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                          <Mail size={10} /> {app.candidate_email || app.email}
                        </div>
                      )}
                      {(app.candidate_phone || app.phone) && (
                        <div style={{ fontSize: 11, color: 'var(--color-gray-500)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                          <Phone size={10} /> {app.candidate_phone || app.phone}
                        </div>
                      )}
                      <span className={`badge badge-${cfg.color}`} style={{ fontSize: 10, marginTop: 4 }}>{cfg.label}</span>
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-400)', flexShrink: 0 }}>
                      {timeAgo(app.applied_at)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selected && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-5)' }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--spacing-4)' }}>
              <div style={{ display: 'flex', gap: 'var(--spacing-4)', alignItems: 'flex-start' }}>
                <div className="avatar avatar-lg" style={{ background: getAvatarColor(selected.full_name || 'UV') }}>
                  {getInitials(selected.full_name || 'UV')}
                </div>
                <div>
                  <h3 style={{ marginBottom: 4 }}>{selected.full_name}</h3>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)', marginBottom: 4 }}>
                    {selected.candidate_email || selected.email} {selected.candidate_phone || selected.phone ? `· ${selected.candidate_phone || selected.phone}` : ''}
                  </div>
                  {/* Khối thông tin liên hệ nổi bật */}
                  <div style={{
                    display: 'flex', gap: 'var(--spacing-3)', flexWrap: 'wrap',
                    marginBottom: 8, marginTop: 4
                  }}>
                    {(selected.candidate_email || selected.email) && (
                      <div style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        padding: '5px 12px', background: '#eff6ff', border: '1px solid #bfdbfe',
                        borderRadius: 8, fontSize: 13, color: '#1d4ed8', fontWeight: 500
                      }}>
                        <Mail size={14} style={{ color: '#3b82f6' }} />
                        <a href={`mailto:${selected.candidate_email || selected.email}`}
                          style={{ color: '#1d4ed8', textDecoration: 'none' }}
                        >
                          {selected.candidate_email || selected.email}
                        </a>
                      </div>
                    )}
                    {(selected.candidate_phone || selected.phone) && (
                      <div style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        padding: '5px 12px', background: '#f0fdf4', border: '1px solid #bbf7d0',
                        borderRadius: 8, fontSize: 13, color: '#15803d', fontWeight: 500
                      }}>
                        <Phone size={14} style={{ color: '#22c55e' }} />
                        <a href={`tel:${selected.candidate_phone || selected.phone}`}
                          style={{ color: '#15803d', textDecoration: 'none' }}
                        >
                          {selected.candidate_phone || selected.phone}
                        </a>
                      </div>
                    )}
                    {!(selected.candidate_email || selected.email) && !(selected.candidate_phone || selected.phone) && (
                      <div style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        padding: '5px 12px', background: '#fef2f2', border: '1px solid #fecaca',
                        borderRadius: 8, fontSize: 13, color: '#dc2626', fontWeight: 500
                      }}>
                        ⚠️ Ứng viên chưa cung cấp thông tin liên hệ
                      </div>
                    )}
                  </div>
                  {selected.headline && (
                    <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)', marginBottom: 4 }}>{selected.headline}</div>
                  )}
                  <div style={{ display: 'flex', gap: 'var(--spacing-3)', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)' }}>
                      Ứng tuyển: <strong>{selected.job_title}</strong>
                    </span>
                    <span className={`badge badge-${statusConfig[selected.status]?.color || 'gray'}`}>
                      {statusConfig[selected.status]?.label || selected.status}
                    </span>
                  </div>
                </div>
              </div>

              <button
                className="btn btn-primary btn-sm"
                onClick={() => handleOpenResume(selected.primary_resume_id)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}
              >
                <Eye size={15} /> Xem CV trực tuyến
              </button>
            </div>

            {(selected.industry || selected.skills_tags?.length > 0) && (
              <div style={{ marginTop: 'var(--spacing-4)', paddingTop: 'var(--spacing-3)', borderTop: '1px solid var(--color-gray-100)' }}>
                {selected.industry && (
                  <div style={{ fontSize: 'var(--font-size-xs)', marginBottom: '6px', color: 'var(--color-gray-700)' }}>
                    <b>Ngành nghề:</b> <span style={{ color: 'var(--color-primary)' }}>{selected.industry}</span>
                  </div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {selected.skills_tags?.map((t, idx) => (
                    <span key={idx} className="badge badge-blue" style={{ fontSize: 11 }}>#{t}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <h4 style={{ marginBottom: 'var(--spacing-4)' }}>Hành động</h4>
            <div style={{ display: 'flex', gap: 'var(--spacing-2)', flexWrap: 'wrap' }}>
              {STATUS_ACTIONS.map(({ key, label, icon: Icon, cls }) => (
                <button
                  key={key}
                  className={`btn ${cls} btn-sm`}
                  onClick={() => updateStatus(selected.id, key)}
                  disabled={selected.status === key}
                  style={selected.status === key ? { opacity: 0.5 } : {}}
                >
                  <Icon size={14} /> {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h4 style={{ marginBottom: 'var(--spacing-3)' }}>Thông tin đơn</h4>
              {[
                { label: 'Ngày nộp', value: timeAgo(selected.applied_at) },
                { label: 'Trạng thái', value: statusConfig[selected.status]?.label || selected.status },
                { label: 'Vị trí', value: selected.job_title },
                { label: 'Địa điểm', value: selected.candidate_location || '—' },
                { label: 'Email liên hệ', value: selected.candidate_email || selected.email || 'Chưa cập nhật' },
                { label: 'Số điện thoại', value: selected.candidate_phone || selected.phone || 'Chưa cập nhật' }
              ].map((item, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--spacing-2)' }}>
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)' }}>{item.label}</span>
                  <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 500, color: 'var(--color-gray-800)' }}>{item.value}</span>
                </div>
              ))}

              {selected.cv_url && (
                <div style={{ marginTop: 'var(--spacing-4)', paddingTop: 'var(--spacing-3)', borderTop: '1px solid var(--color-gray-100)' }}>
                  <a
                    href={`http://localhost:5000${selected.cv_url}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', width: '100%', justifyContent: 'center' }}
                  >
                    <Download size={14} /> Tải file CV gốc đính kèm
                  </a>
                </div>
              )}
            </div>

            <div className="card">
              <h4 style={{ marginBottom: 'var(--spacing-3)' }}>Thư xin việc</h4>
              {selected.cover_letter ? (
                <p style={{ fontSize: 'var(--font-size-sm)', lineHeight: 1.7, color: 'var(--color-gray-600)' }}>
                  {selected.cover_letter}
                </p>
              ) : (
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-400)', fontStyle: 'italic' }}>
                  Không có thư xin việc
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {showResumeModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
        }}>
          <div className="card" style={{
            width: '100%', maxWidth: '750px', maxHeight: '85vh',
            overflowY: 'auto', background: '#fff', padding: '24px', position: 'relative'
          }}>
            <button
              onClick={() => setShowResumeModal(false)}
              style={{ position: 'absolute', top: '16px', right: '16px', border: 'none', background: 'transparent', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            {loadingResume ? (
              <LoadingSpinner text="Đang mở hồ sơ CV..." />
            ) : resumeDetail ? (
              <div>
                <h2 style={{ margin: '0 0 4px 0', fontSize: '20px' }}>{resumeDetail.resume?.full_name}</h2>
                <p style={{ margin: '0 0 16px 0', color: 'var(--color-gray-500)', fontSize: '14px' }}>
                  Hồ sơ: <b>{resumeDetail.resume?.title}</b> | Email: {resumeDetail.resume?.email}
                </p>

                <div style={{ padding: '12px', background: 'var(--color-gray-50)', borderRadius: 'var(--radius-md)', marginBottom: '20px', border: '1px solid var(--color-gray-200)' }}>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-gray-800)', marginBottom: '6px' }}>
                    Lĩnh vực: <span style={{ color: 'var(--color-primary)' }}>{resumeDetail.resume?.industry || 'Chưa cập nhật'}</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {resumeDetail.resume?.skills_tags?.map((tag, idx) => (
                      <span key={idx} className="badge badge-blue" style={{ fontSize: '11px' }}>#{tag}</span>
                    ))}
                  </div>
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: '6px', margin: '0 0 12px 0' }}>
                    <Briefcase size={16} /> Kinh nghiệm làm việc
                  </h4>
                  {resumeDetail.experiences?.length === 0 ? (
                    <p style={{ color: 'var(--color-gray-400)', fontSize: '13px' }}>Chưa cập nhật kinh nghiệm.</p>
                  ) : (
                    resumeDetail.experiences?.map((exp) => (
                      <div key={exp.id} style={{ marginBottom: '12px', borderLeft: '3px solid var(--color-primary)', paddingLeft: '12px' }}>
                        <div style={{ fontWeight: 600, fontSize: '14px' }}>
                          {exp.position} tại <span style={{ color: 'var(--color-primary)' }}>{exp.company_name}</span>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--color-gray-400)' }}>
                          {formatDate(exp.start_date)} → {exp.is_current ? 'Hiện tại' : formatDate(exp.end_date)}
                        </div>
                        {exp.description && (
                          <p style={{ fontSize: '13px', margin: '4px 0 0 0', color: 'var(--color-gray-600)' }}>{exp.description}</p>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: '6px', margin: '0 0 12px 0' }}>
                    <GraduationCap size={16} /> Học vấn
                  </h4>
                  {resumeDetail.educations?.length === 0 ? (
                    <p style={{ color: 'var(--color-gray-400)', fontSize: '13px' }}>Chưa cập nhật học vấn.</p>
                  ) : (
                    resumeDetail.educations?.map((edu) => (
                      <div key={edu.id} style={{ marginBottom: '10px' }}>
                        <div style={{ fontWeight: 600, fontSize: '14px' }}>{edu.school_name}</div>
                        <div style={{ fontSize: '13px', color: 'var(--color-gray-600)' }}>
                          {edu.degree} {edu.field_of_study && `· ${edu.field_of_study}`} {edu.gpa && `(GPA: ${edu.gpa}/4.0)`}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}