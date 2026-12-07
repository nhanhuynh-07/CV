import { Settings, ShieldCheck } from 'lucide-react';

export default function AdminSettings() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card" style={{ padding: '20px' }}>
        <h2 style={{ margin: 0, fontSize: '20px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Settings size={22} style={{ color: '#64748b' }} /> Cài đặt Hệ thống
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>
          Thông tin tài khoản quản trị và cấu hình chung
        </p>
      </div>

      <div className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShieldCheck size={20} style={{ color: '#6366f1' }} />
          <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>Phiên đăng nhập quản trị</h3>
        </div>
        <div style={{ fontSize: '14px', color: '#475569' }}>
          <strong>Email:</strong> {user.email || 'Chưa xác định'}
        </div>
        <div style={{ fontSize: '14px', color: '#475569' }}>
          <strong>Vai trò:</strong> {user.role || 'admin'}
        </div>
      </div>
    </div>
  );
}
