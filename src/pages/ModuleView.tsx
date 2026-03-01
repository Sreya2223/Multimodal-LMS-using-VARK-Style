import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import ReactMarkdown from "react-markdown";
import ModuleCompletionTest from "@/components/ModuleCompletionTest";
import SmartRecommendations from "@/components/SmartRecommendations";
import {
  Eye, Ear, BookOpen, Hand, Video, Image, Headphones, FileText,
  Zap, Trophy, Target, CheckCircle2, ClipboardCheck,
} from "lucide-react";

interface Module { id: string; title: string; description: string | null; objectives: string[] | null; }
interface ContentItem {
  id: string; title: string; description: string | null; type: string;
  content_format: string; topic: string; difficulty: string;
  file_path: string | null; content_body: string | null;
}
interface QuizQuestion { id: string; topic: string; question: string; options: string[]; correct_answer: number; }

const styleClasses: Record<string, string> = {
  Visual: "vark-visual", Auditory: "vark-auditory", Reading: "vark-reading", Kinesthetic: "vark-kinesthetic",
};
const formatIcons: Record<string, React.ReactNode> = {
  video: <Video className="h-4 w-4" />, image: <Image className="h-4 w-4" />,
  audio: <Headphones className="h-4 w-4" />, article: <FileText className="h-4 w-4" />,
  pdf: <FileText className="h-4 w-4" />, quiz: <Zap className="h-4 w-4" />,
};

