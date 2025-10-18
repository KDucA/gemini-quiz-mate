import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { content, count } = await req.json();
    
    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: 'Content is required and must be a non-empty string' }), 
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (!count || typeof count !== 'number' || count < 1 || count > 50) {
      return new Response(
        JSON.stringify({ error: 'Count must be a number between 1 and 50' }), 
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      console.error('LOVABLE_API_KEY is not configured');
      return new Response(
        JSON.stringify({ error: 'AI service not configured' }), 
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('Generating questions from content, count:', count);

    const systemPrompt = `Bạn là một giáo viên chuyên nghiệp. Nhiệm vụ: tạo câu hỏi trắc nghiệm chất lượng cao bằng tiếng Việt, văn phong trang trọng.

QUAN TRỌNG: Trả về JSON HỢP LỆ với định dạng CHÍNH XÁC như sau, không thêm bất kỳ ký tự nào ngoài JSON:
{
  "questions": [
    {
      "question": "Câu hỏi 1, ngắn gọn, đúng trọng tâm",
      "options": {
        "A": "Lựa chọn A",
        "B": "Lựa chọn B",
        "C": "Lựa chọn C",
        "D": "Lựa chọn D"
      },
      "correctAnswer": "A",
      "explanation": "1–2 câu giải thích ngắn, nêu vì sao đúng và tham chiếu trích dẫn.",
      "source_quote": "Trích dẫn NGUYÊN VĂN, chính xác từ đoạn văn bản cung cấp",
      "difficulty": 1,
      "concept_tags": ["từ khóa", "khái niệm" ]
    }
  ]
}

Yêu cầu nội dung:
- Tạo CHÍNH XÁC số câu hỏi được yêu cầu, mỗi câu 1 dòng, rõ ràng.
- 4 đáp án hợp lý; chỉ 1 đáp án đúng; không sao chép nguyên văn đáp án nhiễu từ trích dẫn.
- correctAnswer ∈ {"A","B","C","D"}.
- Mỗi câu phải kèm: explanation (1–2 câu), source_quote (đúng nguyên văn), difficulty ∈ {1: dễ, 2: trung bình, 3: khó}, concept_tags (≤5 thẻ).
- Đa dạng kiểu câu: định nghĩa, chi tiết, nguyên nhân–kết quả, số liệu/ngày tháng, từ vựng ngữ cảnh.
- Luôn dùng tiếng Việt chuẩn và không in thêm nội dung ngoài JSON.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Dựa trên nội dung bài học sau, hãy tạo ${count} câu hỏi trắc nghiệm theo đúng SCHEMA đã cho:\n\n${content}` }
        ],
        temperature: 0.2,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Đã vượt quá giới hạn số lần gọi API. Vui lòng thử lại sau.' }),
          {
            status: 429,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Cần nạp thêm credits. Vui lòng kiểm tra tài khoản.' }),
          {
            status: 402,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      return new Response(
        JSON.stringify({ error: 'Lỗi khi tạo câu hỏi. Vui lòng thử lại.' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;
    
    console.log('AI Response:', aiResponse);

    // Helpers
    const normalizeWhitespace = (s: string) => s.replace(/\s+/g, ' ').trim();
    const findQuoteOffset = (full: string, quote: string) => {
      if (!quote) return { start: -1, end: -1 };
      // Try exact match
      let start = full.indexOf(quote);
      if (start !== -1) return { start, end: start + quote.length };
      // Try whitespace-normalized match
      const fullNorm = normalizeWhitespace(full);
      const quoteNorm = normalizeWhitespace(quote);
      start = fullNorm.indexOf(quoteNorm);
      if (start !== -1) {
        // Unable to map back precise original indices; return -1 to indicate unknown
        return { start: -1, end: -1 };
      }
      return { start: -1, end: -1 };
    };

    // Parse JSON từ response
    let questionsData: any;
    try {
      // Tìm JSON trong response
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        questionsData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }

      // Validate structure
      if (!questionsData.questions || !Array.isArray(questionsData.questions)) {
        throw new Error('Invalid questions structure');
      }

      // Enforce count
      if (questionsData.questions.length !== count) {
        throw new Error(`Expected ${count} questions, received ${questionsData.questions.length}`);
      }

      // Validate each question and perform lightweight QC
      for (const q of questionsData.questions) {
        if (!q.question || !q.options || !q.correctAnswer) {
          throw new Error('Invalid question structure');
        }

        if (!['A', 'B', 'C', 'D'].includes(q.correctAnswer)) {
          throw new Error('Invalid correctAnswer value');
        }

        if (!q.options.A || !q.options.B || !q.options.C || !q.options.D) {
          throw new Error('Missing options');
        }

        // Ensure options are strings
        const values = [q.options.A, q.options.B, q.options.C, q.options.D];
        if (!values.every((v: unknown) => typeof v === 'string')) {
          throw new Error('Options must be strings');
        }

        // Deduplicate options
        const unique = new Set(values.map((v: string) => normalizeWhitespace(v).toLowerCase()));
        if (unique.size !== 4) {
          throw new Error('Duplicate answer options detected');
        }

        // Basic clue leakage guard: option shouldn't be a large substring of the question
        const questionNorm = normalizeWhitespace(q.question).toLowerCase();
        for (const v of values) {
          const optNorm = normalizeWhitespace(v).toLowerCase();
          if (optNorm.length >= 8 && questionNorm.includes(optNorm)) {
            throw new Error('Option overlaps excessively with question text');
          }
        }

        // Explanation and quote checks (optional but preferred)
        if (typeof q.explanation !== 'string' || q.explanation.trim().length === 0) {
          throw new Error('Missing explanation');
        }
        if (typeof q.source_quote !== 'string' || q.source_quote.trim().length === 0) {
          throw new Error('Missing source_quote');
        }

        // Difficulty normalization
        if (q.difficulty === undefined || q.difficulty === null) {
          q.difficulty = 2;
        } else {
          const d = Number(q.difficulty);
          q.difficulty = d >= 1 && d <= 3 ? d : 2;
        }

        // Ensure tags array
        if (!Array.isArray(q.concept_tags)) {
          q.concept_tags = [];
        } else if (q.concept_tags.length > 5) {
          q.concept_tags = q.concept_tags.slice(0, 5);
        }

        // Compute source offsets from original content if possible
        const offsets = findQuoteOffset(content, q.source_quote);
        q.source_offset = offsets;
      }

    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError, aiResponse);
      return new Response(
        JSON.stringify({ error: 'Lỗi xử lý câu hỏi từ AI. Vui lòng thử lại.' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Map fields for backward compatibility with current UI while preserving rich metadata
    const legacyCompatible = {
      questions: questionsData.questions.map((q: any) => ({
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        // Rich fields
        explanation: q.explanation,
        source_quote: q.source_quote,
        source_offset: q.source_offset,
        difficulty: q.difficulty,
        concept_tags: q.concept_tags,
      })),
    };

    return new Response(JSON.stringify(legacyCompatible), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in generate-question function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
