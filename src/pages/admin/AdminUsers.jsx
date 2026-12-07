import { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Trash2, ToggleLeft, ToggleRight, X, Save, UserCircle } from 'lucide-react';
import { adminApi } from '../../utils/api';
import { useApp } from '../../context/AppContext';

const ROLE_LABELS = { candidate: 'Ứng viên', employer: 'Nhà tuyển dụng', admin: 'Quản trị viên' };
const ROLE_COLORS = { candidate: '#3b82f6', employer: '#10b981', admin: '#6366f1' };

export default function AdminUsers() {
    const { addToast } = useApp();
    const [users, setUsers] = useState([]);
    const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({ email: '', password: '', full_name: '', company_name: '', role: 'candidate' });
    const [submitting, setSubmitting] = useState(false);

    const loadUsers = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const data = await adminApi.getUsers({ search, role: roleFilter, page, limit: 15 });
            setUsers(data.users);
            setPagination(data.pagination);
        } catch (err) {
            addToast('Lỗi tải danh sách người dùng', 'error');
        } finally {
            setLoading(false);
        }
    }, [search, roleFilter]);

    useEffect(() => { loadUsers(1); }, [loadUsers]);

    const handleToggleActive = async (user) => {
        try {
            await adminApi.updateUser(user.id, { is_active: !user.is_active });
            setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_active: !u.is_active } : u));
            addToast(`${!user.is_active ? 'Mở khóa' : 'Khóa'} tài khoản thành công!`, 'success');
        } catch (err) {
            addToast(err.message || 'Lỗi cập nhật', 'error');
        }
    };

    const handleDelete = async (user) => {
        if (!confirm(`Xóa tài khoản "${user.display_name}" (${user.email})? Hành động này không thể hoàn tác!`)) return;
        try {
            await adminApi.deleteUser(user.id);
            setUsers(prev => prev.filter(u => u.id !== user.id));
            addToast('Đã xóa người dùng!', 'success');
        } catch (err) {
            addToast(err.message || 'Lỗi xóa người dùng', 'error');
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await adminApi.createUser(form);
            addToast('Tạo người dùng thành công!', 'success');
            setShowModal(false);
            setForm({ email: '', password: '', full_name: '', company_name: '', role: 'candidate' });
            loadUsers(1);
        } catch (err) {
            addToast(err.message || 'Lỗi tạo người dùng', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Header */}
            <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: '20px', color: '#0f172a' }}>Quản lý Người dùng</h2>
                    <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>
                        Tổng cộng {pagination.total} tài khoản trong hệ thống
                    </p>
                </div>
                <button className="btn btn-primary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={() => setShowModal(true)}>
                    <Plus size={16} /> Thêm người dùng
                </button>
            </div>

            {/* Filter Bar */}
            <div className="card" style={{ padding: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
                    <Search size={16} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input
                        className="input"
                        style={{ paddingLeft: 34, width: '100%' }}
                        placeholder="Tìm kiếm theo tên, email..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
                <select className="input" style={{ width: 160 }} value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
                    <option value="">Tất cả vai trò</option>
                    <option value="candidate">Ứng viên</option>
                    <option value="employer">Nhà tuyển dụng</option>
                    <option value="admin">Quản trị viên</option>
                </select>
            </div>

            {/* Table */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                {['Người dùng', 'Email', 'Vai trò', 'Trạng thái', 'Ngày tạo', 'Thao tác'].map(h => (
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
                            ) : users.length === 0 ? (
                                <tr>
                                    <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#94a3b8', fontSize: '14px' }}>
                                        <UserCircle size={40} style={{ marginBottom: 8, opacity: 0.3 }} />
                                        <div>Không tìm thấy người dùng nào</div>
                                    </td>
                                </tr>
                            ) : (
                                users.map(user => (
                                    <tr key={user.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.1s' }}
                                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                        onMouseLeave={e => e.currentTarget.style.background = ''}
                                    >
                                        <td style={{ padding: '14px 16px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <div style={{
                                                    width: 34, height: 34, borderRadius: '50%', background: ROLE_COLORS[user.role] + '22',
                                                    color: ROLE_COLORS[user.role], display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    fontSize: '13px', fontWeight: 700
                                                }}>
                                                    {(user.display_name || 'U')[0].toUpperCase()}
                                                </div>
                                                <span style={{ fontSize: '14px', fontWeight: 500, color: '#0f172a' }}>{user.display_name}</span>
                                            </div>
                                        </td>
                                        <td style={{ padding: '14px 16px', fontSize: '13px', color: '#475569' }}>{user.email}</td>
                                        <td style={{ padding: '14px 16px' }}>
                                            <span style={{
                                                padding: '3px 10px', borderRadius: 99, fontSize: '12px', fontWeight: 600,
                                                background: ROLE_COLORS[user.role] + '18', color: ROLE_COLORS[user.role]
                                            }}>
                                                {ROLE_LABELS[user.role] || user.role}
                                            </span>
                                        </td>
                                        <td style={{ padding: '14px 16px' }}>
                                            <span style={{
                                                padding: '3px 10px', borderRadius: 99, fontSize: '12px', fontWeight: 600,
                                                background: user.is_active ? '#ecfdf5' : '#fef2f2',
                                                color: user.is_active ? '#10b981' : '#ef4444'
                                            }}>
                                                {user.is_active ? 'Hoạt động' : 'Đã khóa'}
                                            </span>
                                        </td>
                                        <td style={{ padding: '14px 16px', fontSize: '13px', color: '#64748b', whiteSpace: 'nowrap' }}>
                                            {new Date(user.created_at).toLocaleDateString('vi-VN')}
                                        </td>
                                        <td style={{ padding: '14px 16px' }}>
                                            <div style={{ display: 'flex', gap: '6px' }}>
                                                <button
                                                    title={user.is_active ? 'Khóa tài khoản' : 'Mở khóa'}
                                                    style={{ padding: '4px', border: 'none', background: 'transparent', cursor: 'pointer', color: user.is_active ? '#10b981' : '#94a3b8' }}
                                                    onClick={() => handleToggleActive(user)}
                                                >
                                                    {user.is_active ? <ToggleRight size={22} /> : <ToggleLeft size={22} />}
                                                </button>
                                                <button
                                                    title="Xóa người dùng"
                                                    style={{ padding: '4px', border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8', transition: 'color 0.15s' }}
                                                    onClick={() => handleDelete(user)}
                                                    onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                                                    onMouseLeave={e => e.currentTarget.style.color = '#94a3b8'}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                    <div style={{ padding: '12px 16px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '13px', color: '#64748b' }}>
                            Hiển thị {users.length} / {pagination.total} người dùng
                        </span>
                        <div style={{ display: 'flex', gap: '6px' }}>
                            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(pg => (
                                <button
                                    key={pg}
                                    className={`btn btn-sm ${pg === pagination.page ? 'btn-primary' : 'btn-outline'}`}
                                    onClick={() => loadUsers(pg)}
                                    style={{ minWidth: 32, padding: '4px 10px' }}
                                >
                                    {pg}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Modal Tạo Người Dùng */}
            {showModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
                    <div className="card" style={{ width: '100%', maxWidth: 460, padding: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                            <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>Thêm người dùng mới</h3>
                            <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }} onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div>
                                <label className="form-label">Họ tên *</label>
                                <input className="input" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} required placeholder="Nguyễn Văn A" />
                            </div>
                            <div>
                                <label className="form-label">Email *</label>
                                <input className="input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required placeholder="email@example.com" />
                            </div>
                            <div>
                                <label className="form-label">Mật khẩu *</label>
                                <input className="input" type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required placeholder="Ít nhất 6 ký tự" minLength={6} />
                            </div>
                            <div>
                                <label className="form-label">Vai trò</label>
                                <select className="input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                                    <option value="candidate">Ứng viên</option>
                                    <option value="employer">Nhà tuyển dụng</option>
                                    <option value="admin">Quản trị viên</option>
                                </select>
                            </div>
                            {form.role === 'employer' && (
                                <div>
                                    <label className="form-label">Tên công ty</label>
                                    <input className="input" value={form.company_name} onChange={e => setForm(f => ({ ...f, company_name: e.target.value }))} placeholder="Tên công ty" />
                                </div>
                            )}
                            <div style={{ display: 'flex', gap: '10px', marginTop: 4 }}>
                                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Hủy</button>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }} disabled={submitting}>
                                    <Save size={15} /> {submitting ? 'Đang lưu...' : 'Tạo tài khoản'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
