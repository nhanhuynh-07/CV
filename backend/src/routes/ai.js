const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

// Model AI nhanh và ổn định
const AI_MODEL = 'gemini-3.5-flash-lite';
const AI_TIMEOUT = 60000; // 60 giây

// ======================== HELPER ========================
// Gọi Gemini API với timeout và retry khi gặp lỗi tạm (503, 429...)
function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('AI timeout - vui lòng thử lại')), ms))
  ]);
}

async function callGeminiWithRetry(model, prompt, maxRetries = 2) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const result = await withTimeout(model.generateContent(prompt), AI_TIMEOUT);
      return result.response.text();
    } catch (err) {
      const msg = err.message || '';
      const isRetryable = msg.includes('503') || msg.includes('429') || msg.includes('high demand') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('timeout');
      if (isRetryable && i < maxRetries - 1) {
        console.log(`AI retry ${i + 1}/${maxRetries} sau ${(i + 1) * 2}s...`);
        await new Promise(r => setTimeout(r, (i + 1) * 2000));
        continue;
      }
      throw err;
    }
  }
}

// Trích xuất JSON hợp lệ từ response AI (có thể chứa markdown thừa)
function extractJSON(text) {
  // Bỏ markdown code block nếu có
  let cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();

  // Thử parse trực tiếp
  try { return JSON.parse(cleaned); } catch (_) {}

  // Tìm mảng JSON [...] hoặc object {...}
  const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
  if (arrayMatch) {
    try { return JSON.parse(arrayMatch[0]); } catch (_) {}
  }
  const objectMatch = cleaned.match(/\{[\s\S]*\}/);
  if (objectMatch) {
    try { return JSON.parse(objectMatch[0]); } catch (_) {}
  }

  throw new SyntaxError('Không thể parse JSON từ AI response');
}

// ======================== SMART MATCH ========================
router.post('/smart-match', async (req, res) => {
  try {
    const { candidateSkills } = req.body;

    const jobsRes = await pool.query(`
      SELECT j.id, j.title, j.location, j.salary_min, j.salary_max,
             j.requirements, j.skills_tags,
             e.company_name
      FROM jobs j
      JOIN employers e ON j.employer_id = e.id
      WHERE j.status = 'active'
      ORDER BY j.created_at DESC
      LIMIT 5
    `);
    const jobs = jobsRes.rows;

    if (jobs.length === 0) {
      return res.json([]);
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: AI_MODEL });

    const prompt = `
      Tôi là một ứng viên có các kỹ năng: ${candidateSkills || 'Chưa cập nhật'}.
      Dưới đây là danh sách công việc:
      ${JSON.stringify(jobs)}

      Hãy phân tích độ phù hợp của tôi với từng công việc.
      BẮT BUỘC TRẢ VỀ CHỈ MỘT MẢNG JSON HỢP LỆ (KHÔNG có markdown, KHÔNG có text thừa), theo cấu trúc:
      [
        {
          "id": <id_công_việc>,
          "matchScore": <điểm_phù_hợp_từ_0_đến_100>,
          "matchedSkills": ["kỹ_năng_trùng_1"],
          "missingSkills": ["kỹ_năng_thiếu_1"]
        }
      ]
    `;

    const text = await callGeminiWithRetry(model, prompt);
    const aiAnalysis = extractJSON(text);

    if (!Array.isArray(aiAnalysis)) {
      throw new Error('AI không trả về mảng');
    }

    const finalResults = aiAnalysis.map(aiJob => {
      const jobDetail = jobs.find(j => j.id === aiJob.id);
      if (!jobDetail) return null;
      return {
        ...jobDetail,
        company: jobDetail.company_name,
        salary: jobDetail.salary_min
          ? `${(jobDetail.salary_min / 1000000).toFixed(0)} - ${(jobDetail.salary_max / 1000000).toFixed(0)} tr VNĐ`
          : 'Thương lượng',
        matchScore: aiJob.matchScore,
        matchedSkills: aiJob.matchedSkills || [],
        missingSkills: aiJob.missingSkills || []
      };
    }).filter(Boolean);

    finalResults.sort((a, b) => b.matchScore - a.matchScore);
    res.json(finalResults);

  } catch (error) {
    console.error('Lỗi Smart Match:', error.message);
    const msg = error.message || '';
    if (msg.includes('timeout')) {
      return res.status(504).json({ error: 'AI xử lý quá lâu. Vui lòng thử lại.' });
    }
    res.status(500).json({ error: 'Lỗi phân tích AI: ' + (msg.includes('503') ? 'Server AI đang quá tải.' : 'Vui lòng thử lại.') });
  }
});

