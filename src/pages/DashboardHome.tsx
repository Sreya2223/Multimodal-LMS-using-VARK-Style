import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import SmartRecommendations from "@/components/SmartRecommendations";
import {
  Eye, Ear, BookOpen, Hand, Trophy, Target, MessageCircle,
  Sparkles, ArrowRight, Zap, TrendingUp, BookMarked, Play,
  PieChart, Calendar, Clock, Award, BarChart3, Brain, GraduationCap,
  Lightbulb, Gamepad2, Bot, Star, CheckCircle2,
} from "lucide-react";

const styleIcons: Record<string, React.ReactNode> = {
  Visual: <Eye className="h-5 w-5" />,
  Auditory: <Ear className="h-5 w-5" />,
  Reading: <BookOpen className="h-5 w-5" />,
  Kinesthetic: <Hand className="h-5 w-5" />,
};

const styleGradients: Record<string, string> = {
  Visual: "var(--gradient-visual)",
  Auditory: "var(--gradient-auditory)",
  Reading: "var(--gradient-reading)",
  Kinesthetic: "var(--gradient-kinesthetic)",
};

interface QuizScore {
  topic: string;
  score: number;
  total: number;
  created_at: string;
}

const learningTips: Record<string, string[]> = {
  Visual: [
    "Use mind maps and flowcharts to organize concepts",
    "Watch video tutorials before reading documentation",
    "Color-code your notes by topic or priority",
  ],
  Auditory: [
    "Join study groups and discuss concepts aloud",
    "Listen to educational podcasts during commutes",
    "Record yourself explaining concepts and replay",
  ],
  Reading: [
    "Create detailed written summaries after each module",
    "Read multiple sources on the same topic for depth",
    "Maintain a learning journal with key takeaways",
  ],
  Kinesthetic: [
    "Build mini-projects to apply each concept learned",
    "Use interactive coding environments and simulators",
    "Take breaks to move around during long study sessions",
  ],
};

