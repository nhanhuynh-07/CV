import { Bell, Search, Plus, LogIn, LogOut } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const pageTitles = {
  '/': 'Dashboard',
  '/login': 'Đăng nhập',
  '/jobs': 'Tìm việc làm',
  '/saved-jobs': 'Việc làm đã lưu',
  '/resumes': 'CV của tôi',
  '/applications': 'Đơn ứng tuyển',
  '/ai-matches': 'AI Ghép việc',
  '/notifications': 'Thông báo',
  '/settings': 'Cài đặt',
  '/employer': 'Dashboard',
  '/employer/dashboard': 'Dashboard NTD',
  '/employer/jobs': 'Tin tuyển dụng',
  '/employer/jobs/new': 'Đăng tin mới',
  '/employer/applications': 'Đơn ứng tuyển',
  '/employer/candidates': 'Tìm ứng viên',
  '/employer/company': 'Hồ sơ công ty',
  '/admin': 'Quản trị hệ thống',
  '/admin/users': 'Người dùng',
  '/admin/companies': 'Công ty',
  '/admin/jobs': 'Tin tuyển dụng',
};

export default function TopBar({ pathname }) {
  const location = useLocation();
  const navigate = useNavigate();
  // 1. Lấy unreadNotificationsCount từ AppContext
  const { currentRole, unreadNotificationsCount = 0 } = useApp();

  const currentPath = pathname || location.pathname;
  const title = pageTitles[currentPath] || 'JobPortal';
  const token = localStorage.getItem('token');

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
    window.location.reload();
  };

  return (
    <header className="topbar">
      <h1 className="topbar-title">
        {title}
      </h1>

      {/* Divider */}
      <div style={{ width: 1, height: 22, background: 'var(--color-gray-200)', flexShrink: 0 }} />

      {/* Search */}
      <div className="topbar-search">
        <Search className="topbar-search-icon" size={14} />
        <input type="text" placeholder="Tìm kiếm nhanh..." />
      </div>

      {/* Actions */}
      <div className="topbar-actions">
        {currentRole === 'employer' && (
          <Link
            to="/employer/jobs/new"
            className="btn btn-primary btn-sm"
            style={{ borderRadius: '8px', gap: '4px' }}
          >
            <Plus size={14} /> Đăng tin
          </Link>
        )}

        {/* Nút Chuông Thông báo hiển thị con số thật */}
        <Link
          to={currentRole === 'candidate' ? '/notifications' : '/employer/notifications'}
          className="topbar-btn"
          title="Thông báo"
          style={{ position: 'relative' }}
        >
          <Bell size={17} />
          {unreadNotificationsCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: '-4px',
                right: '-4px',
                background: 'linear-gradient(135deg, var(--color-danger), #be123c)',
                color: '#ffffff',
                fontSize: '9px',
                fontWeight: '700',
                minWidth: '16px',
                height: '16px',
                borderRadius: '9px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 4px',
                lineHeight: 1,
                border: '2px solid white',
                boxShadow: '0 2px 6px rgba(244,63,94,0.4)',
              }}
            >
              {unreadNotificationsCount}
            </span>
          )}
        </Link>

        {/* Nút Đăng nhập / Đăng xuất */}
        {token ? (
          <button
            onClick={handleLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              background: 'var(--color-white)',
              border: '1px solid var(--color-gray-200)',
              borderRadius: 'var(--radius-lg)',
              padding: '7px 14px',
              fontSize: '13px',
              fontWeight: '600',
              color: 'var(--color-gray-600)',
              fontFamily: 'var(--font-body)',
              transition: 'all 0.15s ease',
            }}
            title="Đăng xuất"
            onMouseEnter={e => {
              e.currentTarget.style.background = '#fff1f2';
              e.currentTarget.style.borderColor = '#fecdd3';
              e.currentTarget.style.color = 'var(--color-danger)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'var(--color-white)';
              e.currentTarget.style.borderColor = 'var(--color-gray-200)';
              e.currentTarget.style.color = 'var(--color-gray-600)';
            }}
          >
            <LogOut size={13} /> Đăng xuất
          </button>
        ) : (
          <Link
            to="/login"
            className="btn btn-primary btn-sm"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              textDecoration: 'none',
              borderRadius: 'var(--radius-lg)',
            }}
          >
            <LogIn size={13} /> Đăng nhập
          </Link>
        )}
      </div>
    </header>
  );
}