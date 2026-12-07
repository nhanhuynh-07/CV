import { useState, useEffect } from 'react';
import {
  Brain, CheckCircle2, Loader2, FileText, Sparkles, Target,
  AlertTriangle, Award, Lightbulb, RefreshCw
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { resumesApi } from '../../utils/api';
import { useFetch } from '../../utils/useFetch';

export default function AiMatching() {
  const { addToast } = useApp();
  const { data: resumes, loading: resumesLoading } = useFetch(() => resumesApi.getAll());
  const [selectedResumeId, setSelectedResumeId] = useState(null);
  const [resumeData, setResumeData] = useState(null);
  const [loadingResume, setLoadingResume] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [targetJob, setTargetJob] = useState('');

  // Chọn CV đầu tiên (primary) khi load
  useEffect(() => {
    if (resumes?.length > 0 && !selectedResumeId) {
      const primary = resumes.find(r => r.is_primary) || resumes[0];
      setSelectedResumeId(primary.id);
    }
  }, [resumes, selectedResumeId]);

  // Load chi tiết CV khi chọn
  useEffect(() => {
    if (!selectedResumeId) return;
    const loadResume = async () => {
      setLoadingResume(true);
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`http://localhost:5000/api/resumes/${selectedResumeId}/detail`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) {
          setResumeData(data);
        } else {
          throw new Error(data.error || 'Không thể tải CV');
        }
      } catch (err) {
        addToast('Lỗi: ' + err.message, 'error');
        setResumeData(null);
      } finally {
        setLoadingResume(false);
      }
    };
    loadResume();
  }, [selectedResumeId, addToast]);

  const handleAnalyzeCV = async () => {
    if (!resumeData) {
      return addToast('Vui lòng chọn CV để phân tích', 'error');
    }

    setAiLoading(true);
    setAiResult(null);
    try {
      const cvContent = buildCvText(resumeData);

      const res = await fetch('http://localhost:5000/api/ai/review-cv', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          cv_content: cvContent,
          target_job: targetJob || undefined
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setAiResult(data);
    } catch (err) {
      addToast('Lỗi AI: ' + err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const buildCvText = (data) => {
    const r = data.resume || {};
    let text = `Tên: ${r.full_name || 'N/A'}\nEmail: ${r.email || 'N/A'}\nTiêu đề CV: ${r.title || 'N/A'}\n`;
    text += `Lĩnh vực: ${r.industry || 'Chưa cập nhật'}\n`;
    if (r.skills_tags?.length) text += `Tags kỹ năng: ${r.skills_tags.join(', ')}\n`;

    if (data.experiences?.length > 0) {
      text += `\n--- KINH NGHIỆM LÀM VIỆC ---\n`;
      data.experiences.forEach(exp => {
        text += `• ${exp.position} tại ${exp.company_name}`;
        if (exp.location) text += ` (${exp.location})`;
        text += ` | ${exp.start_date || '?'} → ${exp.is_current ? 'Hiện tại' : (exp.end_date || '?')}`;
        if (exp.description) text += `\n  Mô tả: ${exp.description}`;
        text += '\n';
      });
    }

    if (data.educations?.length > 0) {
      text += `\n--- HỌC VẤN ---\n`;
      data.educations.forEach(edu => {
        text += `• ${edu.school_name} - ${edu.degree || ''} ${edu.field_of_study || ''}`;
        if (edu.gpa) text += ` (GPA: ${edu.gpa})`;
        text += '\n';
      });
    }

    if (r.skills?.length > 0) {
      text += `\n--- KỸ NĂNG ---\n`;
      r.skills.forEach(s => {
        text += `• ${s.name} (${s.level})\n`;
      });
    }

    return text;
  };

  const selectedResume = resumes?.find(r => r.id === selectedResumeId);

  return (
    <div style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto' }}>
      {/* Header Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #eff6ff, #f5f3ff, #faf5ff)',
        borderRadius: '16px', padding: '24px', marginBottom: '24px',
        display: 'flex', alignItems: 'center', gap: '16px',
        border: '1px solid #e2e8f0'
      }}>
        <div style={{
          width: '56px', height: '56px', borderRadius: '16px',
          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)', flexShrink: 0
        }}>
          <Brain color="white" size={28} />
        </div>
        <div style={{ flex: 1 }}>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', margin: '0 0 4px 0' }}>
            AI Tư vấn CV
          </h2>
          <p style={{ color: '#64748b', fontSize: '14px', margin: 0 }}>
            Phân tích CV và nhận đánh giá chi tiết từ trí tuệ nhân tạo để cải thiện hồ sơ của bạn.
          </p>
        </div>
      </div>

      {/* Chọn CV */}
      <div style={{
        background: 'white', padding: '20px', borderRadius: '16px',
        border: '1px solid #e2e8f0', marginBottom: '20px'
      }}>
        <label style={{ display: 'block', fontWeight: 600, fontSize: '14px', marginBottom: '10px', color: '#334155' }}>
          📄 Chọn CV để AI phân tích
        </label>
        {resumesLoading ? (
          <div style={{ color: '#94a3b8', fontSize: '14px' }}>Đang tải danh sách CV...</div>
        ) : !resumes || resumes.length === 0 ? (
          <div style={{
            padding: '20px', background: '#fef2f2', borderRadius: '12px',
            border: '1px solid #fecaca', color: '#dc2626', fontSize: '14px', textAlign: 'center'
          }}>
            ⚠️ Bạn chưa có CV nào. Hãy tạo CV trước tại mục <strong>Hồ sơ CV</strong> để AI có thể phân tích.
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {resumes.map(r => (
              <button
                key={r.id}
                onClick={() => setSelectedResumeId(r.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '8px',
                  padding: '10px 16px', borderRadius: '10px',
                  border: selectedResumeId === r.id ? '2px solid #6366f1' : '1.5px solid #e2e8f0',
                  background: selectedResumeId === r.id ? '#eff6ff' : 'white',
                  cursor: 'pointer', fontSize: '13px', fontWeight: 500,
                  color: selectedResumeId === r.id ? '#4338ca' : '#475569',
                  transition: 'all 0.15s ease'
                }}
              >
                <FileText size={14} />
                {r.title}
                {r.is_primary && <span style={{ background: '#dbeafe', color: '#2563eb', padding: '1px 6px', borderRadius: '6px', fontSize: '10px', fontWeight: 600 }}>Chính</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Loading CV */}
      {loadingResume && (
        <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
          <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
          <span style={{ marginLeft: 8 }}>Đang tải thông tin CV...</span>
        </div>
      )}

      {/* Tóm tắt CV + Nút phân tích */}
      {resumeData && !loadingResume && (
        <div style={{
          background: 'white', padding: '20px', borderRadius: '16px',
          border: '1px solid #e2e8f0', marginBottom: '20px'
        }}>
          <h4 style={{ margin: '0 0 12px 0', fontSize: '15px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Award size={18} style={{ color: '#6366f1' }} /> Tóm tắt CV: {resumeData.resume?.title}
          </h4>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '16px' }}>
            <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
              <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px' }}>Kinh nghiệm</div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a' }}>{resumeData.experiences?.length || 0}</div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>vị trí đã làm</div>
            </div>
            <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
              <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px' }}>Học vấn</div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a' }}>{resumeData.educations?.length || 0}</div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>bằng cấp</div>
            </div>
            <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
              <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px' }}>Kỹ năng</div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a' }}>{resumeData.resume?.skills?.length || resumeData.resume?.skills_tags?.length || 0}</div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>kỹ năng</div>
            </div>
          </div>

          {/* Lĩnh vực + Tags */}
          {(resumeData.resume?.industry || resumeData.resume?.skills_tags?.length > 0) && (
            <div style={{ marginBottom: '16px' }}>
              {resumeData.resume?.industry && (
                <div style={{ fontSize: '13px', color: '#475569', marginBottom: '6px' }}>
                  <strong>Lĩnh vực:</strong> <span style={{ color: '#6366f1' }}>{resumeData.resume.industry}</span>
                </div>
              )}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {resumeData.resume?.skills_tags?.map((tag, idx) => (
                  <span key={idx} style={{
                    padding: '3px 8px', borderRadius: '12px', background: '#eff6ff',
                    color: '#3b82f6', fontSize: '11px', fontWeight: 500, border: '1px solid #bfdbfe'
                  }}>
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Mục tiêu nghề nghiệp */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px', color: '#334155' }}>
              🎯 Vị trí bạn muốn ứng tuyển <span style={{ color: '#94a3b8', fontWeight: 400 }}>(không bắt buộc)</span>
            </label>
            <input
              type="text"
              placeholder="VD: Senior React Developer, Marketing Manager..."
              value={targetJob}
              onChange={e => setTargetJob(e.target.value)}
              style={{
                width: '100%', padding: '10px 14px', borderRadius: '10px',
                border: '1.5px solid #e2e8f0', fontSize: '14px', outline: 'none',
                boxSizing: 'border-box', transition: 'border-color 0.15s'
              }}
              onFocus={e => e.target.style.borderColor = '#6366f1'}
              onBlur={e => e.target.style.borderColor = '#e2e8f0'}
            />
          </div>

          <button
            onClick={handleAnalyzeCV}
            disabled={aiLoading}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              background: aiLoading ? '#94a3b8' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              color: 'white', border: 'none', padding: '12px 28px', borderRadius: '12px',
              fontWeight: 600, cursor: aiLoading ? 'not-allowed' : 'pointer', fontSize: '15px',
              boxShadow: aiLoading ? 'none' : '0 4px 16px rgba(99,102,241,0.3)',
              transition: 'all 0.2s'
            }}
          >
            {aiLoading
              ? <><Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> AI đang phân tích CV...</>
              : <><Sparkles size={18} /> Phân tích CV ngay</>}
          </button>
        </div>
      )}

      {/* Kết quả AI Tư vấn CV */}
      {aiResult && (
        <div style={{
          background: 'white', borderRadius: '16px',
          border: '1px solid #e2e8f0', overflow: 'hidden',
          animation: 'fadeIn 0.3s ease'
        }}>
          {/* Header kết quả */}
          <div style={{
            background: 'linear-gradient(135deg, #eff6ff, #f5f3ff)',
            padding: '20px 24px', borderBottom: '1px solid #e2e8f0',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '44px', height: '44px', borderRadius: '12px',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(99,102,241,0.3)'
              }}>
                <Brain color="white" size={22} />
              </div>
              <div>
                <h3 style={{ margin: '0 0 2px 0', fontSize: '16px', color: '#1e1b4b' }}>Kết quả phân tích CV</h3>
                <p style={{ margin: 0, fontSize: '12px', color: '#6b7280' }}>
                  Được phân tích bởi AI {targetJob && `• Mục tiêu: ${targetJob}`}
                </p>
              </div>
            </div>
            <button
              onClick={handleAnalyzeCV}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                background: 'none', border: '1px solid #c7d2fe', borderRadius: '8px',
                padding: '6px 14px', color: '#6366f1', cursor: 'pointer', fontSize: '13px', fontWeight: 500
              }}
            >
              <RefreshCw size={14} /> Phân tích lại
            </button>
          </div>

          {/* Nội dung kết quả */}
          <div style={{ padding: '24px' }}>
            {/* Điểm đánh giá tổng thể */}
            {aiResult.score != null && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '20px',
                padding: '20px', background: '#f8fafc', borderRadius: '14px',
                border: '1px solid #f1f5f9', marginBottom: '24px'
              }}>
                <div style={{
                  width: 80, height: 80, borderRadius: '50%',
                  background: `conic-gradient(${aiResult.score >= 80 ? '#10b981' : aiResult.score >= 60 ? '#3b82f6' : '#f59e0b'} ${aiResult.score * 3.6}deg, #f1f5f9 0deg)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                }}>
                  <div style={{
                    width: 64, height: 64, borderRadius: '50%', background: 'white',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '22px', fontWeight: 800,
                    color: aiResult.score >= 80 ? '#10b981' : aiResult.score >= 60 ? '#3b82f6' : '#f59e0b'
                  }}>
                    {aiResult.score}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Điểm CV: {aiResult.score}/100
                  </div>
                  <div style={{ fontSize: '14px', color: '#64748b' }}>
                    {aiResult.score >= 80 ? '🌟 CV rất tốt! Bạn có lợi thế cạnh tranh cao.' :
                     aiResult.score >= 60 ? '👍 CV khá tốt. Còn một số điểm có thể cải thiện.' :
                     '⚡ CV cần cải thiện thêm để tăng cơ hội được tuyển.'}
                  </div>
                </div>
              </div>
            )}

            {/* Điểm mạnh */}
            {aiResult.strengths && (
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '0 0 12px 0', fontSize: '15px', color: '#065f46' }}>
                  <CheckCircle2 size={18} style={{ color: '#10b981' }} /> Điểm mạnh
                </h4>
                <div style={{
                  padding: '16px', background: '#f0fdf4', borderRadius: '12px',
                  border: '1px solid #bbf7d0', whiteSpace: 'pre-line',
                  fontSize: '14px', lineHeight: 1.7, color: '#166534'
                }}>
                  {aiResult.strengths}
                </div>
              </div>
            )}

            {/* Điểm cần cải thiện */}
            {aiResult.weaknesses && (
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '0 0 12px 0', fontSize: '15px', color: '#92400e' }}>
                  <AlertTriangle size={18} style={{ color: '#f59e0b' }} /> Điểm cần cải thiện
                </h4>
                <div style={{
                  padding: '16px', background: '#fffbeb', borderRadius: '12px',
                  border: '1px solid #fde68a', whiteSpace: 'pre-line',
                  fontSize: '14px', lineHeight: 1.7, color: '#78350f'
                }}>
                  {aiResult.weaknesses}
                </div>
              </div>
            )}

            {/* Đề xuất cải thiện */}
            {aiResult.suggestions && (
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '0 0 12px 0', fontSize: '15px', color: '#1e40af' }}>
                  <Lightbulb size={18} style={{ color: '#3b82f6' }} /> Đề xuất cải thiện
                </h4>
                <div style={{
                  padding: '16px', background: '#eff6ff', borderRadius: '12px',
                  border: '1px solid #bfdbfe', whiteSpace: 'pre-line',
                  fontSize: '14px', lineHeight: 1.7, color: '#1e3a5f'
                }}>
                  {aiResult.suggestions}
                </div>
              </div>
            )}

            {/* Gợi ý vị trí phù hợp */}
            {aiResult.recommended_positions && (
              <div>
                <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '0 0 12px 0', fontSize: '15px', color: '#6b21a8' }}>
                  <Target size={18} style={{ color: '#8b5cf6' }} /> Vị trí phù hợp với bạn
                </h4>
                <div style={{
                  padding: '16px', background: '#faf5ff', borderRadius: '12px',
                  border: '1px solid #e9d5ff', whiteSpace: 'pre-line',
                  fontSize: '14px', lineHeight: 1.7, color: '#581c87'
                }}>
                  {aiResult.recommended_positions}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
