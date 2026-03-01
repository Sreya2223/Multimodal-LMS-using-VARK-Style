import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import ReactMarkdown from "react-markdown";
import {
  Eye, Ear, BookOpen, Hand, Video, Image, Headphones, FileText,
  Zap, Trophy, Play, ArrowLeft, Sparkles, Clock, BarChart3,
} from "lucide-react";

interface ContentItem {
  id: string; title: string; description: string | null; type: string;
  content_format: string; topic: string; difficulty: string;
  file_path: string | null; content_body: string | null;
}

interface QuizQuestion {
  id: string; topic: string; question: string; options: string[]; correct_answer: number;
}

const tabs = [
  { key: "Visual", label: "Visual", icon: <Eye className="h-4 w-4" />, formats: ["video", "image"], desc: "Videos, diagrams, charts & images", gradient: "var(--gradient-visual)", shadow: "var(--shadow-visual)" },
  { key: "Auditory", label: "Auditory", icon: <Ear className="h-4 w-4" />, formats: ["audio"], desc: "Recordings, lectures & podcasts", gradient: "var(--gradient-auditory)", shadow: "var(--shadow-auditory)" },
  { key: "Reading", label: "Read / Write", icon: <BookOpen className="h-4 w-4" />, formats: ["article", "pdf"], desc: "Notes, PDFs & explanations", gradient: "var(--gradient-reading)", shadow: "var(--shadow-reading)" },
  { key: "Kinesthetic", label: "Kinesthetic", icon: <Hand className="h-4 w-4" />, formats: ["quiz"], desc: "Interactive quizzes", gradient: "var(--gradient-kinesthetic)", shadow: "var(--shadow-kinesthetic)" },
];

const formatIcons: Record<string, React.ReactNode> = {
  video: <Video className="h-4 w-4" />, image: <Image className="h-4 w-4" />,
  audio: <Headphones className="h-4 w-4" />, article: <FileText className="h-4 w-4" />,
  pdf: <FileText className="h-4 w-4" />, quiz: <Zap className="h-4 w-4" />,
};

const styleClasses: Record<string, string> = {
  Visual: "vark-visual", Auditory: "vark-auditory", Reading: "vark-reading", Kinesthetic: "vark-kinesthetic",
};

const softClasses: Record<string, string> = {
  Visual: "vark-visual-soft", Auditory: "vark-auditory-soft", Reading: "vark-reading-soft", Kinesthetic: "vark-kinesthetic-soft",
};

const difficultyColors: Record<string, string> = {
  beginner: "bg-[hsl(var(--reading))] text-[hsl(var(--reading-foreground))]",
  intermediate: "bg-[hsl(var(--auditory))] text-[hsl(var(--auditory-foreground))]",
  advanced: "bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]",
};

function isYouTubeUrl(url: string | null): boolean {
  return !!url && (url.includes("youtube.com/embed") || url.includes("youtu.be"));
}