export default function DashboardHome() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ views: 0, avgScore: 0, chatCount: 0, quizzesTaken: 0 });
  const [moduleCount, setModuleCount] = useState(0);
  const [completedModules, setCompletedModules] = useState(0);
  const [recentScores, setRecentScores] = useState<QuizScore[]>([]);
  const [topicPerformance, setTopicPerformance] = useState<Record<string, { best: number; total: number; attempts: number }>>({});
  const [contentByType, setContentByType] = useState<Record<string, number>>({});
  const [streakDays, setStreakDays] = useState(0);
  const [contentCount, setContentCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from("interactions").select("id, interaction_type, created_at, content_id").eq("user_id", user.id),
      supabase.from("quiz_scores").select("score, total, topic, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("chatbot_logs").select("id").eq("user_id", user.id),
      supabase.from("modules").select("id"),
      supabase.from("module_progress").select("module_id").eq("user_id", user.id).eq("completed", true),
      supabase.from("content").select("id, type"),
    ]).then(([viewsRes, scoresRes, chatRes, modRes, progressRes, contentRes]) => {
      const scores = (scoresRes.data || []) as QuizScore[];
      const avgScore = scores.length > 0
        ? Math.round(scores.reduce((s, r) => s + (r.score / r.total) * 100, 0) / scores.length)
        : 0;
      setStats({
        views: viewsRes.data?.length || 0,
        avgScore,
        chatCount: chatRes.data?.length || 0,
        quizzesTaken: scores.length,
      });
      setModuleCount(modRes.data?.length || 0);
      setCompletedModules(progressRes.data?.length || 0);
      setRecentScores(scores.slice(0, 5));
      setContentCount(contentRes.data?.length || 0);

      const topicMap: Record<string, { best: number; total: number; attempts: number }> = {};
      scores.forEach((s) => {
        const pct = Math.round((s.score / s.total) * 100);
        if (!topicMap[s.topic]) topicMap[s.topic] = { best: pct, total: 0, attempts: 0 };
        topicMap[s.topic].best = Math.max(topicMap[s.topic].best, pct);
        topicMap[s.topic].total += pct;
        topicMap[s.topic].attempts++;
      });
      setTopicPerformance(topicMap);

      const typeCount: Record<string, number> = {};
      (contentRes.data || []).forEach((c: any) => {
        typeCount[c.type] = (typeCount[c.type] || 0) + 1;
      });
      setContentByType(typeCount);

      const interactions = (viewsRes.data || []) as { created_at: string }[];
      const dates = new Set(interactions.map((i) => new Date(i.created_at).toDateString()));
      let streak = 0;
      const today = new Date();
      for (let i = 0; i < 30; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        if (dates.has(d.toDateString())) streak++;
        else break;
      }
      setStreakDays(streak);
    });
  }, [user]);

  const varkScores = profile?.vark_scores as Record<string, number> | null;
  const maxVark = varkScores ? Math.max(...Object.values(varkScores)) : 1;
  const totalVark = varkScores ? Object.values(varkScores).reduce((a, b) => a + b, 0) : 1;

  const statCards = [
    { icon: <BookMarked className="h-5 w-5" />, label: "Content Viewed", value: stats.views, color: "var(--gradient-visual)" },
    { icon: <Trophy className="h-5 w-5" />, label: "Avg Quiz Score", value: `${stats.avgScore}%`, color: "var(--gradient-kinesthetic)" },
    { icon: <Zap className="h-5 w-5" />, label: "Quizzes Taken", value: stats.quizzesTaken, color: "var(--gradient-reading)" },
    { icon: <MessageCircle className="h-5 w-5" />, label: "Chat Sessions", value: stats.chatCount, color: "var(--gradient-auditory)" },
  ];

  return (
    <div className="p-4 md:p-6 space-y-8 max-w-6xl mx-auto">

      {/* ============ 1. WELCOME SECTION ============ */}
      <section className="animate-fade-up">
        <div className="relative rounded-3xl overflow-hidden p-8 md:p-10" style={{ background: "var(--gradient-hero)" }}>
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDE4YzMuMyAwIDYgMi43IDYgNnMtMi43IDYtNiA2LTYtMi43LTYtNiAyLjctNiA2LTZ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-5 w-5 text-white/80" />
              <span className="text-white/70 text-sm font-medium">Welcome back</span>
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-bold text-white mb-3">
              Hi, {profile?.full_name}! 🎓
            </h1>
            <p className="text-white/80 text-lg mb-4 max-w-lg">
              Your personalized learning journey continues. You have <span className="font-bold text-white">{moduleCount} modules</span> and{" "}
              <span className="font-bold text-white">{contentCount} resources</span> to explore.
            </p>
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-full px-4 py-2">
                <Calendar className="h-4 w-4 text-white" />
                <span className="text-white text-sm font-bold">{streakDays} day streak 🔥</span>
              </div>
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-full px-4 py-2">
                <Award className="h-4 w-4 text-white" />
                <span className="text-white text-sm font-bold">{completedModules}/{moduleCount} modules done</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ 2. VARK BADGE DISPLAY ============ */}
      {varkScores && profile?.dominant_style && (
        <section className="animate-fade-up" style={{ animationDelay: "0.1s" }}>
          <h2 className="font-display text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" /> Your VARK Learning Badge
          </h2>
          <div className="glass-card-elevated p-6">
            <div className="flex flex-col md:flex-row gap-6">
              {/* Badge */}
              <div className="flex flex-col items-center text-center md:w-48 shrink-0">
                <div className="relative mb-3">
                  <div className="h-24 w-24 rounded-full flex items-center justify-center text-white text-3xl font-bold ring-4 ring-primary/30"
                    style={{ background: styleGradients[profile.dominant_style] }}>
                    {styleIcons[profile.dominant_style]}
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-primary text-primary-foreground rounded-full p-1">
                    <Star className="h-4 w-4" />
                  </div>
                </div>
                <p className="font-display text-lg font-bold text-foreground">{profile.dominant_style} Learner</p>
                {profile.secondary_style && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Secondary: {profile.secondary_style}
                  </p>
                )}
              </div>

              {/* Score Bars */}
              <div className="flex-1 space-y-3">
                {Object.entries(varkScores).sort((a, b) => b[1] - a[1]).map(([style, score]) => {
                  const pct = Math.round((score / totalVark) * 100);
                  return (
                    <div key={style} className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg text-white shrink-0"
                        style={{ background: styleGradients[style] }}>
                        {styleIcons[style]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between mb-1">
                          <span className="text-sm font-medium text-foreground">{style}</span>
                          <span className="text-sm font-bold text-foreground">{score} ({pct}%)</span>
                        </div>
                        <Progress value={(score / maxVark) * 100} className="h-2" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ============ 3. PERSONALIZED CONTENT SECTION ============ */}
      <section className="animate-fade-up" style={{ animationDelay: "0.15s" }}>
        <h2 className="font-display text-lg font-bold text-foreground mb-4 flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-primary" /> Personalized Content For You
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {profile?.dominant_style && (
            <div className="glass-card p-5 border-l-4" style={{ borderLeftColor: "hsl(var(--primary))" }}>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                  style={{ background: styleGradients[profile.dominant_style] }}>
                  {styleIcons[profile.dominant_style]}
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-foreground">
                    {profile.dominant_style} Content
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {contentByType[profile.dominant_style] || 0} items available
                  </p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-3">
                Content tailored to your primary learning style for maximum retention.
              </p>
              <Button variant="outline" size="sm" onClick={() => navigate("/dashboard/content")} className="gap-1">
                Browse {profile.dominant_style} Content <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          )}
          {profile?.secondary_style && (
            <div className="glass-card p-5 border-l-4 border-l-muted-foreground/30">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                  style={{ background: styleGradients[profile.secondary_style] }}>
                  {styleIcons[profile.secondary_style]}
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-foreground">
                    {profile.secondary_style} Content
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {contentByType[profile.secondary_style] || 0} items available
                  </p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-3">
                Supplement your learning with your secondary style materials.
              </p>
              <Button variant="outline" size="sm" onClick={() => navigate("/dashboard/content")} className="gap-1">
                Browse {profile.secondary_style} Content <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* ============ 4. STATS OVERVIEW ============ */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 animate-fade-up" style={{ animationDelay: "0.2s" }}>
        {statCards.map((stat) => (
          <div key={stat.label} className="glass-card p-4 text-center">
            <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl text-white"
              style={{ background: stat.color }}>
              {stat.icon}
            </div>
            <p className="text-2xl font-bold text-foreground">{stat.value}</p>
            <p className="text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </section>

      {/* ============ 5. PRACTICE MODE SECTION ============ */}
      <section className="animate-fade-up" style={{ animationDelay: "0.25s" }}>
        <h2 className="font-display text-lg font-bold text-foreground mb-4 flex items-center gap-2">
          <Gamepad2 className="h-5 w-5 text-primary" /> Practice Mode
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button onClick={() => navigate("/dashboard/content")} className="glass-card p-5 text-left group hover:ring-2 hover:ring-primary/30 transition-all">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl text-white mb-3"
              style={{ background: "var(--gradient-kinesthetic)" }}>
              <Zap className="h-6 w-6" />
            </div>
            <p className="font-display text-sm font-bold text-foreground mb-1">Quick Quiz</p>
            <p className="text-xs text-muted-foreground">Take a random topic quiz to test your knowledge</p>
          </button>
          <button onClick={() => navigate("/dashboard/content")} className="glass-card p-5 text-left group hover:ring-2 hover:ring-primary/30 transition-all">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl text-white mb-3"
              style={{ background: "var(--gradient-visual)" }}>
              <Play className="h-6 w-6" />
            </div>
            <p className="font-display text-sm font-bold text-foreground mb-1">Watch & Learn</p>
            <p className="text-xs text-muted-foreground">Explore visual and video-based learning materials</p>
          </button>
          <button onClick={() => navigate("/dashboard/content")} className="glass-card p-5 text-left group hover:ring-2 hover:ring-primary/30 transition-all">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl text-white mb-3"
              style={{ background: "var(--gradient-reading)" }}>
              <BookOpen className="h-6 w-6" />
            </div>
            <p className="font-display text-sm font-bold text-foreground mb-1">Deep Reading</p>
            <p className="text-xs text-muted-foreground">Dive into articles and comprehensive reading materials</p>
          </button>
        </div>
      </section>

      {/* ============ 6. AI CHATBOT SECTION ============ */}
      <section className="animate-fade-up" style={{ animationDelay: "0.3s" }}>
        <h2 className="font-display text-lg font-bold text-foreground mb-4 flex items-center gap-2">
          <Bot className="h-5 w-5 text-primary" /> AI Learning Assistant
        </h2>
        <div className="glass-card-elevated p-6">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl text-white shrink-0"
              style={{ background: "var(--gradient-auditory)" }}>
              <MessageCircle className="h-8 w-8" />
            </div>
            <div className="flex-1 text-center md:text-left">
              <p className="font-display text-lg font-bold text-foreground mb-1">
                Ask your AI Tutor anything
              </p>
              <p className="text-sm text-muted-foreground mb-3">
                Get personalized explanations adapted to your {profile?.dominant_style || "learning"} style.
                {stats.chatCount > 0 && ` You've had ${stats.chatCount} conversations so far.`}
              </p>
              <Button onClick={() => navigate("/dashboard/chat")} className="gap-2">
                <MessageCircle className="h-4 w-4" /> Start a Conversation
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ============ 7. RECOMMENDATIONS SECTION ============ */}
      {profile?.dominant_style && (
        <section className="animate-fade-up" style={{ animationDelay: "0.35s" }}>
          <h2 className="font-display text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-primary" /> Learning Recommendations
          </h2>
          <div className="glass-card p-6">
            <div className="flex items-start gap-3 mb-4">
              <PieChart className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              <p className="text-sm text-muted-foreground">
                Based on your <span className="font-bold text-foreground">{profile.dominant_style}</span> learning profile, here are personalized tips:
              </p>
            </div>
            <div className="space-y-3">
              {(learningTips[profile.dominant_style] || []).map((tip, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-primary/5">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <p className="text-sm text-foreground">{tip}</p>
                </div>
              ))}
            </div>
            {/* Content distribution */}
            {Object.keys(contentByType).length > 0 && (
              <div className="mt-4 pt-4 border-t border-border">
                <p className="text-xs font-bold text-muted-foreground mb-3 uppercase tracking-wider">Content Library Distribution</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {Object.entries(contentByType).map(([type, count]) => (
                    <div key={type} className="flex items-center gap-2 p-2 rounded-lg bg-card border border-border">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
                        style={{ background: styleGradients[type] || "var(--gradient-primary)" }}>
                        {styleIcons[type] || <BookMarked className="h-4 w-4" />}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-foreground">{count}</p>
                        <p className="text-[10px] text-muted-foreground">{type}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ============ 7.5 SMART RECOMMENDATIONS ============ */}
      <SmartRecommendations />

      {/* ============ 8. PROGRESS TRACKING SECTION ============ */}
      <section className="animate-fade-up" style={{ animationDelay: "0.4s" }}>
        <h2 className="font-display text-lg font-bold text-foreground mb-4 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" /> Progress Tracking
        </h2>

        {/* Module Progress */}
        <div className="glass-card p-5 mb-4">
          <div className="flex items-center justify-between mb-3">
            <p className="font-display text-sm font-bold text-foreground">Module Completion</p>
            <span className="text-sm font-bold text-primary">{completedModules}/{moduleCount}</span>
          </div>
          <Progress value={moduleCount > 0 ? (completedModules / moduleCount) * 100 : 0} className="h-3 mb-2" />
          <p className="text-xs text-muted-foreground">
            {moduleCount > 0 ? Math.round((completedModules / moduleCount) * 100) : 0}% of all modules completed
          </p>
        </div>

        {/* Recent Quiz Scores */}
        {recentScores.length > 0 && (
          <div className="mb-4">
            <p className="font-display text-sm font-bold text-foreground mb-3 flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" /> Recent Quiz Performance
            </p>
            <div className="space-y-2">
              {recentScores.map((s, i) => {
                const pct = Math.round((s.score / s.total) * 100);
                return (
                  <div key={i} className="glass-card p-4 flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                      style={{ background: pct >= 80 ? "var(--gradient-reading)" : pct >= 50 ? "var(--gradient-auditory)" : "var(--gradient-visual)" }}>
                      {pct >= 80 ? <Trophy className="h-5 w-5" /> : <Zap className="h-5 w-5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-foreground truncate">{s.topic}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(s.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-foreground">{s.score}/{s.total}</p>
                      <Progress value={pct} className="h-1.5 w-20" />
                    </div>
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                      pct >= 80 ? "bg-primary/20 text-primary" :
                      pct >= 50 ? "bg-accent text-accent-foreground" :
                      "bg-destructive/20 text-destructive"
                    }`}>{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Topic Mastery */}
        {Object.keys(topicPerformance).length > 0 && (
          <div>
            <p className="font-display text-sm font-bold text-foreground mb-3 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" /> Topic Mastery
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(topicPerformance)
                .sort((a, b) => b[1].best - a[1].best)
                .slice(0, 6)
                .map(([topic, data]) => {
                  const avg = Math.round(data.total / data.attempts);
                  return (
                    <div key={topic} className="glass-card p-4">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-bold text-foreground truncate">{topic}</p>
                        <span className="text-xs text-muted-foreground">{data.attempts} attempt{data.attempts > 1 ? "s" : ""}</span>
                      </div>
                      <div className="flex items-center gap-3 mb-2">
                        <div className="flex-1">
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-muted-foreground">Average</span>
                            <span className="font-bold text-foreground">{avg}%</span>
                          </div>
                          <Progress value={avg} className="h-2" />
                        </div>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Best score</span>
                        <span className="font-bold text-primary">{data.best}%</span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* View Full Progress */}
        <div className="mt-4 text-center">
          <Button variant="outline" onClick={() => navigate("/dashboard/progress")} className="gap-2">
            <TrendingUp className="h-4 w-4" /> View Full Progress Report <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </section>
    </div>
  );
}