export default function ModuleView() {
  const { moduleId } = useParams();
  const { user } = useAuth();
  const [mod, setMod] = useState<Module | null>(null);
  const [content, setContent] = useState<ContentItem[]>([]);
  const [viewing, setViewing] = useState<ContentItem | null>(null);
  const [completed, setCompleted] = useState(false);

  // Quiz
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [quizDone, setQuizDone] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [showQuiz, setShowQuiz] = useState(false);
  const [showCompletionTest, setShowCompletionTest] = useState(false);
  const [testPassed, setTestPassed] = useState(false);
  const [recRefreshKey, setRecRefreshKey] = useState(0);

  useEffect(() => {
    if (!moduleId) return;
    supabase.from("modules").select("*").eq("id", moduleId).single()
      .then(({ data }) => { if (data) setMod(data as Module); });
    supabase.from("content").select("*").eq("module_id", moduleId)
      .then(({ data }) => { if (data) setContent(data as ContentItem[]); });
    if (user) {
      supabase.from("module_progress").select("completed").eq("user_id", user.id).eq("module_id", moduleId).single()
        .then(({ data }) => { if (data) setCompleted(data.completed); });
      supabase.from("user_test_results").select("passed").eq("user_id", user.id).eq("module_id", moduleId).eq("passed", true).limit(1)
        .then(({ data }) => { if (data && data.length > 0) setTestPassed(true); });
    }
  }, [moduleId, user]);

  const startQuiz = async () => {
    if (!mod) return;
    setShowQuiz(true); setQuizIndex(0); setQuizAnswers([]); setQuizDone(false); setQuizScore(0);
    const { data } = await supabase.from("quiz_questions").select("*").eq("topic", mod.title).limit(10);
    if (data) setQuizQuestions(data.map((q) => ({ ...q, options: q.options as string[] })));
  };

  const answerQuiz = (i: number) => {
    const newA = [...quizAnswers, i];
    setQuizAnswers(newA);
    if (quizIndex + 1 < quizQuestions.length) { setQuizIndex(quizIndex + 1); }
    else {
      const score = newA.reduce((s, a, idx) => s + (a === quizQuestions[idx].correct_answer ? 1 : 0), 0);
      setQuizScore(score); setQuizDone(true);
      if (user && mod) {
        supabase.from("quiz_scores").insert({ user_id: user.id, topic: mod.title, score, total: quizQuestions.length });
        // Mark module completed
        supabase.from("module_progress").upsert({
          user_id: user.id, module_id: mod.id, completed: true, completed_at: new Date().toISOString(),
        }, { onConflict: "user_id,module_id" });
        setCompleted(true);
      }
    }
  };

  if (!mod) return <div className="p-6 text-muted-foreground">Loading module...</div>;

  if (showCompletionTest && mod) {
    return (
      <ModuleCompletionTest
        moduleId={mod.id}
        moduleTitle={mod.title}
        onTestPassed={() => {
          setTestPassed(true);
          setCompleted(true);
          setShowCompletionTest(false);
          setRecRefreshKey((k) => k + 1);
        }}
        onBack={() => setShowCompletionTest(false)}
      />
    );
  }

  if (viewing) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <Button variant="ghost" size="sm" className="mb-4" onClick={() => setViewing(null)}>← Back to Module</Button>
        <div className="glass-card-elevated p-6">
          <h2 className="font-display text-xl font-bold text-foreground mb-4">{viewing.title}</h2>
          {viewing.content_format === "video" && viewing.file_path && <video controls className="w-full rounded-lg max-h-96"><source src={viewing.file_path} /></video>}
          {viewing.content_format === "audio" && viewing.file_path && <audio controls className="w-full"><source src={viewing.file_path} /></audio>}
          {viewing.content_format === "image" && viewing.file_path && <img src={viewing.file_path} alt={viewing.title} className="w-full rounded-lg max-h-96 object-contain" />}
          {(viewing.content_format === "article" || viewing.content_format === "pdf") && viewing.content_body && (
            <div className="prose prose-sm max-w-none text-foreground dark:prose-invert"><ReactMarkdown>{viewing.content_body}</ReactMarkdown></div>
          )}
        </div>
      </div>
    );
  }

  if (showQuiz && quizQuestions.length > 0) {
    return (
      <div className="p-6 max-w-lg mx-auto">
        <Button variant="ghost" size="sm" className="mb-4" onClick={() => setShowQuiz(false)}>← Back to Module</Button>
        <div className="glass-card-elevated p-6">
          {quizDone ? (
            <div className="text-center">
              <Trophy className="mx-auto h-12 w-12 text-primary mb-4" />
              <h2 className="font-display text-xl font-bold text-foreground mb-2">Quiz Complete!</h2>
              <p className="text-3xl font-bold text-primary mb-4">{quizScore}/{quizQuestions.length}</p>
              <div className="flex gap-3 justify-center">
                <Button onClick={startQuiz} size="sm">Retry</Button>
                <Button variant="outline" size="sm" onClick={() => setShowQuiz(false)}>Back to Module</Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex justify-between mb-4">
                <span className="text-sm text-muted-foreground">Q {quizIndex + 1}/{quizQuestions.length}</span>
                <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{mod.title}</span>
              </div>
              <Progress value={((quizIndex + 1) / quizQuestions.length) * 100} className="h-2 mb-6" />
              <h3 className="font-display text-lg font-bold text-foreground mb-4">{quizQuestions[quizIndex].question}</h3>
              <div className="space-y-3">
                {quizQuestions[quizIndex].options.map((opt, i) => (
                  <button key={i} onClick={() => answerQuiz(i)}
                    className="w-full text-left rounded-lg border border-border bg-card p-3 text-sm text-foreground hover:border-primary hover:bg-primary/5 transition-all">
                    {opt}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="glass-card-elevated p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground mb-2">{mod.title}</h1>
            <p className="text-muted-foreground">{mod.description}</p>
          </div>
          {completed && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <CheckCircle2 className="h-3 w-3" /> Completed
            </span>
          )}
        </div>
        {mod.objectives && mod.objectives.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-bold text-foreground mb-2 flex items-center gap-1"><Target className="h-4 w-4" /> Objectives</h3>
            <ul className="space-y-1">
              {mod.objectives.map((obj, i) => (
                <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                  {obj}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={startQuiz} size="sm">
            <Zap className="mr-2 h-4 w-4" /> Take Module Quiz
          </Button>
          {completed && !testPassed && (
            <Button onClick={() => setShowCompletionTest(true)} size="sm" variant="outline" className="gap-2">
              <ClipboardCheck className="h-4 w-4" /> Take Completion Test
            </Button>
          )}
          {testPassed && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <Trophy className="h-3 w-3" /> Test Passed
            </span>
          )}
        </div>
      </div>

      {/* Module Content */}
      <h2 className="font-display text-lg font-bold text-foreground">Module Content</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {content.filter((c) => c.content_format !== "quiz").map((item) => (
          <button key={item.id} onClick={() => {
            if (user) supabase.from("interactions").insert({ user_id: user.id, content_id: item.id, interaction_type: "view" });
            setViewing(item);
          }}
            className="glass-card p-5 text-left transition-all hover:shadow-lg hover:scale-[1.02] group">
            <div className="flex items-center justify-between mb-2">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${styleClasses[item.type]}`}>
                {formatIcons[item.content_format]} {item.content_format}
              </span>
            </div>
            <h3 className="font-display text-sm font-bold text-foreground group-hover:text-primary transition-colors">{item.title}</h3>
            <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{item.description}</p>
          </button>
        ))}
      </div>
      {content.filter((c) => c.content_format !== "quiz").length === 0 && (
        <p className="text-muted-foreground text-center py-8">No content for this module yet.</p>
      )}

      {/* Smart Recommendations */}
      {(completed || testPassed) && (
        <SmartRecommendations refreshKey={recRefreshKey} variant="compact" />
      )}
    </div>
  );
}
