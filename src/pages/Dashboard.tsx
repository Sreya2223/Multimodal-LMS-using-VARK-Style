import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { streamChat } from "@/lib/streamChat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import {
  BookOpen, Eye, Ear, Hand, LogOut, Brain, Play, MessageCircle,
  Sparkles, Send, Video, Image, Headphones, FileText,
  ChevronRight, Trophy, Target, Zap, Loader2
} from "lucide-react";

interface ContentItem {
  id: string;
  title: string;
  description: string | null;
  type: string;
  content_format: string;
  topic: string;
  difficulty: string;
  file_path: string | null;
  content_body: string | null;
}

interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correct_answer: number;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const styleIcons: Record<string, React.ReactNode> = {
  Visual: <Eye className="h-4 w-4" />,
  Auditory: <Ear className="h-4 w-4" />,
  Reading: <BookOpen className="h-4 w-4" />,
  Kinesthetic: <Hand className="h-4 w-4" />,
};

const formatIcons: Record<string, React.ReactNode> = {
  video: <Video className="h-4 w-4" />,
  image: <Image className="h-4 w-4" />,
  audio: <Headphones className="h-4 w-4" />,
  article: <FileText className="h-4 w-4" />,
  pdf: <FileText className="h-4 w-4" />,
  quiz: <Zap className="h-4 w-4" />,
};

const styleClasses: Record<string, string> = {
  Visual: "vark-visual",
  Auditory: "vark-auditory",
  Reading: "vark-reading",
  Kinesthetic: "vark-kinesthetic",
};

const learningModes = [
  { key: "all", label: "All", icon: <Sparkles className="h-4 w-4" /> },
  { key: "Visual", label: "Visual", icon: <Eye className="h-4 w-4" /> },
  { key: "Auditory", label: "Auditory", icon: <Ear className="h-4 w-4" /> },
  { key: "Reading", label: "Reading", icon: <BookOpen className="h-4 w-4" /> },
  { key: "Kinesthetic", label: "Kinesthetic", icon: <Hand className="h-4 w-4" /> },
];

