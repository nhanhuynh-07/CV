import { useState, useEffect } from 'react';
import { BarChart3, Building2, Briefcase, ClipboardList } from 'lucide-react';
import { adminApi } from '../../utils/api';
import { useApp } from '../../context/AppContext';

const STATUS_LABELS = {
  pending: 'Chờ duyệt',
  reviewing: 'Đang xem xét',
  interview: 'Mời phỏng vấn',
  offer: 'Đề nghị (Offer)',
  rejected: 'Từ chối',
  withdrawn: 'Đã rút đơn',
};

export default function AdminReports() {
  const { addToast } = useApp();
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getReports()
      .then(setReports)
      .catch(err => addToast(err.message || 'Lỗi tải báo cáo', 'error'))
      .finally(() => setLoading(false));
  }, [addToast]);

  if (loading) {
    return <div className="card" style={{ padding: 24 }}>Đang tải báo cáo thống kê...</div>;
  }

  if (!reports) {
    return <div className="card" style={{ padding: 24 }}>Không có dữ liệu báo cáo.</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card" style={{ padding: '20px' }}>
        <h2 style={{ margin: 0, fontSize: '20px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
          <BarChart3 size={22} style={{ color: '#6366f1' }} /> Báo cáo & Thống kê hệ thống
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>
          Phân tích dữ liệu tuyển dụng, đơn ứng tuyển và doanh nghiệp nổi bật
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        {/* Đơn ứng tuyển theo trạng thái */}
        <div className="card" style={{ padding: '20px' }}>
          <h3 style={{ margin: '0 0 14px', fontSize: '15px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ClipboardList size={16} style={{ color: '#6366f1' }} /> Đơn ứng tuyển theo trạng thái
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(reports.apps_by_status || []).length === 0 ? (
              <div style={{ fontSize: '13px', color: '#94a3b8' }}>Chưa có dữ liệu</div>
            ) : reports.apps_by_status.map(item => (
              <div key={item.status} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
                <span style={{ color: '#475569' }}>{STATUS_LABELS[item.status] || item.status}</span>
                <strong style={{ color: '#0f172a' }}>{item.count}</strong>
              </div>
            ))}
          </div>
        </div>

        {/* Tin tuyển dụng theo hình thức */}
        <div className="card" style={{ padding: '20px' }}>
          <h3 style={{ margin: '0 0 14px', fontSize: '15px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Briefcase size={16} style={{ color: '#f59e0b' }} /> Tin theo loại hình công việc
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(reports.jobs_by_type || []).length === 0 ? (
              <div style={{ fontSize: '13px', color: '#94a3b8' }}>Chưa có dữ liệu</div>
            ) : reports.jobs_by_type.map(item => (
              <div key={item.job_type} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
                <span style={{ color: '#475569' }}>{item.job_type}</span>
                <strong style={{ color: '#0f172a' }}>{item.count}</strong>
              </div>
            ))}
          </div>
        </div>

        {/* Top doanh nghiệp đăng tuyển */}
        <div className="card" style={{ padding: '20px' }}>
          <h3 style={{ margin: '0 0 14px', fontSize: '15px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Building2 size={16} style={{ color: '#10b981' }} /> Top Doanh nghiệp đăng tuyển
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(reports.top_companies || []).length === 0 ? (
              <div style={{ fontSize: '13px', color: '#94a3b8' }}>Chưa có dữ liệu</div>
            ) : reports.top_companies.map((c, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
                <span style={{ color: '#475569' }}>{idx + 1}. {c.company_name}</span>
                <strong style={{ color: '#10b981' }}>{c.job_count} tin</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
