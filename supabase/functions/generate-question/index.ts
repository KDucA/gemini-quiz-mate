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

    const systemPrompt = `Bạn là một giáo viên chuyên nghiệp. Nhiệm vụ của bạn là tạo câu hỏi trắc nghiệm chất lượng cao từ nội dung bài học.

QUAN TRỌNG: Bạn PHẢI trả về JSON hợp lệ theo định dạng chính xác sau:
{
  "questions": [
    {
      "question": "Câu hỏi của bạn ở đây?",
      "options": {
        "A": "Lựa chọn A",
        "B": "Lựa chọn B", 
        "C": "Lựa chọn C",
        "D": "Lựa chọn D"
      },
      "correctAnswer": "A"
    }
  ]
}

Yêu cầu:
- Tạo CHÍNH XÁC số câu hỏi được yêu cầu
- Câu hỏi phải dựa trên nội dung bài học được cung cấp
- Mỗi câu hỏi phải rõ ràng, chính xác và có độ khó vừa phải
- 4 đáp án phải hợp lý, chỉ có 1 đáp án đúng
- correctAnswer phải là một trong: "A", "B", "C", hoặc "D"
- Câu hỏi phải đa dạng và bao phủ các phần khác nhau của bài học
- Không thêm bất kỳ text nào ngoài JSON`;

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
          { role: 'user', content: `Dựa trên nội dung bài học sau, hãy tạo ${count} câu hỏi trắc nghiệm:\n\n${content}` }
        ],
        temperature: 0.8,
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

    // Parse JSON từ response
    let questionsData;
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

      // Validate each question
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

    return new Response(JSON.stringify(questionsData), {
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
