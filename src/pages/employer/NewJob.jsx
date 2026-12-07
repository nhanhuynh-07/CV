import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Loader2, Tag, Plus, ImagePlus, X, Building2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

// Danh sách ngành nghề đồng bộ 100% với trang CV của Ứng viên
const INDUSTRIES = [
    'Công nghệ thông tin / Phần mềm',
    'Thiết kế đồ họa / UI-UX',
    'Marketing / Truyền thông / SEO',
    'Kinh doanh / Bán hàng (Sales)',
    'Tài chính / Kế toán / Ngân hàng',
    'Nhân sự / Hành chính (HR)',
    'Dịch vụ khách hàng / Vận hành',
    'Xây dựng / Kiến trúc',
    'Giáo dục / Đào tạo',
    'Ngành nghề khác'
];

// Danh sách tỉnh thành đồng bộ với trang Tìm việc làm của Ứng viên
const PROVINCES = [
    'TP. Hồ Chí Minh',
    'Hà Nội',
    'Đà Nẵng',
    'Cần Thơ',
    'Trà Vinh',
    'Bình Dương',
    'Đồng Nai',
    'Bà Rịa - Vũng Tàu',
    'Long An',
    'Tiền Giang',
    'Lâm Đồng',
    'Khánh Hòa',
    'Hải Phòng'
];

