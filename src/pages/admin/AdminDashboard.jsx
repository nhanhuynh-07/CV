import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Building2, Briefcase, FileCheck, ArrowUpRight, ArrowDownRight, Shield, TrendingUp, UserPlus, Clock } from 'lucide-react';
import { adminApi } from '../../utils/api';

export default function AdminDashboard() {
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        adminApi.getStats()
            .then(setStats)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const statCards = stats ? [
        {
            label: 'Tổng người dùng',
            value: stats.total_users?.toLocaleString('vi-VN') || '0',
            sub: `+${stats.new_users_week} người mới tuần này`,
            icon: Users,
            color: '#3b82f6',
            bg: '#eff6ff',
            trend: 'up',
            link: '/admin/users'
        },
        {
            label: 'Doanh nghiệp',
            value: stats.total_employers?.toLocaleString('vi-VN') || '0',
            sub: `${stats.active_jobs} tin đang hoạt động`,
            icon: Building2,
            color: '#10b981',
            bg: '#ecfdf5',
            trend: 'up',
            link: '/admin/companies'
        },
        {
            label: 'Tin tuyển dụng',
            value: stats.total_jobs?.toLocaleString('vi-VN') || '0',
            sub: `+${stats.new_jobs_today} tin mới hôm nay`,
            icon: Briefcase,
            color: '#f59e0b',
            bg: '#fffbeb',
            trend: 'up',
            link: '/admin/jobs'
        },
        {
            label: 'Lượt ứng tuyển',
            value: stats.total_applications?.toLocaleString('vi-VN') || '0',
            sub: `${stats.app_growth_percent >= 0 ? '+' : ''}${stats.app_growth_percent}% so với tháng trước`,
            icon: FileCheck,
            color: '#6366f1',
            bg: '#eef2ff',
            trend: stats.app_growth_percent >= 0 ? 'up' : 'down',
            link: '/admin/applications'
        },
    ] : [];

    const quickLinks = [
        { label: '👥 Quản lý Người dùng', path: '/admin/users', color: '#3b82f6' },
        { label: '🏢 Quản lý Nhà tuyển dụng', path: '/admin/companies', color: '#10b981' },
        { label: '💼 Kiểm duyệt Tin tuyển dụng', path: '/admin/jobs', color: '#f59e0b' },
        { label: '📋 Quản lý Đơn ứng tuyển', path: '/admin/applications', color: '#6366f1' },
        { label: '📊 Báo cáo thống kê', path: '/admin/reports', color: '#6366f1' },
        { label: '⚙️ Cài đặt hệ thống', path: '/admin/settings', color: '#64748b' },
    ];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Banner */}
            <div className="card" style={{
                padding: '28px',
                background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                color: '#fff',
                position: 'relative',
                overflow: 'hidden'
            }}>
                <div style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'rgba(99,102,241,0.12)' }} />
                <div style={{ position: 'absolute', bottom: -60, right: 80, width: 150, height: 150, borderRadius: '50%', background: 'rgba(59,130,246,0.1)' }} />
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <Shield size={24} style={{ color: '#818cf8' }} />
                    <h2 style={{ margin: 0, fontSize: '22px' }}>Trung tâm Quản trị Hệ thống</h2>
                </div>
                <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px', maxWidth: 500 }}>
                    Theo dõi tổng quan hoạt động, số liệu việc làm và quản lý người dùng trên toàn hệ thống.
                </p>
                {stats && (
                    <div style={{ display: 'flex', gap: '24px', marginTop: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8', fontSize: '13px' }}>
                            <TrendingUp size={14} style={{ color: '#10b981' }} />
                            <span>{stats.active_jobs} tin đang hoạt động</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8', fontSize: '13px' }}>
                            <UserPlus size={14} style={{ color: '#3b82f6' }} />
                            <span>{stats.new_users_week} thành viên mới tuần này</span>
                        </div>
                        {stats.pending_jobs > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fbbf24', fontSize: '13px' }}>
                                <Clock size={14} />
                                <span>{stats.pending_jobs} tin chờ duyệt</span>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Stats Cards */}
            {loading ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                    {[1,2,3,4].map(i => (
                        <div key={i} className="card" style={{ padding: '20px', height: 120 }}>
                            <div style={{ background: '#f1f5f9', borderRadius: 8, height: '100%', animation: 'pulse 1.5s infinite' }} />
                        </div>
                    ))}
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                    {statCards.map((s, i) => {
                        const Icon = s.icon;
                        const TrendIcon = s.trend === 'up' ? ArrowUpRight : ArrowDownRight;
                        return (
                            <div
                                key={i}
                                className="card"
                                style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px', cursor: 'pointer', transition: 'transform 0.15s, box-shadow 0.15s' }}
                                onClick={() => navigate(s.link)}
                                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.1)'; }}
                                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = ''; }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '13px', color: '#64748b', fontWeight: 600 }}>{s.label}</span>
                                    <div style={{ padding: '8px', borderRadius: '8px', background: s.bg, color: s.color }}>
                                        <Icon size={20} />
                                    </div>
                                </div>
                                <div style={{ fontSize: '28px', fontWeight: 700, color: '#0f172a' }}>{s.value}</div>
                                <div style={{ fontSize: '12px', color: s.trend === 'up' ? '#10b981' : '#ef4444', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <TrendIcon size={14} /> {s.sub}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Quick Links + Pending Alert */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
                <div className="card" style={{ padding: '20px' }}>
                    <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#0f172a' }}>Trạng thái hệ thống</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {[
                            { label: 'Tổng người dùng', val: stats?.total_users, color: '#3b82f6', max: stats?.total_users },
                            { label: 'Tin đang hoạt động', val: stats?.active_jobs, color: '#10b981', max: stats?.total_jobs || 1 },
                            { label: 'Đơn ứng tuyển', val: stats?.total_applications, color: '#6366f1', max: stats?.total_applications },
                        ].map((item, i) => (
                            <div key={i}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                                    <span style={{ fontSize: '13px', color: '#64748b' }}>{item.label}</span>
                                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>{item.val?.toLocaleString('vi-VN') || '0'}</span>
                                </div>
                                <div style={{ height: 6, background: '#f1f5f9', borderRadius: 99 }}>
                                    <div style={{
                                        height: '100%',
                                        borderRadius: 99,
                                        background: item.color,
                                        width: item.max ? `${Math.min(100, (item.val / item.max) * 100)}%` : '100%',
                                        transition: 'width 0.8s ease'
                                    }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="card" style={{ padding: '20px' }}>
                    <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#0f172a' }}>Thao tác nhanh</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {quickLinks.map((link, i) => (
                            <button
                                key={i}
                                className="btn btn-outline btn-sm"
                                style={{ width: '100%', justifyContent: 'flex-start', fontSize: '13px', borderColor: '#e2e8f0' }}
                                onClick={() => navigate(link.path)}
                            >
                                {link.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
