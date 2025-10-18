import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, Brain, Loader2 } from "lucide-react";
import QuestionCard from "@/components/QuestionCard";

interface Question {
  question: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correctAnswer: string;
}

const Index = () => {
  const [topic, setTopic] = useState("");
  const [question, setQuestion] = useState<Question | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const { toast } = useToast();

  const generateQuestion = async () => {
    if (!topic.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập chủ đề",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setQuestion(null);
    setSelectedAnswer(null);
    setShowResult(false);

    try {
      const { data, error } = await supabase.functions.invoke("generate-question", {
        body: { topic: topic.trim() },
      });

      if (error) throw error;

      if (data.error) {
        throw new Error(data.error);
      }

      setQuestion(data);
      toast({
        title: "Thành công!",
        description: "Câu hỏi đã được tạo",
      });
    } catch (error) {
      console.error("Error generating question:", error);
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Không thể tạo câu hỏi. Vui lòng thử lại.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswerSelect = (answer: string) => {
    if (showResult) return;
    setSelectedAnswer(answer);
    setShowResult(true);

    const isCorrect = answer === question?.correctAnswer;
    toast({
      title: isCorrect ? "Chính xác! 🎉" : "Chưa đúng! 😔",
      description: isCorrect 
        ? "Bạn đã trả lời đúng!" 
        : `Đáp án đúng là ${question?.correctAnswer}`,
      variant: isCorrect ? "default" : "destructive",
    });
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-pulse delay-1000" />
      </div>

      <div className="container relative z-10 mx-auto px-4 py-12 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12 animate-fade-in">
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-2 bg-gradient-primary rounded-full text-primary-foreground shadow-glow">
            <Brain className="w-5 h-5" />
            <span className="font-semibold">Powered by AI</span>
          </div>
          <h1 className="text-5xl md:text-6xl font-bold mb-4 bg-gradient-hero bg-clip-text text-transparent">
            Trang Web Ôn Tập Trắc Nghiệm AI
          </h1>
          <p className="text-xl text-muted-foreground">
            Học thông minh hơn với câu hỏi được tạo bởi trí tuệ nhân tạo
          </p>
        </div>

        {/* Input Section */}
        <Card className="p-6 md:p-8 mb-8 shadow-lg-colored animate-scale-in">
          <div className="space-y-4">
            <div>
              <label htmlFor="topic" className="block text-sm font-medium mb-2">
                Nhập chủ đề bạn muốn ôn tập
              </label>
              <Input
                id="topic"
                type="text"
                placeholder="Ví dụ: Lịch sử Việt Nam, Toán 12, Hóa học..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !isLoading && generateQuestion()}
                className="text-lg"
                disabled={isLoading}
              />
            </div>
            <Button
              onClick={generateQuestion}
              disabled={isLoading}
              className="w-full bg-gradient-primary hover:shadow-glow transition-all duration-300 text-lg py-6"
              size="lg"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Đang tạo câu hỏi...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-5 w-5" />
                  Tạo Câu Hỏi Mới
                </>
              )}
            </Button>
          </div>
        </Card>

        {/* Question Section */}
        {question && (
          <QuestionCard
            question={question}
            selectedAnswer={selectedAnswer}
            showResult={showResult}
            onAnswerSelect={handleAnswerSelect}
          />
        )}

        {/* Empty State */}
        {!question && !isLoading && (
          <div className="text-center py-16 animate-fade-in">
            <div className="w-24 h-24 mx-auto mb-6 bg-gradient-primary rounded-full flex items-center justify-center shadow-glow">
              <Brain className="w-12 h-12 text-primary-foreground" />
            </div>
            <h3 className="text-2xl font-semibold mb-2">Sẵn sàng bắt đầu?</h3>
            <p className="text-muted-foreground">
              Nhập chủ đề và nhấn nút để tạo câu hỏi trắc nghiệm
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;
