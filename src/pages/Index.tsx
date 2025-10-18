import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, Brain, Loader2, ArrowRight, ArrowLeft } from "lucide-react";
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
  explanation?: string;
  source_quote?: string;
  source_offset?: { start: number; end: number };
  difficulty?: number;
  concept_tags?: string[];
}

const Index = () => {
  const [content, setContent] = useState("");
  const [questionCount, setQuestionCount] = useState("10");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const { toast } = useToast();

  const generateQuestions = async () => {
    if (!content.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng dán nội dung bài học",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setQuestions([]);
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setShowResult(false);
    setScore(0);

    try {
      const { data, error } = await supabase.functions.invoke("generate-question", {
        body: { 
          content: content.trim(),
          count: parseInt(questionCount)
        },
      });

      if (error) throw error;

      if (data.error) {
        throw new Error(data.error);
      }

      setQuestions(data.questions);
      toast({
        title: "Thành công!",
        description: `Đã tạo ${data.questions.length} câu hỏi`,
      });
    } catch (error) {
      console.error("Error generating questions:", error);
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

    const isCorrect = answer === questions[currentQuestionIndex]?.correctAnswer;
    if (isCorrect) {
      setScore(score + 1);
    }
    
    toast({
      title: isCorrect ? "Chính xác! 🎉" : "Chưa đúng! 😔",
      description: isCorrect 
        ? "Bạn đã trả lời đúng!" 
        : `Đáp án đúng là ${questions[currentQuestionIndex]?.correctAnswer}`,
      variant: isCorrect ? "default" : "destructive",
    });
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
      setSelectedAnswer(null);
      setShowResult(false);
    }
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
              <label htmlFor="content" className="block text-sm font-medium mb-2">
                Dán nội dung bài học vào đây
              </label>
              <Textarea
                id="content"
                placeholder="Dán nội dung bài học của bạn vào đây. AI sẽ tạo câu hỏi trắc nghiệm dựa trên nội dung này..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="min-h-[200px] text-base"
                disabled={isLoading}
              />
            </div>
            <div>
              <label htmlFor="count" className="block text-sm font-medium mb-2">
                Số lượng câu hỏi
              </label>
              <Select value={questionCount} onValueChange={setQuestionCount} disabled={isLoading}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Chọn số câu hỏi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10 câu hỏi</SelectItem>
                  <SelectItem value="20">20 câu hỏi</SelectItem>
                  <SelectItem value="30">30 câu hỏi</SelectItem>
                  <SelectItem value="40">40 câu hỏi</SelectItem>
                  <SelectItem value="50">50 câu hỏi</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={generateQuestions}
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
                  Tạo Câu Hỏi
                </>
              )}
            </Button>
          </div>
        </Card>

        {/* Question Section */}
        {questions.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-medium">
                Câu {currentQuestionIndex + 1} / {questions.length}
              </div>
              <div className="text-sm font-medium">
                Điểm: {score} / {questions.length}
              </div>
            </div>
            
            <QuestionCard
              question={questions[currentQuestionIndex]}
              selectedAnswer={selectedAnswer}
              showResult={showResult}
              onAnswerSelect={handleAnswerSelect}
            />

            <div className="flex gap-4 justify-between">
              <Button
                onClick={handlePreviousQuestion}
                disabled={currentQuestionIndex === 0}
                variant="outline"
                size="lg"
              >
                <ArrowLeft className="mr-2 h-5 w-5" />
                Câu trước
              </Button>
              <Button
                onClick={handleNextQuestion}
                disabled={currentQuestionIndex === questions.length - 1}
                size="lg"
              >
                Câu tiếp
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>

            {currentQuestionIndex === questions.length - 1 && showResult && (
              <Card className="p-6 text-center bg-gradient-primary text-primary-foreground">
                <h3 className="text-2xl font-bold mb-2">Hoàn thành!</h3>
                <p className="text-lg">
                  Bạn đã trả lời đúng {score} / {questions.length} câu ({Math.round((score / questions.length) * 100)}%)
                </p>
              </Card>
            )}
          </div>
        )}

        {/* Empty State */}
        {questions.length === 0 && !isLoading && (
          <div className="text-center py-16 animate-fade-in">
            <div className="w-24 h-24 mx-auto mb-6 bg-gradient-primary rounded-full flex items-center justify-center shadow-glow">
              <Brain className="w-12 h-12 text-primary-foreground" />
            </div>
            <h3 className="text-2xl font-semibold mb-2">Sẵn sàng bắt đầu?</h3>
            <p className="text-muted-foreground">
              Dán nội dung bài học và chọn số câu hỏi để bắt đầu ôn tập
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;
