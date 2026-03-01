import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Trophy, Target, RotateCcw, CheckCircle2, XCircle, ArrowRight,
} from "lucide-react";

interface TestQuestion {
  id: string;
  question: string;
  options: string[];
  correct_answer: number;
}

interface Props {
  moduleId: string;
  moduleTitle: string;
  onTestPassed: () => void;
  onBack: () => void;
}

const PASS_THRESHOLD = 0.6;

export default function ModuleCompletionTest({ moduleId, moduleTitle, onTestPassed, onBack }: Props) {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<TestQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [score, setScore] = useState(0);
  const [passed, setPassed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [attemptNumber, setAttemptNumber] = useState(1);
  const [selected, setSelected] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);

  useEffect(() => {
    loadTest();
  }, [moduleId]);

  const loadTest = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("module_tests")
      .select("*")
      .eq("module_id", moduleId);

    if (data) {
      // Shuffle and pick up to 10
      const shuffled = data.sort(() => Math.random() - 0.5).slice(0, 10);
      setQuestions(shuffled.map((q) => ({ ...q, options: q.options as string[] })));
    }

    // Get attempt count
    if (user) {
      const { data: results } = await supabase
        .from("user_test_results")
        .select("attempt_number")
        .eq("user_id", user.id)
        .eq("module_id", moduleId)
        .order("attempt_number", { ascending: false })
        .limit(1);
      if (results && results.length > 0) {
        setAttemptNumber(results[0].attempt_number + 1);
      }
    }

    setIndex(0);
    setAnswers([]);
    setDone(false);
    setScore(0);
    setPassed(false);
    setSelected(null);
    setShowFeedback(false);
    setLoading(false);
  };

  const selectAnswer = (optIdx: number) => {
    if (showFeedback) return;
    setSelected(optIdx);
    setShowFeedback(true);

    setTimeout(() => {
      const newAnswers = [...answers, optIdx];
      setAnswers(newAnswers);

      if (index + 1 < questions.length) {
        setIndex(index + 1);
        setSelected(null);
        setShowFeedback(false);
      } else {
        const correct = newAnswers.reduce(
          (s, a, i) => s + (a === questions[i].correct_answer ? 1 : 0), 0
        );
        const didPass = correct / questions.length >= PASS_THRESHOLD;
        setScore(correct);
        setPassed(didPass);
        setDone(true);

        if (user) {
          supabase.from("user_test_results").insert({
            user_id: user.id,
            module_id: moduleId,
            score: correct,
            total: questions.length,
            passed: didPass,
            attempt_number: attemptNumber,
          });
        }
      }
    }, 1200);
  };

  if (loading) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        <Target className="mx-auto h-8 w-8 animate-pulse mb-2" />
        Loading completion test...
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground mb-4">No test questions available for this module yet.</p>
        <Button variant="outline" size="sm" onClick={onBack}>← Back to Module</Button>
      </div>
    );
  }

  if (done) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="p-6 max-w-lg mx-auto">
        <div className="glass-card-elevated p-8 text-center">
          {passed ? (
            <>
              <div className="mx-auto h-16 w-16 rounded-full flex items-center justify-center mb-4"
                style={{ background: "var(--gradient-reading)" }}>
                <Trophy className="h-8 w-8 text-white" />
              </div>
              <h2 className="font-display text-2xl font-bold text-foreground mb-2">🎉 Test Passed!</h2>
              <p className="text-muted-foreground mb-2">
                You scored <span className="font-bold text-primary">{score}/{questions.length} ({pct}%)</span>
              </p>
              <p className="text-sm text-muted-foreground mb-6">
                Module "<span className="font-medium">{moduleTitle}</span>" is now fully completed!
              </p>
              <Button onClick={() => { onTestPassed(); }} className="gap-2">
                <CheckCircle2 className="h-4 w-4" /> Continue <ArrowRight className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <div className="mx-auto h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                <XCircle className="h-8 w-8 text-destructive" />
              </div>
              <h2 className="font-display text-2xl font-bold text-foreground mb-2">Not Quite There</h2>
              <p className="text-muted-foreground mb-2">
                You scored <span className="font-bold text-destructive">{score}/{questions.length} ({pct}%)</span>
              </p>
              <p className="text-sm text-muted-foreground mb-1">
                You need at least <span className="font-bold">60%</span> to pass.
              </p>
              <p className="text-xs text-muted-foreground mb-6">Attempt #{attemptNumber}</p>
              <div className="flex gap-3 justify-center">
                <Button onClick={loadTest} className="gap-2">
                  <RotateCcw className="h-4 w-4" /> Retake Test
                </Button>
                <Button variant="outline" onClick={onBack}>Back to Module</Button>
              </div>
            </>
          )}

          {/* Answer Review */}
          <div className="mt-8 text-left">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Answer Review</p>
            <div className="space-y-2">
              {questions.map((q, i) => {
                const isCorrect = answers[i] === q.correct_answer;
                return (
                  <div key={q.id} className={`p-3 rounded-lg border text-sm ${isCorrect ? "border-primary/30 bg-primary/5" : "border-destructive/30 bg-destructive/5"}`}>
                    <div className="flex items-start gap-2">
                      {isCorrect ? <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" /> : <XCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />}
                      <div>
                        <p className="font-medium text-foreground">{q.question}</p>
                        {!isCorrect && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Correct: <span className="font-bold text-primary">{q.options[q.correct_answer]}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentQ = questions[index];
  return (
    <div className="p-6 max-w-lg mx-auto">
      <Button variant="ghost" size="sm" className="mb-4" onClick={onBack}>← Back to Module</Button>
      <div className="glass-card-elevated p-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Module Completion Test</span>
          <span className="text-xs text-muted-foreground">Attempt #{attemptNumber}</span>
        </div>
        <div className="flex justify-between mb-3">
          <span className="text-sm text-muted-foreground">Question {index + 1}/{questions.length}</span>
          <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Pass: 60%</span>
        </div>
        <Progress value={((index + 1) / questions.length) * 100} className="h-2 mb-6" />
        <h3 className="font-display text-lg font-bold text-foreground mb-5">{currentQ.question}</h3>
        <div className="space-y-3">
          {currentQ.options.map((opt, i) => {
            let cls = "w-full text-left rounded-lg border border-border bg-card p-3 text-sm text-foreground transition-all";
            if (showFeedback) {
              if (i === currentQ.correct_answer) cls += " border-primary bg-primary/10 font-bold";
              else if (i === selected && i !== currentQ.correct_answer) cls += " border-destructive bg-destructive/10";
              else cls += " opacity-50";
            } else {
              cls += " hover:border-primary hover:bg-primary/5";
            }
            return (
              <button key={i} onClick={() => selectAnswer(i)} disabled={showFeedback} className={cls}>
                <span className="flex items-center gap-2">
                  {showFeedback && i === currentQ.correct_answer && <CheckCircle2 className="h-4 w-4 text-primary" />}
                  {showFeedback && i === selected && i !== currentQ.correct_answer && <XCircle className="h-4 w-4 text-destructive" />}
                  {opt}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
