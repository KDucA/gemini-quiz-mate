import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle } from "lucide-react";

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

interface QuestionCardProps {
  question: Question;
  selectedAnswer: string | null;
  showResult: boolean;
  onAnswerSelect: (answer: string) => void;
}

const QuestionCard = ({ question, selectedAnswer, showResult, onAnswerSelect }: QuestionCardProps) => {
  const getButtonVariant = (option: string) => {
    if (!showResult) return "outline";
    if (option === question.correctAnswer) return "default";
    if (option === selectedAnswer && option !== question.correctAnswer) return "destructive";
    return "outline";
  };

  const getButtonClass = (option: string) => {
    let classes = "w-full justify-start text-left h-auto py-4 px-6 transition-all duration-300 ";
    
    if (!showResult) {
      classes += "hover:scale-[1.02] hover:shadow-lg";
    } else {
      if (option === question.correctAnswer) {
        classes += "bg-gradient-success shadow-glow cursor-default";
      } else if (option === selectedAnswer && option !== question.correctAnswer) {
        classes += "cursor-default";
      }
    }
    
    return classes;
  };

  const getIcon = (option: string) => {
    if (!showResult) return null;
    if (option === question.correctAnswer) {
      return <CheckCircle2 className="w-5 h-5 ml-2 flex-shrink-0" />;
    }
    if (option === selectedAnswer && option !== question.correctAnswer) {
      return <XCircle className="w-5 h-5 ml-2 flex-shrink-0" />;
    }
    return null;
  };

  return (
    <Card className="p-6 md:p-8 shadow-lg-colored animate-fade-in">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">Câu hỏi:</h2>
        <p className="text-lg text-foreground">{question.question}</p>
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-semibold mb-4">Chọn đáp án của bạn:</h3>
        {(Object.entries(question.options) as [string, string][]).map(([key, value]) => (
          <Button
            key={key}
            variant={getButtonVariant(key)}
            onClick={() => onAnswerSelect(key)}
            disabled={showResult}
            className={getButtonClass(key)}
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex-1">
                <span className="font-bold mr-2">{key}.</span>
                <span>{value}</span>
              </div>
              {getIcon(key)}
            </div>
          </Button>
        ))}
      </div>

      {showResult && (
        <div className="mt-6 p-4 rounded-lg bg-muted animate-fade-in">
          <p className="text-sm text-muted-foreground">
            {selectedAnswer === question.correctAnswer
              ? "🎉 Xuất sắc! Bạn đã trả lời đúng!"
              : `💡 Đáp án đúng là: ${question.correctAnswer}. ${question.options[question.correctAnswer as keyof typeof question.options]}`}
          </p>
        </div>
      )}
    </Card>
  );
};

export default QuestionCard;