// ======================== SUGGEST ========================
router.post('/suggest', async (req, res) => {
  try {
    const { skills, industry } = req.body;

    if (!skills) {
      return res.status(400).json({ error: 'Vui lòng cung cấp kỹ năng để gợi ý.' });
    }

    let queryText = `
      SELECT j.id, j.title, j.location, j.salary_min, j.salary_max,
             j.requirements, j.skills_tags, j.industry,
             e.company_name
      FROM jobs j
      JOIN employers e ON j.employer_id = e.id
      WHERE j.status = 'active'
    `;
    const queryParams = [];

    if (industry && industry !== 'all') {
      queryParams.push(industry);
      queryText += ` AND j.industry = $${queryParams.length}`;
    }

    queryText += ` ORDER BY j.created_at DESC LIMIT 10`;

    const jobsRes = await pool.query(queryText, queryParams);
    const jobs = jobsRes.rows;

    if (jobs.length === 0) {
      return res.json({ suggestion: 'Hiện chưa có tin tuyển dụng phù hợp với bộ lọc của bạn.' });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: AI_MODEL });

    const jobList = jobs.map((j, i) => {
      const reqs = j.requirements || (j.skills_tags && j.skills_tags.join(', ')) || 'Không rõ';
      return (i + 1) + '. [' + j.title + '] tại ' + j.company_name + ' - ' + j.location + '. Yêu cầu: ' + reqs;
    }).join('\n');

    const industryLine = industry ? 'Họ quan tâm đến ngành: ' + industry + '.' : '';

    const prompt = 'Bạn là chuyên gia tư vấn nghề nghiệp. Ứng viên có kỹ năng: ' + skills + '.\n' +
      industryLine + '\n\n' +
      'Dưới đây là danh sách tin tuyển dụng đang mở:\n' + jobList + '\n\n' +
      'Hãy viết một đoạn tư vấn ngắn gọn (3-5 câu, tiếng Việt) giúp ứng viên hiểu:\n' +
      '- Họ phù hợp với vị trí nào nhất và vì sao\n' +
      '- Kỹ năng nào họ nên phát triển thêm\n' +
      'Chỉ trả về đoạn văn tư vấn, không thêm tiêu đề hay định dạng markdown.';

    const suggestion = (await callGeminiWithRetry(model, prompt)).trim();

    res.json({ suggestion });

  } catch (error) {
    console.error('Lỗi AI Suggest:', error.message);
    const msg = error.message || '';
    if (msg.includes('timeout')) {
      return res.status(504).json({ error: 'AI xử lý quá lâu. Vui lòng thử lại.' });
    }
    res.status(500).json({ error: 'Lỗi tạo gợi ý AI: ' + (msg.includes('503') ? 'Server AI đang quá tải.' : 'Vui lòng thử lại.') });
  }
});

// ======================== REVIEW CV ========================
router.post('/review-cv', authenticate, async (req, res) => {
  try {
    const { cv_content, target_job } = req.body;

    if (!cv_content || !cv_content.trim()) {
      return res.status(400).json({ error: 'Vui lòng cung cấp nội dung CV để phân tích.' });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: AI_MODEL });

    const targetLine = target_job
      ? 'Ứng viên đang muốn ứng tuyển vào vị trí: "' + target_job + '". Hãy đánh giá CV theo hướng phù hợp với vị trí này.'
      : 'Hãy đánh giá CV một cách tổng quan.';

    const prompt = 'Bạn là chuyên gia tuyển dụng và tư vấn nghề nghiệp hàng đầu Việt Nam với hơn 15 năm kinh nghiệm.\n\n' +
      'Dưới đây là nội dung CV của ứng viên:\n---\n' + cv_content + '\n---\n\n' +
      targetLine + '\n\n' +
      'Hãy phân tích CV này và TRẢ VỀ CHỈ MỘT JSON HỢP LỆ (KHÔNG có markdown, KHÔNG có text thừa) theo cấu trúc chính xác sau:\n' +
      '{\n' +
      '  "score": <điểm_từ_0_đến_100>,\n' +
      '  "strengths": "<các điểm mạnh của CV, mỗi điểm trên 1 dòng, dùng dấu • đầu dòng>",\n' +
      '  "weaknesses": "<các điểm yếu/cần cải thiện, mỗi điểm trên 1 dòng, dùng dấu • đầu dòng>",\n' +
      '  "suggestions": "<các đề xuất cụ thể để cải thiện CV, mỗi đề xuất trên 1 dòng, dùng dấu • đầu dòng>",\n' +
      '  "recommended_positions": "<3-5 vị trí công việc phù hợp nhất với ứng viên, mỗi vị trí trên 1 dòng kèm lý do ngắn>"\n' +
      '}\n\n' +
      'Lưu ý:\n' +
      '- Điểm score phải thực tế, không nên quá dễ dãi\n' +
      '- CV thiếu kinh nghiệm hoặc kỹ năng thì điểm thấp (40-60)\n' +
      '- CV đầy đủ, có kinh nghiệm rõ ràng thì 60-80\n' +
      '- CV xuất sắc, nhiều thành tích nổi bật thì 80-100\n' +
      '- Viết bằng tiếng Việt, ngắn gọn, dễ hiểu\n' +
      '- Chỉ trả về JSON, không thêm bất kỳ text nào khác';

    const text = await callGeminiWithRetry(model, prompt);

    const aiResult = extractJSON(text);

    res.json({
      score: Math.min(100, Math.max(0, Number(aiResult.score) || 50)),
      strengths: aiResult.strengths || 'Không có dữ liệu',
      weaknesses: aiResult.weaknesses || 'Không có dữ liệu',
      suggestions: aiResult.suggestions || 'Không có dữ liệu',
      recommended_positions: aiResult.recommended_positions || 'Không có dữ liệu'
    });

  } catch (error) {
    console.error('Lỗi AI Review CV:', error.message);
    const msg = error.message || '';

    if (error instanceof SyntaxError) {
      return res.status(500).json({ error: 'AI trả về dữ liệu không hợp lệ. Vui lòng thử lại.' });
    }
    if (msg.includes('timeout')) {
      return res.status(504).json({ error: 'AI xử lý quá lâu. Vui lòng thử lại.' });
    }

    res.status(500).json({ error: 'Lỗi phân tích CV: ' + (msg.includes('503') ? 'Server AI đang quá tải.' : 'Vui lòng thử lại.') });
  }
});

module.exports = router;
