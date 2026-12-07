import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Building2, CheckCircle, XCircle, Globe, MapPin,
  Briefcase, ClipboardList, Lock, Unlock, Edit3, Trash2, X, Save
} from 'lucide-react';
import { adminApi } from '../../utils/api';
import { useApp } from '../../context/AppContext';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

export default function AdminCompanies() {
  const { addToast } = useApp();
  const navigate = useNavigate();
  const [companies, setCompanies] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [verifiedFilter, setVerifiedFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');

  // Modal chỉnh sửa công ty
  const [editingCompany, setEditingCompany] = useState(null);
  const [editForm, setEditForm] = useState({
    company_name: '',
    industry: '',
    company_size: '',
    location: '',
    website: '',
    description: '',
  });
  const [saving, setSaving] = useState(false);

  const loadCompanies = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const data = await adminApi.getCompanies({
        search,
        verified: verifiedFilter,
        active: activeFilter,
        page,
        limit: 12,
      });
      setCompanies(data.companies || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      addToast(err.message || 'Lỗi tải danh sách nhà tuyển dụng', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, verifiedFilter, activeFilter, addToast]);

  useEffect(() => {
    loadCompanies(1);
  }, [loadCompanies]);

  const handleToggleVerify = async (company) => {
    try {
      await adminApi.updateCompany(company.id, { is_verified: !company.is_verified });
      setCompanies(prev => prev.map(c => c.id === company.id ? { ...c, is_verified: !c.is_verified } : c));
      addToast(`${!company.is_verified ? 'Đã xác minh' : 'Đã bỏ xác minh'} ${company.company_name}`, 'success');
    } catch (err) {
      addToast(err.message || 'Lỗi cập nhật xác minh', 'error');
    }
  };

  const handleToggleActive = async (company) => {
    try {
      await adminApi.updateCompany(company.id, { is_active: !company.is_active });
      setCompanies(prev => prev.map(c => c.id === company.id ? { ...c, is_active: !c.is_active } : c));
      addToast(`${!company.is_active ? 'Đã mở khóa' : 'Đã khóa'} tài khoản ${company.company_name}`, 'success');
    } catch (err) {
      addToast(err.message || 'Lỗi cập nhật trạng thái', 'error');
    }
  };

  const openEditModal = (company) => {
    setEditingCompany(company);
    setEditForm({
      company_name: company.company_name || '',
      industry: company.industry || '',
      company_size: company.company_size || '',
      location: company.location || '',
      website: company.website || '',
      description: company.description || '',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingCompany) return;
    setSaving(true);
    try {
      const res = await adminApi.updateCompany(editingCompany.id, editForm);
      setCompanies(prev => prev.map(c => c.id === editingCompany.id ? { ...c, ...res.company } : c));
      addToast('Đã cập nhật thông tin nhà tuyển dụng!', 'success');
      setEditingCompany(null);
    } catch (err) {
      addToast(err.message || 'Lỗi cập nhật thông tin', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (company) => {
    if (!confirm(`Xóa nhà tuyển dụng "${company.company_name}" (${company.email})? Toàn bộ tin tuyển dụng và đơn ứng tuyển liên quan sẽ bị xóa!`)) {
      return;
    }
    try {
      await adminApi.deleteCompany(company.id);
      addToast('Đã xóa nhà tuyển dụng!', 'success');
      loadCompanies(pagination.page);
    } catch (err) {
      addToast(err.message || 'Lỗi xóa nhà tuyển dụng', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '20px', color: '#0f172a' }}>Quản lý Nhà tuyển dụng & Doanh nghiệp</h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>
            Tổng cộng {pagination.total} nhà tuyển dụng đã đăng ký trên hệ thống
          </p>
        </div>
        <button
          className="btn btn-outline btn-sm"
          onClick={() => navigate('/admin/users')}
        >
          + Tạo tài khoản NTD mới
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
          <Search size={16} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            className="input"
            style={{ paddingLeft: 34, width: '100%' }}
            placeholder="Tìm theo tên công ty, email, ngành nghề, địa điểm..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="input" style={{ width: 170 }} value={verifiedFilter} onChange={e => setVerifiedFilter(e.target.value)}>
          <option value="">Tất cả xác minh</option>
          <option value="verified">Đã xác minh</option>
          <option value="unverified">Chờ xác minh</option>
        </select>
        <select className="input" style={{ width: 170 }} value={activeFilter} onChange={e => setActiveFilter(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          <option value="active">Đang hoạt động</option>
          <option value="locked">Đã khóa</option>
        </select>
      </div>

      {/* Company Grid */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="card" style={{ padding: '20px', height: 220 }}>
              <div style={{ background: '#f1f5f9', height: '100%', borderRadius: 8, animation: 'pulse 1.5s infinite' }} />
            </div>
          ))}
        </div>
      ) : companies.length === 0 ? (
        <div className="card" style={{ padding: '60px', textAlign: 'center', color: '#94a3b8' }}>
          <Building2 size={48} style={{ marginBottom: 12, opacity: 0.3 }} />
          <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: 4 }}>Không tìm thấy nhà tuyển dụng nào</div>
          <div style={{ fontSize: '13px' }}>Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
          {companies.map(company => (
            <div key={company.id} className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Logo & Name */}
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 10, overflow: 'hidden', flexShrink: 0,
                  background: company.logo_url ? 'transparent' : '#eff6ff',
                  color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '20px', fontWeight: 700, border: '1px solid #e2e8f0'
                }}>
                  {company.logo_url ? (
                    <img
                      src={`${API_BASE}${company.logo_url}`}
                      alt={company.company_name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={e => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    (company.company_name || 'N')[0].toUpperCase()
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, fontSize: '15px', color: '#0f172a' }}>{company.company_name}</span>
                    {company.is_verified && (
                      <CheckCircle size={14} style={{ color: '#10b981', flexShrink: 0 }} title="Đã xác minh" />
                    )}
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {company.email}
                  </div>
                </div>
                <span style={{
                  padding: '3px 10px', borderRadius: 99, fontSize: '11px', fontWeight: 600, flexShrink: 0,
                  background: company.is_active ? '#ecfdf5' : '#fef2f2',
                  color: company.is_active ? '#10b981' : '#ef4444'
                }}>
                  {company.is_active ? 'Hoạt động' : 'Đã khóa'}
                </span>
              </div>

              {/* Info */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', minHeight: 54 }}>
                {company.industry && (
                  <div style={{ fontSize: '13px', color: '#475569', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Building2 size={13} /> {company.industry} {company.company_size ? `(${company.company_size} NV)` : ''}
                  </div>
                )}
                {company.location && (
                  <div style={{ fontSize: '13px', color: '#475569', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={13} /> {company.location}
                  </div>
                )}
                {company.website && (
                  <a href={company.website} target="_blank" rel="noreferrer" style={{ fontSize: '13px', color: '#3b82f6', display: 'flex', alignItems: 'center', gap: '6px', textDecoration: 'none' }}>
                    <Globe size={13} /> {company.website.replace(/^https?:\/\//, '')}
                  </a>
                )}
              </div>

              {/* Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                <div
                  style={{ background: '#f8fafc', borderRadius: 8, padding: '8px 6px', textAlign: 'center', cursor: 'pointer' }}
                  title="Xem tin tuyển dụng của công ty"
                  onClick={() => navigate(`/admin/jobs?employer_id=${company.id}`)}
                >
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>{company.total_jobs || 0}</div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Tổng tin</div>
                </div>
                <div style={{ background: '#ecfdf5', borderRadius: 8, padding: '8px 6px', textAlign: 'center' }}>
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#10b981' }}>{company.active_jobs || 0}</div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Đang tuyển</div>
                </div>
                <div
                  style={{ background: '#eef2ff', borderRadius: 8, padding: '8px 6px', textAlign: 'center', cursor: 'pointer' }}
                  title="Xem đơn ứng tuyển vào công ty"
                  onClick={() => navigate(`/admin/applications?employer_id=${company.id}`)}
                >
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#6366f1' }}>{company.total_applications || 0}</div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Ứng tuyển</div>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', paddingTop: 6, borderTop: '1px solid #f1f5f9' }}>
                <button
                  className={`btn btn-sm ${company.is_verified ? 'btn-outline' : 'btn-primary'}`}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', fontSize: '12px' }}
                  onClick={() => handleToggleVerify(company)}
                >
                  {company.is_verified ? <><XCircle size={13} /> Bỏ xác minh</> : <><CheckCircle size={13} /> Xác minh</>}
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  title={company.is_active ? 'Khóa tài khoản NTD' : 'Mở khóa tài khoản NTD'}
                  style={{ padding: '6px 10px', color: company.is_active ? '#d97706' : '#10b981' }}
                  onClick={() => handleToggleActive(company)}
                >
                  {company.is_active ? <Lock size={14} /> : <Unlock size={14} />}
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  title="Xem tin tuyển dụng"
                  style={{ padding: '6px 10px' }}
                  onClick={() => navigate(`/admin/jobs?employer_id=${company.id}`)}
                >
                  <Briefcase size={14} />
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  title="Xem đơn ứng tuyển"
                  style={{ padding: '6px 10px' }}
                  onClick={() => navigate(`/admin/applications?employer_id=${company.id}`)}
                >
                  <ClipboardList size={14} />
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  title="Chỉnh sửa thông tin"
                  style={{ padding: '6px 10px' }}
                  onClick={() => openEditModal(company)}
                >
                  <Edit3 size={14} />
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  title="Xóa nhà tuyển dụng"
                  style={{ padding: '6px 10px', color: '#ef4444' }}
                  onClick={() => handleDelete(company)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '6px' }}>
          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(pg => (
            <button
              key={pg}
              className={`btn btn-sm ${pg === pagination.page ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => loadCompanies(pg)}
              style={{ minWidth: 36, padding: '4px 10px' }}
            >
              {pg}
            </button>
          ))}
        </div>
      )}

      {/* Modal Chỉnh sửa Nhà tuyển dụng */}
      {editingCompany && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 520, padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>Chỉnh sửa Nhà tuyển dụng</h3>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }} onClick={() => setEditingCompany(null)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label className="form-label">Tên công ty *</label>
                <input
                  className="input"
                  style={{ width: '100%' }}
                  value={editForm.company_name}
                  onChange={e => setEditForm(f => ({ ...f, company_name: e.target.value }))}
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="form-label">Ngành nghề</label>
                  <input
                    className="input"
                    style={{ width: '100%' }}
                    value={editForm.industry}
                    onChange={e => setEditForm(f => ({ ...f, industry: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="form-label">Quy mô</label>
                  <input
                    className="input"
                    style={{ width: '100%' }}
                    placeholder="VD: 51-200"
                    value={editForm.company_size}
                    onChange={e => setEditForm(f => ({ ...f, company_size: e.target.value }))}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="form-label">Địa điểm</label>
                  <input
                    className="input"
                    style={{ width: '100%' }}
                    value={editForm.location}
                    onChange={e => setEditForm(f => ({ ...f, location: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="form-label">Website</label>
                  <input
                    className="input"
                    style={{ width: '100%' }}
                    value={editForm.website}
                    onChange={e => setEditForm(f => ({ ...f, website: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <label className="form-label">Mô tả</label>
                <textarea
                  className="input"
                  rows={3}
                  style={{ width: '100%' }}
                  value={editForm.description}
                  onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: 6 }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setEditingCompany(null)}>Hủy</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }} disabled={saving}>
                  <Save size={15} /> {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