export default function NewJob() {
    const navigate = useNavigate();
    const { addToast } = useApp();

    const [formData, setFormData] = useState({
        title: '',
        industry: '',
        skills_tags: [],
        location: '',
        salary_min: '',
        salary_max: '',
        salary_type: 'monthly',
        salary_currency: 'VND',
        employment_type: 'full_time',
        experience_level: 'mid',
        description: '',
        requirements: '',
        benefits: '',
        expires_at: ''
    });

    const [tagInput, setTagInput] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // State cho logo upload
    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState(null);
    const [uploadingLogo, setUploadingLogo] = useState(false);
    const logoInputRef = useRef(null);

    const handleLogoChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            addToast('File ảnh không được vượt quá 5MB!', 'error');
            return;
        }
        setLogoFile(file);
        const reader = new FileReader();
        reader.onload = (ev) => setLogoPreview(ev.target.result);
        reader.readAsDataURL(file);
    };

    const handleRemoveLogo = () => {
        setLogoFile(null);
        setLogoPreview(null);
        if (logoInputRef.current) logoInputRef.current.value = '';
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // Thêm tag kỹ năng
    const handleAddTag = (e) => {
        if (e.key === 'Enter' || e.type === 'click') {
            e.preventDefault();
            const val = tagInput.trim().replace(/^#/, '');
            if (val && !formData.skills_tags.includes(val)) {
                setFormData(prev => ({
                    ...prev,
                    skills_tags: [...prev.skills_tags, val]
                }));
            }
            setTagInput('');
        }
    };

    // Xóa tag kỹ năng
    const handleRemoveTag = (tagToRemove) => {
        setFormData(prev => ({
            ...prev,
            skills_tags: prev.skills_tags.filter(t => t !== tagToRemove)
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.industry) {
            addToast('Vui lòng chọn Lĩnh vực / Ngành nghề cho tin tuyển dụng!', 'error');
            return;
        }
        if (!formData.location) {
            addToast('Vui lòng chọn Địa điểm làm việc!', 'error');
            return;
        }

        setSubmitting(true);
        const token = localStorage.getItem('token');

        try {
            // Upload logo trước nếu có ảnh mới
            if (logoFile) {
                setUploadingLogo(true);
                const logoFormData = new FormData();
                logoFormData.append('logo', logoFile);
                const logoRes = await fetch('http://localhost:5000/api/jobs/upload-logo', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` },
                    body: logoFormData
                });
                setUploadingLogo(false);
                if (!logoRes.ok) {
                    const errData = await logoRes.json();
                    throw new Error(errData.error || 'Lỗi upload logo');
                }
            }

            const res = await fetch('http://localhost:5000/api/jobs', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...formData,
                    salary_min: formData.salary_min ? Number(formData.salary_min) : null,
                    salary_max: formData.salary_max ? Number(formData.salary_max) : null
                })
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || data.message || 'Lỗi khi tạo tin tuyển dụng');
            }

            addToast('Đăng tin tuyển dụng thành công!', 'success');
            navigate('/employer/jobs');
        } catch (err) {
            console.error(err);
            addToast(err.message || 'Đăng tin thất bại', 'error');
        } finally {
            setSubmitting(false);
            setUploadingLogo(false);
        }
    };

    return (
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
            <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => navigate('/employer/jobs')}
                style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
                <ArrowLeft size={16} /> Quay lại danh sách
            </button>

            <div className="card">
                <h2 style={{ marginBottom: '20px' }}>Đăng tin tuyển dụng mới</h2>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                    {/* === LOGO CÔNG TY === */}
                    <div style={{
                        padding: '20px',
                        background: 'linear-gradient(135deg, #f0f4ff 0%, #faf5ff 100%)',
                        borderRadius: '12px',
                        border: '1px solid #e0e7ff',
                    }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '14px', color: '#1e293b', fontSize: '15px' }}>
                            <ImagePlus size={18} color="#6366f1" />
                            Logo công ty tuyển dụng
                        </label>

                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '20px', flexWrap: 'wrap' }}>
                            {/* Preview ảnh */}
                            <div style={{
                                width: 110,
                                height: 110,
                                borderRadius: '14px',
                                border: '2px dashed #a5b4fc',
                                background: logoPreview ? '#fff' : '#ede9fe',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                overflow: 'hidden',
                                flexShrink: 0,
                                position: 'relative',
                                transition: 'all 0.2s'
                            }}>
                                {logoPreview ? (
                                    <>
                                        <img
                                            src={logoPreview}
                                            alt="Logo preview"
                                            style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '6px' }}
                                        />
                                        <button
                                            type="button"
                                            onClick={handleRemoveLogo}
                                            style={{
                                                position: 'absolute',
                                                top: 4,
                                                right: 4,
                                                width: 22,
                                                height: 22,
                                                borderRadius: '50%',
                                                background: '#ef4444',
                                                color: '#fff',
                                                border: 'none',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                padding: 0,
                                                boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                                            }}
                                        >
                                            <X size={13} />
                                        </button>
                                    </>
                                ) : (
                                    <Building2 size={36} color="#a78bfa" />
                                )}
                            </div>

                            {/* Nút upload và hướng dẫn */}
                            <div style={{ flex: 1, minWidth: 200 }}>
                                <input
                                    ref={logoInputRef}
                                    type="file"
                                    id="company-logo-input"
                                    accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/svg+xml"
                                    style={{ display: 'none' }}
                                    onChange={handleLogoChange}
                                />
                                <button
                                    type="button"
                                    onClick={() => logoInputRef.current?.click()}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        padding: '10px 18px',
                                        background: '#6366f1',
                                        color: '#fff',
                                        border: 'none',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontWeight: 600,
                                        fontSize: '14px',
                                        marginBottom: '10px',
                                        transition: 'background 0.2s',
                                        boxShadow: '0 2px 8px rgba(99,102,241,0.3)'
                                    }}
                                    onMouseEnter={e => e.currentTarget.style.background = '#4f46e5'}
                                    onMouseLeave={e => e.currentTarget.style.background = '#6366f1'}
                                >
                                    <ImagePlus size={16} />
                                    {logoPreview ? 'Thay ảnh khác' : 'Chọn ảnh logo'}
                                </button>

                                {logoFile && (
                                    <p style={{ fontSize: '13px', color: '#6366f1', fontWeight: 600, marginBottom: '6px' }}>
                                        ✔ {logoFile.name} ({(logoFile.size / 1024).toFixed(1)} KB)
                                    </p>
                                )}

                                <p style={{ fontSize: '12px', color: '#94a3b8', lineHeight: 1.6, margin: 0 }}>
                                    • Định dạng: JPG, PNG, GIF, WEBP, SVG<br />
                                    • Dung lượng tối đa: <strong>5MB</strong><br />
                                    • Logo sẽ hiển thị trên tất cả tin tuyển dụng của bạn
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Tiêu đề công việc */}
                    <div>
                        <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Tiêu đề công việc *</label>
                        <input
                            type="text"
                            name="title"
                            required
                            placeholder="VD: Senior React Developer"
                            className="form-input"
                            value={formData.title}
                            onChange={handleChange}
                            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                        />
                    </div>

                    {/* KHỐI LĨNH VỰC NGÀNH NGHỀ & TAGS ĐỂ ĐỀ XUẤT CHO ỨNG VIÊN */}
                    <div style={{
                        padding: '16px',
                        background: '#f8fafc',
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '14px'
                    }}>
                        <div>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, marginBottom: '6px', color: '#1e293b' }}>
                                <Tag size={16} color="#2563eb" /> Lĩnh vực / Ngành nghề chính *
                            </label>
                            <select
                                name="industry"
                                required
                                className="form-input"
                                value={formData.industry}
                                onChange={handleChange}
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff' }}
                            >
                                <option value="">-- Chọn lĩnh vực để ghép nối đúng ứng viên --</option>
                                {INDUSTRIES.map(ind => (
                                    <option key={ind} value={ind}>{ind}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px', color: '#1e293b' }}>
                                Tags kỹ năng yêu cầu (Nhấn Enter hoặc bấm Thêm)
                            </label>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <input
                                    type="text"
                                    placeholder="VD: React, Node.js, Figma, SEO..."
                                    className="form-input"
                                    value={tagInput}
                                    onChange={(e) => setTagInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddTag(e)}
                                    style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff' }}
                                />
                                <button
                                    type="button"
                                    className="btn btn-outline"
                                    onClick={handleAddTag}
                                    style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}
                                >
                                    <Plus size={15} /> Thêm tag
                                </button>
                            </div>

                            {formData.skills_tags.length > 0 && (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
                                    {formData.skills_tags.map((tag, idx) => (
                                        <span
                                            key={idx}
                                            className="badge badge-blue"
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '6px',
                                                padding: '5px 10px',
                                                fontSize: '12px',
                                                background: '#dbeafe',
                                                color: '#1d4ed8',
                                                borderRadius: '20px'
                                            }}
                                        >
                                            #{tag}
                                            <span
                                                onClick={() => handleRemoveTag(tag)}
                                                style={{ cursor: 'pointer', fontWeight: 700, fontSize: '14px', lineHeight: 1 }}
                                            >
                                                ×
                                            </span>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Địa điểm & Hạn nộp */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Địa điểm làm việc *</label>
                            <select
                                name="location"
                                required
                                className="form-input"
                                value={formData.location}
                                onChange={handleChange}
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff' }}
                            >
                                <option value="">-- Chọn tỉnh thành --</option>
                                {PROVINCES.map(prov => (
                                    <option key={prov} value={prov}>{prov}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Hạn nộp hồ sơ</label>
                            <input
                                type="date"
                                name="expires_at"
                                className="form-input"
                                value={formData.expires_at}
                                onChange={handleChange}
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            />
                        </div>
                    </div>

                    {/* Mức lương */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Lương tối thiểu</label>
                            <input
                                type="number"
                                name="salary_min"
                                placeholder="VD: 15000000"
                                className="form-input"
                                value={formData.salary_min}
                                onChange={handleChange}
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            />
                        </div>

                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Lương tối đa</label>
                            <input
                                type="number"
                                name="salary_max"
                                placeholder="VD: 25000000"
                                className="form-input"
                                value={formData.salary_max}
                                onChange={handleChange}
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            />
                        </div>

                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Đơn vị tiền tệ</label>
                            <select
                                name="salary_currency"
                                className="form-input"
                                value={formData.salary_currency}
                                onChange={handleChange}
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            >
                                <option value="VND">VND</option>
                                <option value="USD">USD</option>
                            </select>
                        </div>
                    </div>

                    {/* Hình thức & Cấp bậc */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Hình thức làm việc</label>
                            <select
                                name="employment_type"
                                className="form-input"
                                value={formData.employment_type}
                                onChange={handleChange}
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            >
                                <option value="full_time">Toàn thời gian</option>
                                <option value="part_time">Bán thời gian</option>
                                <option value="contract">Hợp đồng</option>
                                <option value="internship">Thực tập</option>
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Cấp bậc kinh nghiệm</label>
                            <select
                                name="experience_level"
                                className="form-input"
                                value={formData.experience_level}
                                onChange={handleChange}
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            >
                                <option value="intern">Thực tập sinh</option>
                                <option value="fresher">Fresher</option>
                                <option value="junior">Junior</option>
                                <option value="mid">Mid-level</option>
                                <option value="senior">Senior</option>
                                <option value="lead">Trưởng nhóm</option>
                            </select>
                        </div>
                    </div>

                    {/* Mô tả & Yêu cầu */}
                    <div>
                        <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Mô tả công việc</label>
                        <textarea
                            name="description"
                            rows={4}
                            placeholder="Chi tiết công việc..."
                            className="form-input"
                            value={formData.description}
                            onChange={handleChange}
                            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                        />
                    </div>

                    <div>
                        <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Yêu cầu ứng viên</label>
                        <textarea
                            name="requirements"
                            rows={3}
                            placeholder="Kỹ năng, kinh nghiệm cần có..."
                            className="form-input"
                            value={formData.requirements}
                            onChange={handleChange}
                            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                        />
                    </div>

                    {/* Nút hành động */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                        <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => navigate('/employer/jobs')}
                            disabled={submitting}
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={submitting}
                            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                        >
                            {submitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                            {uploadingLogo ? 'Đang upload logo...' : submitting ? 'Đang lưu...' : 'Đăng tin'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}