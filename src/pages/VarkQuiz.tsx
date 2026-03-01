import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { varkQuestions, calculateVarkScores } from "@/lib/varkQuestions";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Brain, ChevronRight, Eye, Ear, BookOpen, Hand, CheckCircle2, Sparkles } from "lucide-react";

const styleIcons: Record<string, React.ReactNode> = {
  Visual: <Eye className="h-5 w-5" />,
  Auditory: <Ear className="h-5 w-5" />,
  Reading: <BookOpen className="h-5 w-5" />,
  Kinesthetic: <Hand className="h-5 w-5" />,
};

const styleClasses: Record<string, string> = {
  Visual: "vark-visual",
  Auditory: "vark-auditory",
  Reading: "vark-reading",
  Kinesthetic: "vark-kinesthetic",
};

const styleDescriptions: Record<string, string> = {
  Visual: "You learn best through images, diagrams, charts, and spatial understanding. Use color-coded notes and mind maps.",
  Auditory: "You learn best through listening, discussions, and verbal explanations. Try podcasts and group discussions.",
  Reading: "You learn best through reading and writing. Use textbooks, articles, and detailed written notes.",
  Kinesthetic: "You learn best through hands-on practice, experiments, and real-world application. Try labs and projects.",
};

const VarkQuiz = () => {
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [results, setResults] = useState<ReturnType<typeof calculateVarkScores> | null>(null);
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const handleNext = () => {
    if (!selectedOption) return;
    const newAnswers = [...answers, selectedOption];
    setAnswers(newAnswers);
    setSelectedOption(null);

    if (currentQ + 1 < varkQuestions.length) {
      setCurrentQ(currentQ + 1);
    } else {
      submitQuiz(newAnswers);
    }
  };

  const submitQuiz = async (finalAnswers: string[]) => {
    const result = calculateVarkScores(finalAnswers);
    setResults(result);
    setShowResults(true);

    if (user) {
      await supabase
        .from("profiles")
        .update({
          vark_scores: result.scores,
          dominant_style: result.dominant,
          secondary_style: result.secondary,
          assessment_completed: true,
        })
        .eq("user_id", user.id);
      await refreshProfile();
    }
  };

  const goToDashboard = () => navigate("/dashboard");

  if (showResults && results) {
    const totalAnswers = varkQuestions.length;
    const sortedStyles = Object.entries(results.scores).sort((a, b) => b[1] - a[1]);

    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
        <div className="w-full max-w-2xl animate-fade-in">
          <div className="glass-card-elevated p-8 md:p-10">
            {/* Header */}
            <div className="mb-8 text-center">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 ring-4 ring-primary/20">
                <Brain className="h-10 w-10 text-primary" />
              </div>
              <div className="flex items-center justify-center gap-2 mb-2">
                <Sparkles className="h-5 w-5 text-primary" />
                <span className="text-sm font-medium text-muted-foreground">Analysis Complete</span>
              </div>
              <h1 className="font-display text-3xl font-bold text-foreground">Your Learning Profile Analysis</h1>
              <p className="text-muted-foreground mt-2">Based on your {totalAnswers} responses, here's your personalized VARK profile</p>
            </div>

            {/* Score Breakdown */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              {sortedStyles.map(([style, score], idx) => {
                const pct = Math.round((score / totalAnswers) * 100);
                const isTop = idx === 0;
                const isSecond = idx === 1;
                return (
                  <div
                    key={style}
                    className={`relative rounded-xl border p-4 transition-all ${
                      isTop ? "border-primary bg-primary/5 ring-2 ring-primary/20" :
                      isSecond ? "border-primary/40 bg-primary/[0.02]" :
                      "border-border bg-card"
                    }`}
                  >
                    {isTop && (
                      <span className="absolute -top-2.5 left-3 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full">
                        DOMINANT
                      </span>
                    )}
                    {isSecond && (
                      <span className="absolute -top-2.5 left-3 bg-muted text-muted-foreground text-[10px] font-bold px-2 py-0.5 rounded-full">
                        SECONDARY
                      </span>
                    )}
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${styleClasses[style]}`}>
                        {styleIcons[style]}
                      </div>
                      <div>
                        <p className="font-display text-sm font-bold text-foreground">{style}</p>
                        <p className="text-xs text-muted-foreground">{score} / {totalAnswers} responses</p>
                      </div>
                    </div>
                    <div className="mb-1">
                      <Progress value={pct} className="h-2.5" />
                    </div>
                    <p className="text-right text-sm font-bold text-foreground">{pct}%</p>
                  </div>
                );
              })}
            </div>

            {/* Detailed Result Summary */}
            <div className="rounded-xl bg-primary/5 border border-primary/20 p-6 mb-6">
              <div className="flex items-start gap-3 mb-4">
                <CheckCircle2 className="h-6 w-6 text-primary mt-0.5" />
                <div>
                  <h3 className="font-display text-lg font-bold text-foreground mb-1">
                    Your dominant style is: {results.dominant}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    Secondary style: {results.secondary}
                  </p>
                  <p className="text-sm text-foreground leading-relaxed">
                    {styleDescriptions[results.dominant]}
                  </p>
                </div>
              </div>

              {/* Raw Scores Display */}
              <div className="mt-4 pt-4 border-t border-primary/10">
                <p className="text-xs font-bold text-muted-foreground mb-2 uppercase tracking-wider">Score Dictionary</p>
                <div className="flex flex-wrap gap-3">
                  {sortedStyles.map(([style, score]) => (
                    <span key={style} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${styleClasses[style]}`}>
                      {styleIcons[style]} {style}: {score}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <Button onClick={goToDashboard} className="w-full h-12 text-base font-bold">
              Continue to Dashboard <ChevronRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const q = varkQuestions[currentQ];

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-lg animate-fade-in">
        {/* Progress Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-primary" />
              <span className="text-sm font-bold text-foreground">VARK Assessment</span>
            </div>
            <span className="text-sm font-medium text-muted-foreground">
              {currentQ + 1} of {varkQuestions.length}
            </span>
          </div>
          <Progress value={((currentQ + 1) / varkQuestions.length) * 100} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1">
            {Math.round(((currentQ + 1) / varkQuestions.length) * 100)}% complete
          </p>
        </div>

        <div className="glass-card-elevated p-8">
          <h2 className="font-display text-xl font-bold text-foreground mb-6">{q.question}</h2>

          <div className="space-y-3">
            {q.options.map((opt) => (
              <button
                key={opt.style}
                onClick={() => setSelectedOption(opt.style)}
                className={`w-full text-left rounded-lg border p-4 transition-all ${
                  selectedOption === opt.style
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                    : "border-border bg-card hover:border-primary/40"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${styleClasses[opt.style]} text-xs`}>
                    {styleIcons[opt.style]}
                  </div>
                  <span className="text-sm font-medium text-foreground">{opt.label}</span>
                </div>
              </button>
            ))}
          </div>

          <Button onClick={handleNext} className="mt-6 w-full" disabled={!selectedOption}>
            {currentQ + 1 < varkQuestions.length ? "Next Question" : "See My Results"} <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default VarkQuiz;