const Dashboard = () => {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [content, setContent] = useState<ContentItem[]>([]);
  const [activeTab, setActiveTab] = useState("content");
  const [viewingContent, setViewingContent] = useState<ContentItem | null>(null);
  const [contentMode, setContentMode] = useState("all");

  // Quiz state
  const [quizTopic, setQuizTopic] = useState<string | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [quizDone, setQuizDone] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Stats
  const [stats, setStats] = useState({ views: 0, avgScore: 0, chatCount: 0 });
  const [recommendations, setRecommendations] = useState<ContentItem[]>([]);

  useEffect(() => {
    if (!profile?.assessment_completed) {
      navigate("/vark");
      return;
    }
    loadContent();
    loadStats();
  }, [profile]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const loadContent = async () => {
    const { data } = await supabase.from("content").select("*");
    if (data) {
      const sorted = sortByVark(data as ContentItem[]);
      setContent(sorted);
      generateRecommendations(sorted);
    }
  };

  const sortByVark = (items: ContentItem[]) => {
    const dominant = profile?.dominant_style;
    const secondary = profile?.secondary_style;
    return [...items].sort((a, b) => {
      const aScore = a.type === dominant ? 2 : a.type === secondary ? 1 : 0;
      const bScore = b.type === dominant ? 2 : b.type === secondary ? 1 : 0;
      return bScore - aScore;
    });
  };

  const generateRecommendations = (items: ContentItem[]) => {
    const dominant = profile?.dominant_style;
    const recs = items.filter((c) => c.type === dominant).slice(0, 4);
    setRecommendations(recs);
  };

  const loadStats = async () => {
    if (!user) return;
    const [viewsRes, scoresRes, chatRes] = await Promise.all([
      supabase.from("interactions").select("id").eq("user_id", user.id),
      supabase.from("quiz_scores").select("score, total").eq("user_id", user.id),
      supabase.from("chatbot_logs").select("id").eq("user_id", user.id),
    ]);
    const views = viewsRes.data?.length || 0;
    const scores = scoresRes.data || [];
    const avgScore = scores.length > 0
      ? Math.round(scores.reduce((sum, s) => sum + (s.score / s.total) * 100, 0) / scores.length)
      : 0;
    setStats({ views, avgScore, chatCount: chatRes.data?.length || 0 });
  };

  const openContent = async (item: ContentItem) => {
    if (user) {
      await supabase.from("interactions").insert({
        user_id: user.id, content_id: item.id, interaction_type: "view",
      });
    }
    if (item.content_format === "quiz") { startQuiz(item.topic); return; }
    setViewingContent(item);
  };

  const startQuiz = async (topic: string) => {
    setQuizTopic(topic); setQuizIndex(0); setQuizAnswers([]); setQuizDone(false); setQuizScore(0);
    setActiveTab("practice");
    const { data } = await supabase.from("quiz_questions").select("*").eq("topic", topic).limit(10);
    if (data) setQuizQuestions(data.map((q) => ({ ...q, options: q.options as string[] })));
  };

  const answerQuiz = (answerIndex: number) => {
    const newAnswers = [...quizAnswers, answerIndex];
    setQuizAnswers(newAnswers);
    if (quizIndex + 1 < quizQuestions.length) {
      setQuizIndex(quizIndex + 1);
    } else {
      const score = newAnswers.reduce((sum, a, i) => sum + (a === quizQuestions[i].correct_answer ? 1 : 0), 0);
      setQuizScore(score); setQuizDone(true);
      if (user && quizTopic) {
        supabase.from("quiz_scores").insert({ user_id: user.id, topic: quizTopic, score, total: quizQuestions.length });
      }
      loadStats();
    }
  };

  const sendChat = async () => {
    if (!chatInput.trim() || isStreaming) return;
    const userMsg = chatInput.trim();
    setChatInput("");

    const newMessages: ChatMessage[] = [...chatMessages, { role: "user", content: userMsg }];
    setChatMessages(newMessages);
    setIsStreaming(true);

    let assistantSoFar = "";

    await streamChat({
      messages: newMessages,
      learningStyle: profile?.dominant_style || "Reading",
      onDelta: (chunk) => {
        assistantSoFar += chunk;
        setChatMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant") {
            return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
          }
          return [...prev, { role: "assistant", content: assistantSoFar }];
        });
      },
      onDone: () => {
        setIsStreaming(false);
        if (user) {
          supabase.from("chatbot_logs").insert({
            user_id: user.id, user_message: userMsg, bot_response: assistantSoFar,
            detected_intent: "ai_chat", learning_style_used: profile?.dominant_style || "Unknown",
          });
          loadStats();
        }
      },
      onError: (err) => {
        setIsStreaming(false);
        toast.error(err);
      },
    });
  };

  const handleLogout = async () => { await signOut(); navigate("/login"); };

  const varkScores = profile?.vark_scores as Record<string, number> | null;
  const topics = [...new Set(content.map((c) => c.topic))];

  const filteredContent = contentMode === "all" ? content : content.filter((c) => c.type === contentMode);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-md">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <Brain className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold text-foreground">LearnAI</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">Hi, {profile?.full_name}</span>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-8 space-y-8">
        {/* Welcome + VARK Badge */}
        <section className="grid gap-6 md:grid-cols-3 animate-fade-in">
          <div className="md:col-span-2 glass-card-elevated p-6">
            <h1 className="font-display text-2xl font-bold text-foreground mb-2">
              Welcome back, {profile?.full_name}! 🎓
            </h1>
            <p className="text-muted-foreground mb-4">Your personalized learning experience awaits.</p>
            <div className="flex flex-wrap gap-2">
              {profile?.dominant_style && (
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${styleClasses[profile.dominant_style]}`}>
                  {styleIcons[profile.dominant_style]} Primary: {profile.dominant_style}
                </span>
              )}
              {profile?.secondary_style && (
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${styleClasses[profile.secondary_style]}`}>
                  {styleIcons[profile.secondary_style]} Secondary: {profile.secondary_style}
                </span>
              )}
            </div>
          </div>
          {varkScores && (
            <div className="glass-card-elevated p-6">
              <h3 className="font-display text-sm font-bold text-foreground mb-3">VARK Profile</h3>
              <div className="space-y-2">
                {Object.entries(varkScores).sort((a, b) => b[1] - a[1]).map(([style, score]) => (
                  <div key={style} className="flex items-center gap-2">
                    <div className={`flex h-6 w-6 items-center justify-center rounded text-xs ${styleClasses[style]}`}>
                      {styleIcons[style]}
                    </div>
                    <span className="text-xs text-muted-foreground w-16">{style}</span>
                    <Progress value={(score / 8) * 100} className="h-1.5 flex-1" />
                    <span className="text-xs font-bold text-foreground">{score}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Stats */}
        <section className="grid grid-cols-2 gap-4 md:grid-cols-4 animate-fade-in" style={{ animationDelay: "0.1s" }}>
          {[
            { icon: <Eye className="h-5 w-5" />, label: "Content Viewed", value: stats.views },
            { icon: <Trophy className="h-5 w-5" />, label: "Avg Quiz Score", value: `${stats.avgScore}%` },
            { icon: <Target className="h-5 w-5" />, label: "Learning Style", value: profile?.dominant_style || "N/A" },
            { icon: <MessageCircle className="h-5 w-5" />, label: "Chat Sessions", value: stats.chatCount },
          ].map((stat) => (
            <div key={stat.label} className="glass-card p-4 text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                {stat.icon}
              </div>
              <p className="text-lg font-bold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </section>

        {/* Tab Navigation */}
        <div className="flex gap-2 border-b border-border pb-2 overflow-x-auto">
          {[
            { id: "content", label: "Content", icon: <BookOpen className="h-4 w-4" /> },
            { id: "practice", label: "Practice", icon: <Play className="h-4 w-4" /> },
            { id: "chat", label: "AI Chat", icon: <MessageCircle className="h-4 w-4" /> },
            { id: "recommendations", label: "For You", icon: <Sparkles className="h-4 w-4" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* Content Tab */}
        {activeTab === "content" && (
          <section className="animate-fade-in">
            {viewingContent ? (
              <div className="glass-card-elevated p-6">
                <Button variant="ghost" size="sm" className="mb-4" onClick={() => setViewingContent(null)}>
                  ← Back to Content
                </Button>
                <h2 className="font-display text-xl font-bold text-foreground mb-4">{viewingContent.title}</h2>
                {viewingContent.content_format === "video" && viewingContent.file_path && (
                  <video controls className="w-full rounded-lg max-h-96"><source src={viewingContent.file_path} type="video/mp4" /></video>
                )}
                {viewingContent.content_format === "audio" && viewingContent.file_path && (
                  <audio controls className="w-full"><source src={viewingContent.file_path} type="audio/mpeg" /></audio>
                )}
                {viewingContent.content_format === "image" && viewingContent.file_path && (
                  <img src={viewingContent.file_path} alt={viewingContent.title} className="w-full rounded-lg max-h-96 object-contain" />
                )}
                {viewingContent.content_format === "article" && viewingContent.content_body && (
                  <div className="prose prose-sm max-w-none text-foreground">
                    <ReactMarkdown>{viewingContent.content_body}</ReactMarkdown>
                  </div>
                )}
                <div className="mt-6 flex gap-3">
                  <Button onClick={() => startQuiz(viewingContent.topic)} variant="default" size="sm">
                    <Play className="mr-2 h-4 w-4" /> Practice Quiz on {viewingContent.topic}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {/* Learning Mode Filter */}
                <div className="flex gap-2 mb-6 flex-wrap">
                  {learningModes.map((mode) => (
                    <button
                      key={mode.key}
                      onClick={() => setContentMode(mode.key)}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                        contentMode === mode.key
                          ? mode.key === "all" ? "bg-primary text-primary-foreground" : styleClasses[mode.key]
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      {mode.icon} {mode.label}
                      <span className="ml-1 opacity-70">
                        ({mode.key === "all" ? content.length : content.filter(c => c.type === mode.key).length})
                      </span>
                    </button>
                  ))}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredContent.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => openContent(item)}
                      className="glass-card p-5 text-left transition-all hover:shadow-lg hover:scale-[1.02] group"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${styleClasses[item.type]}`}>
                          {styleIcons[item.type]} {item.type}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          {formatIcons[item.content_format]} {item.content_format}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-foreground mb-1 group-hover:text-primary transition-colors">{item.title}</h3>
                      <p className="text-xs text-muted-foreground line-clamp-2">{item.description}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">{item.topic}</span>
                        <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">{item.difficulty}</span>
                      </div>
                    </button>
                  ))}
                </div>

                {filteredContent.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground">
                    <p>No content available for this learning mode yet.</p>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* Practice Tab */}
        {activeTab === "practice" && (
          <section className="animate-fade-in">
            {quizTopic && quizQuestions.length > 0 ? (
              <div className="max-w-lg mx-auto glass-card-elevated p-6">
                {quizDone ? (
                  <div className="text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                      <Trophy className="h-8 w-8 text-primary" />
                    </div>
                    <h2 className="font-display text-xl font-bold text-foreground mb-2">Quiz Complete!</h2>
                    <p className="text-3xl font-bold text-primary mb-2">{quizScore}/{quizQuestions.length}</p>
                    <p className="text-muted-foreground mb-6">
                      {quizScore === quizQuestions.length ? "Perfect score! 🎉" : quizScore >= quizQuestions.length * 0.7 ? "Great job! 👏" : "Keep practicing! 💪"}
                    </p>
                    <div className="flex gap-3 justify-center">
                      <Button onClick={() => startQuiz(quizTopic)} size="sm">Retry</Button>
                      <Button variant="outline" size="sm" onClick={() => { setQuizTopic(null); setQuizQuestions([]); }}>Choose Topic</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-sm text-muted-foreground">Question {quizIndex + 1}/{quizQuestions.length}</span>
                      <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{quizTopic}</span>
                    </div>
                    <Progress value={((quizIndex + 1) / quizQuestions.length) * 100} className="h-2 mb-6" />
                    <h3 className="font-display text-lg font-bold text-foreground mb-4">{quizQuestions[quizIndex].question}</h3>
                    <div className="space-y-3">
                      {quizQuestions[quizIndex].options.map((opt, i) => (
                        <button key={i} onClick={() => answerQuiz(i)}
                          className="w-full text-left rounded-lg border border-border bg-card p-3 text-sm text-foreground transition-all hover:border-primary hover:bg-primary/5">
                          {opt}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div>
                <h2 className="font-display text-xl font-bold text-foreground mb-4">Choose a Topic to Practice</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {topics.map((topic) => (
                    <button key={topic} onClick={() => startQuiz(topic)}
                      className="glass-card p-6 text-center transition-all hover:shadow-lg hover:scale-[1.02]">
                      <Zap className="mx-auto mb-3 h-8 w-8 text-primary" />
                      <h3 className="font-display text-sm font-bold text-foreground">{topic}</h3>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* AI Chat Tab */}
        {activeTab === "chat" && (
          <section className="animate-fade-in max-w-2xl mx-auto">
            <div className="glass-card-elevated overflow-hidden">
              <div className="border-b border-border p-4">
                <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-primary" /> AI Learning Assistant
                </h2>
                <p className="text-xs text-muted-foreground">
                  Powered by Gemini • Personalized for your {profile?.dominant_style} learning style
                </p>
              </div>

              <div className="h-96 overflow-y-auto p-4 space-y-4">
                {chatMessages.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground space-y-3">
                    <Brain className="mx-auto h-12 w-12 text-primary/30" />
                    <p className="text-sm">Ask me anything about your courses!</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {["Explain backpropagation", "What is enzyme kinetics?", "How does CRISPR work?", "Explain Dijkstra's algorithm"].map((q) => (
                        <button key={q} onClick={() => { setChatInput(q); }}
                          className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-muted transition-colors">
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {chatMessages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] rounded-lg px-4 py-2.5 text-sm ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground"
                    }`}>
                      {msg.role === "assistant" ? (
                        <div className="prose prose-sm max-w-none dark:prose-invert">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap">{msg.content}</div>
                      )}
                    </div>
                  </div>
                ))}

                {isStreaming && chatMessages[chatMessages.length - 1]?.role !== "assistant" && (
                  <div className="flex justify-start">
                    <div className="bg-muted rounded-lg px-4 py-2.5">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="border-t border-border p-4">
                <form onSubmit={(e) => { e.preventDefault(); sendChat(); }} className="flex gap-2">
                  <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask about any topic..."
                    className="flex-1"
                    disabled={isStreaming}
                  />
                  <Button type="submit" size="icon" disabled={!chatInput.trim() || isStreaming}>
                    {isStreaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </form>
              </div>
            </div>
          </section>
        )}

        {/* Recommendations Tab */}
        {activeTab === "recommendations" && (
          <section className="animate-fade-in">
            <div className="mb-4">
              <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-accent" /> Recommended for You
              </h2>
              <p className="text-sm text-muted-foreground">Based on your {profile?.dominant_style} learning style</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {recommendations.map((item) => (
                <button key={item.id} onClick={() => { openContent(item); setActiveTab("content"); }}
                  className="glass-card p-5 text-left transition-all hover:shadow-lg hover:scale-[1.02] group">
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${styleClasses[item.type]}`}>
                      {formatIcons[item.content_format]}
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold text-foreground group-hover:text-primary transition-colors">{item.title}</h3>
                      <p className="text-xs text-muted-foreground">{item.topic} • {item.difficulty}</p>
                    </div>
                    <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{item.description}</p>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
