import { useState, useEffect, useRef } from 'react';
import { Building2, Globe, MapPin, Users, Mail, Phone, Save, Loader2, Upload, Camera } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const API_BASE = 'http://localhost:5000';

export default function CompanyProfile() {
    const { addToast } = useApp();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState({
        company_name: '',
        industry: '',
        company_size: '50-100',
        location: '',
        website: '',
        contact_email: '',
        contact_phone: '',
        description: '',
        logo_url: ''
    });

    const [uploadingLogo, setUploadingLogo] = useState(false);
    const logoInputRef = useRef(null);

    // Tải dữ liệu hồ sơ công ty từ Backend
    useEffect(() => {
        const fetchCompany = async () => {
            try {
                setLoading(true);
                const token = localStorage.getItem('token');
                const res = await fetch(`${API_BASE}/api/employers/company`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (res.ok && data) {
                    setForm({
                        company_name: data.company_name || '',
                        industry: data.industry || '',
                        company_size: data.company_size || '50-100',
                        location: data.location || '',
                        website: data.website || '',
                        contact_email: data.contact_email || '',
                        contact_phone: data.contact_phone || '',
                        description: data.description || '',
                        logo_url: data.logo_url || ''
                    });
                }
            } catch (err) {
                console.error('Lỗi tải hồ sơ công ty:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchCompany();
    }, []);

    const handleLogoUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setUploadingLogo(true);
        try {
            const token = localStorage.getItem('token');
            const fd = new FormData();
            fd.append('logo', file);
            const res = await fetch(`${API_BASE}/api/jobs/upload-logo`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: fd
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Lỗi upload logo');
            setForm(prev => ({ ...prev, logo_url: data.logo_url }));
            addToast('Upload logo thành công!', 'success');
        } catch (err) {
            addToast('Lỗi upload logo: ' + err.message, 'error');
        } finally {
            setUploadingLogo(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE}/api/employers/company`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(form)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || data.message || 'Lỗi lưu thông tin');

            addToast('Cập nhật hồ sơ công ty thành công!', 'success');
        } catch (err) {
            addToast('Lỗi: ' + err.message, 'error');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>
                <Loader2 className="animate-spin" size={28} style={{ margin: '0 auto 8px' }} />
                <p>Đang tải thông tin công ty...</p>
            </div>
        );
    }

    return (
        <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Header hồ sơ */}
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '24px' }}>
                {/* Logo công ty — click để thay */}
                <div style={{ position: 'relative', flexShrink: 0 }}>
                    <div style={{
                        width: 80, height: 80, borderRadius: '14px', background: '#eff6ff',
                        color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '28px', fontWeight: 700, border: '2px solid #bfdbfe',
                        overflow: 'hidden'
                    }}>
                        {form.logo_url
                            ? <img src={`${API_BASE}${form.logo_url}`} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            : (form.company_name ? form.company_name.charAt(0).toUpperCase() : <Building2 size={36} />)
                        }
                    </div>
                    {/* Nút upload logo nhỏ */}
                    <button
                        type="button"
                        title="Thay logo"
                        onClick={() => logoInputRef.current?.click()}
                        disabled={uploadingLogo}
                        style={{
                            position: 'absolute', bottom: -6, right: -6,
                            width: 28, height: 28, borderRadius: '50%',
                            background: '#6366f1', border: '2px solid #fff',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer', color: '#fff'
                        }}
                    >
                        {uploadingLogo ? <Loader2 size={13} className="animate-spin" /> : <Camera size={13} />}
                    </button>
                    <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={handleLogoUpload}
                    />
                </div>
                <div>
                    <h2 style={{ margin: '0 0 6px 0' }}>{form.company_name || 'Tên công ty của bạn'}</h2>
                    <div style={{ display: 'flex', gap: '16px', color: '#64748b', fontSize: '14px', flexWrap: 'wrap' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <MapPin size={14} /> {form.location || 'Chưa cập nhật địa chỉ'}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Users size={14} /> {form.company_size} nhân viên
                        </span>
                        {form.website && (
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Globe size={14} /> {form.website}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Form cập nhật chi tiết */}
            <div className="card" style={{ padding: '24px' }}>
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '18px' }}>Thông tin cơ bản</h3>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                            <label style={{ display: 'block', fontWeight: 600, fontSize: '14px', marginBottom: '6px' }}>
                                Tên công ty *
                            </label>
                            <input
                                type="text"
                                name="company_name"
                                required
                                value={form.company_name}
                                onChange={handleChange}
                                placeholder="VD: Công ty TNHH Giải Pháp Công Nghệ Việt"
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            />
                        </div>

                        <div>
                            <label style={{ display: 'block', fontWeight: 600, fontSize: '14px', marginBottom: '6px' }}>
                                Lĩnh vực hoạt động
                            </label>
                            <input
                                type="text"
                                name="industry"
                                value={form.industry}
                                onChange={handleChange}
                                placeholder="VD: Công nghệ phần mềm, Thương mại điện tử..."
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                            <label style={{ display: 'block', fontWeight: 600, fontSize: '14px', marginBottom: '6px' }}>
                                Quy mô công ty
                            </label>
                            <select
                                name="company_size"
                                value={form.company_size}
                                onChange={handleChange}
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            >
                                <option value="1-10">1 - 10 nhân viên (Startup)</option>
                                <option value="10-50">10 - 50 nhân viên</option>
                                <option value="50-100">50 - 100 nhân viên</option>
                                <option value="100-500">100 - 500 nhân viên</option>
                                <option value="500+">Trên 500 nhân viên</option>
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontWeight: 600, fontSize: '14px', marginBottom: '6px' }}>
                                Địa chỉ trụ sở
                            </label>
                            <input
                                type="text"
                                name="location"
                                value={form.location}
                                onChange={handleChange}
                                placeholder="VD: Quận 1, TP. Hồ Chí Minh"
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                        <div>
                            <label style={{ display: 'block', fontWeight: 600, fontSize: '14px', marginBottom: '6px' }}>
                                Website công ty
                            </label>
                            <input
                                type="text"
                                name="website"
                                value={form.website}
                                onChange={handleChange}
                                placeholder="https://company.vn"
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            />
                        </div>

                        <div>
                            <label style={{ display: 'block', fontWeight: 600, fontSize: '14px', marginBottom: '6px' }}>
                                Email liên hệ
                            </label>
                            <input
                                type="email"
                                name="contact_email"
                                value={form.contact_email}
                                onChange={handleChange}
                                placeholder="contact@company.vn"
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            />
                        </div>

                        <div>
                            <label style={{ display: 'block', fontWeight: 600, fontSize: '14px', marginBottom: '6px' }}>
                                Số điện thoại liên hệ
                            </label>
                            <input
                                type="text"
                                name="contact_phone"
                                value={form.contact_phone}
                                onChange={handleChange}
                                placeholder="028 1234 5678"
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', fontWeight: 600, fontSize: '14px', marginBottom: '6px' }}>
                            Giới thiệu về công ty & Môi trường làm việc
                        </label>
                        <textarea
                            name="description"
                            rows={5}
                            value={form.description}
                            onChange={handleChange}
                            placeholder="Tầm nhìn, sứ mệnh, văn hóa làm việc và chế độ đãi ngộ..."
                            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', lineHeight: 1.6 }}
                        />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={saving}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px' }}
                        >
                            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}