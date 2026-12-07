import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Loader2, Tag, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';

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

const PROVINCES = [
    'TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Cần Thơ', 'Trà Vinh',
    'Bình Dương', 'Đồng Nai', 'Bà Rịa - Vũng Tàu', 'Long An',
    'Tiền Giang', 'Lâm Đồng', 'Khánh Hòa', 'Hải Phòng'
];

export default function EditJob() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { addToast } = useApp();

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [tagInput, setTagInput] = useState('');

    const [formData, setFormData] = useState({
        title: '',
        industry: '',
        skills_tags: [],
        location: '',
        salary_min: '',
        salary_max: '',
        salary_currency: 'VND',
        employment_type: 'full_time',
        experience_level: 'mid',
        description: '',
        requirements: '',
        benefits: '',
        expires_at: ''
    });

    useEffect(() => {
        const fetchJob = async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await fetch(`http://localhost:5000/api/jobs/${id}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();

                if (!res.ok) throw new Error(data.error || 'Không tải được dữ liệu tin tuyển dụng');

                // Format lại ngày tháng để hiển thị đúng trên thẻ input type="date"
                let formattedDate = '';
                if (data.expires_at) {
                    const dateObj = new Date(data.expires_at);
                    formattedDate = dateObj.toISOString().split('T')[0];
                }

                setFormData({
                    title: data.title || '',
                    industry: data.industry || '',
                    skills_tags: data.skills_tags || [],
                    location: data.location || '',
                    salary_min: data.salary_min || '',
                    salary_max: data.salary_max || '',
                    salary_currency: data.currency || 'VND',
                    employment_type: data.employment_type || data.job_type || 'full_time',
                    experience_level: data.experience_level || 'mid',
                    description: data.description || '',
                    requirements: data.requirements || '',
                    benefits: data.benefits || '',
                    expires_at: formattedDate
                });
            } catch (err) {
                console.error(err);
                addToast(err.message, 'error');
                navigate('/employer/jobs');
            } finally {
                setLoading(false);
            }
        };
        fetchJob();
    }, [id, navigate, addToast]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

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

    const handleRemoveTag = (tagToRemove) => {
        setFormData(prev => ({
            ...prev,
            skills_tags: prev.skills_tags.filter(t => t !== tagToRemove)
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        const token = localStorage.getItem('token');

        try {
            const res = await fetch(`http://localhost:5000/api/jobs/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...formData,
                    job_type: formData.employment_type, // Đảm bảo tương thích với DB
                    salary_min: formData.salary_min ? Number(formData.salary_min) : null,
                    salary_max: formData.salary_max ? Number(formData.salary_max) : null
                })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Lỗi khi cập nhật tin tuyển dụng');

            addToast('Cập nhật tin tuyển dụng thành công!', 'success');
            navigate('/employer/jobs');
        } catch (err) {
            console.error(err);
            addToast(err.message, 'error');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div style={{ textAlign: 'center', padding: '40px' }}>
                <Loader2 className="animate-spin" size={32} style={{ margin: '0 auto', color: '#2563eb' }} />
                <p style={{ marginTop: '10px', color: '#64748b' }}>Đang tải dữ liệu công việc...</p>
            </div>
        );
    }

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
                <h2 style={{ marginBottom: '20px' }}>Chỉnh sửa tin tuyển dụng</h2>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div>
                        <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Tiêu đề công việc *</label>
                        <input
                            type="text"
                            name="title"
                            required
                            className="form-input"
                            value={formData.title}
                            onChange={handleChange}
                            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                        />
                    </div>

                    <div style={{ padding: '16px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '14px' }}>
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
                                <option value="">-- Chọn lĩnh vực --</option>
                                {INDUSTRIES.map(ind => <option key={ind} value={ind}>{ind}</option>)}
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px', color: '#1e293b' }}>
                                Tags kỹ năng yêu cầu
                            </label>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <input
                                    type="text"
                                    placeholder="VD: React, Node.js..."
                                    className="form-input"
                                    value={tagInput}
                                    onChange={(e) => setTagInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddTag(e)}
                                    style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff' }}
                                />
                                <button type="button" className="btn btn-outline" onClick={handleAddTag} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <Plus size={15} /> Thêm tag
                                </button>
                            </div>

                            {formData.skills_tags.length > 0 && (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
                                    {formData.skills_tags.map((tag, idx) => (
                                        <span key={idx} className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '5px 10px', fontSize: '12px', background: '#dbeafe', color: '#1d4ed8', borderRadius: '20px' }}>
                                            #{tag}
                                            <span onClick={() => handleRemoveTag(tag)} style={{ cursor: 'pointer', fontWeight: 700 }}>×</span>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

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
                                {PROVINCES.map(prov => <option key={prov} value={prov}>{prov}</option>)}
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

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Lương tối thiểu</label>
                            <input type="number" name="salary_min" className="form-input" value={formData.salary_min} onChange={handleChange} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Lương tối đa</label>
                            <input type="number" name="salary_max" className="form-input" value={formData.salary_max} onChange={handleChange} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Đơn vị tiền tệ</label>
                            <select name="salary_currency" className="form-input" value={formData.salary_currency} onChange={handleChange} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                                <option value="VND">VND</option>
                                <option value="USD">USD</option>
                            </select>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Hình thức làm việc</label>
                            <select name="employment_type" className="form-input" value={formData.employment_type} onChange={handleChange} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                                <option value="full_time">Toàn thời gian</option>
                                <option value="part_time">Bán thời gian</option>
                                <option value="contract">Hợp đồng</option>
                                <option value="internship">Thực tập</option>
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Cấp bậc kinh nghiệm</label>
                            <select name="experience_level" className="form-input" value={formData.experience_level} onChange={handleChange} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                                <option value="intern">Thực tập sinh</option>
                                <option value="fresher">Fresher</option>
                                <option value="junior">Junior</option>
                                <option value="mid">Mid-level</option>
                                <option value="senior">Senior</option>
                                <option value="lead">Trưởng nhóm</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Mô tả công việc</label>
                        <textarea name="description" rows={4} className="form-input" value={formData.description} onChange={handleChange} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                    </div>

                    <div>
                        <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>Yêu cầu ứng viên</label>
                        <textarea name="requirements" rows={3} className="form-input" value={formData.requirements} onChange={handleChange} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                        <button type="button" className="btn btn-outline" onClick={() => navigate('/employer/jobs')} disabled={submitting}>Hủy</button>
                        <button type="submit" className="btn btn-primary" disabled={submitting} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {submitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                            {submitting ? 'Đang lưu...' : 'Cập nhật tin'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}