export default function ContentManagement() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("Visual");
  const [content, setContent] = useState<ContentItem[]>([]);
  const [viewing, setViewing] = useState<ContentItem | null>(null);

  // Quiz state
  const [quizTopic, setQuizTopic] = useState<string | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [quizDone, setQuizDone] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showCorrect, setShowCorrect] = useState(false);

  useEffect(() => {
    supabase.from("content").select("*").then(({ data }) => {
      if (data) setContent(data as ContentItem[]);
    });
  }, []);

  const currentTab = tabs.find((t) => t.key === activeTab)!;
  const filtered = content.filter(
    (c) => c.type === activeTab && currentTab.formats.includes(c.content_format)
  );
  const topics = [...new Set(content.filter((c) => c.type === "Kinesthetic" && c.content_format === "quiz").map((c) => c.topic))];

  const openContent = async (item: ContentItem) => {
    if (user) {
      await supabase.from("interactions").insert({ user_id: user.id, content_id: item.id, interaction_type: "view" });
    }
    setViewing(item);
  };

  const startQuiz = async (topic: string) => {
    setQuizTopic(topic); setQuizIndex(0); setQuizAnswers([]); setQuizDone(false); setQuizScore(0);
    setSelectedAnswer(null); setShowCorrect(false);
    const { data } = await supabase.from("quiz_questions").select("*").eq("topic", topic).limit(10);
    if (data) setQuizQuestions(data.map((q) => ({ ...q, options: q.options as string[] })));
  };

  const answerQuiz = (answerIndex: number) => {
    if (showCorrect) return; // prevent double-click
    setSelectedAnswer(answerIndex);
    setShowCorrect(true);

    setTimeout(() => {
      const newAnswers = [...quizAnswers, answerIndex];
      setQuizAnswers(newAnswers);
      setSelectedAnswer(null);
      setShowCorrect(false);

      if (quizIndex + 1 < quizQuestions.length) {
        setQuizIndex(quizIndex + 1);
      } else {
        const score = newAnswers.reduce((s, a, i) => s + (a === quizQuestions[i].correct_answer ? 1 : 0), 0);
        setQuizScore(score); setQuizDone(true);
        if (user && quizTopic) {
          supabase.from("quiz_scores").insert({ user_id: user.id, topic: quizTopic, score, total: quizQuestions.length });
        }
      }
    }, 1200);
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gradient-primary)" }}>
          <Sparkles className="h-5 w-5 text-[hsl(var(--primary-foreground))]" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Content Management</h1>
          <p className="text-sm text-muted-foreground">Explore learning materials tailored to your style</p>
        </div>
      </div>

      {/* VARK Tabs — colorful cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setViewing(null); setQuizTopic(null); }}
              className={`relative rounded-2xl p-4 text-left transition-all duration-300 border-2 ${
                isActive
                  ? "border-transparent text-[hsl(var(--primary-foreground))] scale-[1.02]"
                  : `border-border bg-card hover:border-[hsl(var(--${tab.key.toLowerCase()}))] ${softClasses[tab.key]}`
              }`}
              style={isActive ? { background: tab.gradient, boxShadow: tab.shadow } : {}}
            >
              <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${isActive ? "bg-white/20" : styleClasses[tab.key]}`}>
                {tab.icon}
              </div>
              <span className="font-display text-sm font-bold block">{tab.label}</span>
              <span className={`text-xs ${isActive ? "text-white/80" : "text-muted-foreground"}`}>{tab.desc}</span>
            </button>
          );
        })}
      </div>

      {/* Kinesthetic = Quiz Engine */}
      {activeTab === "Kinesthetic" ? (
        quizTopic && quizQuestions.length > 0 ? (
          <div className="max-w-lg mx-auto animate-scale-in">
            <div className="rounded-2xl p-6 border-2 border-transparent" style={{ background: "var(--gradient-kinesthetic)", boxShadow: "var(--shadow-kinesthetic)" }}>
              {quizDone ? (
                <div className="text-center text-white">
                  <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-white/20 animate-scale-in">
                    <Trophy className="h-10 w-10" />
                  </div>
                  <h2 className="font-display text-2xl font-bold mb-2">Quiz Complete!</h2>
                  <div className="text-5xl font-bold mb-2 animate-count-up">{quizScore}/{quizQuestions.length}</div>
                  <p className="text-white/80 mb-6 text-lg">
                    {quizScore === quizQuestions.length ? "Perfect score! 🎉" : quizScore >= quizQuestions.length * 0.7 ? "Great job! 👏" : "Keep practicing! 💪"}
                  </p>
                  <div className="flex gap-3 justify-center">
                    <Button onClick={() => startQuiz(quizTopic)} className="bg-white/20 hover:bg-white/30 text-white border-white/30" variant="outline">Retry Quiz</Button>
                    <Button onClick={() => { setQuizTopic(null); setQuizQuestions([]); }} className="bg-white text-foreground hover:bg-white/90">Choose Topic</Button>
                  </div>
                </div>
              ) : (
                <div className="text-white">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm text-white/70">Question {quizIndex + 1} of {quizQuestions.length}</span>
                    <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">{quizTopic}</span>
                  </div>
                  <Progress value={((quizIndex + 1) / quizQuestions.length) * 100} className="h-2 mb-6 bg-white/20" />
                  <h3 className="font-display text-xl font-bold mb-6">{quizQuestions[quizIndex].question}</h3>
                  <div className="space-y-3">
                    {quizQuestions[quizIndex].options.map((opt, i) => {
                      let optClass = "bg-white/10 border-white/20 hover:bg-white/20 hover:border-white/40";
                      if (showCorrect) {
                        if (i === quizQuestions[quizIndex].correct_answer) {
                          optClass = "bg-[hsl(var(--reading))]/80 border-[hsl(var(--reading))] scale-[1.02]";
                        } else if (i === selectedAnswer) {
                          optClass = "bg-destructive/40 border-destructive/60 opacity-70";
                        } else {
                          optClass = "bg-white/5 border-white/10 opacity-50";
                        }
                      }
                      return (
                        <button key={i} onClick={() => answerQuiz(i)}
                          className={`w-full text-left rounded-xl border-2 p-4 text-sm font-medium transition-all duration-300 ${optClass}`}>
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-xs font-bold mr-3">
                            {String.fromCharCode(65 + i)}
                          </span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="animate-fade-up">
            <h2 className="font-display text-lg font-bold text-foreground mb-4 flex items-center gap-2">
              <Zap className="h-5 w-5 text-[hsl(var(--kinesthetic))]" /> Choose a Topic to Practice
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {topics.length > 0 ? topics.map((topic, idx) => (
                <button key={topic} onClick={() => startQuiz(topic)}
                  className="group glass-card p-6 text-center animate-fade-up"
                  style={{ animationDelay: `${idx * 0.05}s` }}>
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl transition-all duration-300 group-hover:scale-110"
                    style={{ background: "var(--gradient-kinesthetic)", boxShadow: "var(--shadow-kinesthetic)" }}>
                    <Zap className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="font-display text-sm font-bold text-foreground">{topic}</h3>
                </button>
              )) : (
                <p className="text-muted-foreground col-span-full text-center py-8">No quizzes available yet.</p>
              )}
            </div>
          </div>
        )
      ) : viewing ? (
        /* Content Viewer */
        <div className="glass-card-elevated p-6 animate-scale-in">
          <Button variant="ghost" size="sm" className="mb-4 gap-2" onClick={() => setViewing(null)}>
            <ArrowLeft className="h-4 w-4" /> Back to list
          </Button>
          <div className="flex items-center gap-2 mb-4">
            <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${styleClasses[viewing.type]}`}>
              {formatIcons[viewing.content_format]} {viewing.content_format}
            </span>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${difficultyColors[viewing.difficulty] || "bg-muted text-muted-foreground"}`}>
              {viewing.difficulty}
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-foreground mb-2">{viewing.title}</h2>
          {viewing.description && <p className="text-muted-foreground mb-6">{viewing.description}</p>}

          {/* YouTube embed */}
          {viewing.content_format === "video" && isYouTubeUrl(viewing.file_path) && (
            <div className="relative w-full rounded-2xl overflow-hidden mb-6" style={{ paddingBottom: "56.25%" }}>
              <iframe
                src={viewing.file_path!}
                title={viewing.title}
                className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
          {/* Non-YouTube video */}
          {viewing.content_format === "video" && viewing.file_path && !isYouTubeUrl(viewing.file_path) && (
            <video controls className="w-full rounded-2xl max-h-96 mb-6"><source src={viewing.file_path} type="video/mp4" /></video>
          )}
          {/* Video placeholder */}
          {viewing.content_format === "video" && !viewing.file_path && (
            <div className="rounded-2xl p-8 mb-6 flex flex-col items-center gap-3 text-center" style={{ background: "var(--gradient-visual)" }}>
              <Play className="h-16 w-16 text-white" />
              <p className="text-white/80 text-sm">Video content — description below</p>
            </div>
          )}

          {/* Audio - YouTube embed */}
          {viewing.content_format === "audio" && isYouTubeUrl(viewing.file_path) && (
            <div className="rounded-2xl overflow-hidden mb-6">
              <div className="rounded-t-2xl p-4 flex items-center gap-3" style={{ background: "var(--gradient-auditory)" }}>
                <Headphones className="h-6 w-6 text-white" />
                <div className="text-white">
                  <p className="font-bold text-sm">Now Playing</p>
                  <p className="text-white/70 text-xs">{viewing.title}</p>
                </div>
              </div>
              <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
                <iframe
                  src={viewing.file_path!}
                  title={viewing.title}
                  className="absolute inset-0 w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}
          {/* Audio - direct file */}
          {viewing.content_format === "audio" && viewing.file_path && !isYouTubeUrl(viewing.file_path) && (
            <div className="rounded-2xl p-6 mb-6" style={{ background: "var(--gradient-auditory)" }}>
              <div className="flex items-center gap-3 mb-4">
                <Headphones className="h-8 w-8 text-white" />
                <div className="text-white">
                  <p className="font-bold">Now Playing</p>
                  <p className="text-white/70 text-sm">{viewing.title}</p>
                </div>
              </div>
              <audio controls className="w-full"><source src={viewing.file_path} type="audio/mpeg" /></audio>
            </div>
          )}
          {viewing.content_format === "audio" && !viewing.file_path && (
            <div className="rounded-2xl p-8 mb-6 flex flex-col items-center gap-3 text-center" style={{ background: "var(--gradient-auditory)" }}>
              <Headphones className="h-16 w-16 text-white" />
              <p className="text-white font-bold">Audio Lecture</p>
              <p className="text-white/70 text-sm">Transcript / notes below</p>
            </div>
          )}

          {/* Image */}
          {viewing.content_format === "image" && viewing.file_path && (
            <div className="rounded-2xl overflow-hidden mb-6 bg-muted/30 p-4">
              <img src={viewing.file_path} alt={viewing.title} className="w-full rounded-xl max-h-[500px] object-contain" />
            </div>
          )}
          {viewing.content_format === "image" && !viewing.file_path && (
            <div className="rounded-2xl p-8 mb-6 flex flex-col items-center gap-3 text-center" style={{ background: "var(--gradient-visual)" }}>
              <Image className="h-16 w-16 text-white" />
              <p className="text-white/70 text-sm">Diagram / Chart — description below</p>
            </div>
          )}

          {/* Markdown content body */}
          {viewing.content_body && (
            <div className="prose prose-sm max-w-none text-foreground dark:prose-invert bg-muted/30 rounded-2xl p-6">
              <ReactMarkdown>{viewing.content_body}</ReactMarkdown>
            </div>
          )}
        </div>
      ) : (
        /* Content Grid */
        <div className="animate-fade-up">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <BarChart3 className="h-4 w-4" /> {filtered.length} items found
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item, idx) => (
              <button key={item.id} onClick={() => openContent(item)}
                className="glass-card p-5 text-left group animate-fade-up overflow-hidden"
                style={{ animationDelay: `${idx * 0.05}s` }}>
                {/* Colored top strip */}
                <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl" style={{ background: currentTab.gradient }} />
                <div className="flex items-center justify-between mb-3">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${styleClasses[item.type]}`}>
                    {formatIcons[item.content_format]} {item.content_format}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${difficultyColors[item.difficulty] || "bg-muted text-muted-foreground"}`}>
                    {item.difficulty}
                  </span>
                </div>
                <h3 className="font-display text-sm font-bold text-foreground mb-1 group-hover:text-primary transition-colors">{item.title}</h3>
                <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{item.description}</p>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">{item.topic}</span>
                  {item.content_format === "video" && <Clock className="h-3 w-3 text-muted-foreground" />}
                </div>
              </button>
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="text-center py-16">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl" style={{ background: currentTab.gradient }}>
                {currentTab.icon}
              </div>
              <p className="text-muted-foreground">No {currentTab.label.toLowerCase()} content available yet.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
