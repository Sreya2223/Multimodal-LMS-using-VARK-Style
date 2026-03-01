import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, Circle, Trophy, BarChart3 } from "lucide-react";

interface Module { id: string; title: string; order_index: number; }
interface Score { topic: string; score: number; total: number; created_at: string; }

export default function ProgressView() {
  const { user } = useAuth();
  const [modules, setModules] = useState<Module[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [scores, setScores] = useState<Score[]>([]);

  useEffect(() => {
    supabase.from("modules").select("id, title, order_index").order("order_index")
      .then(({ data }) => { if (data) setModules(data); });
    if (!user) return;
    supabase.from("module_progress").select("module_id").eq("user_id", user.id).eq("completed", true)
      .then(({ data }) => { if (data) setCompletedIds(new Set(data.map((d) => d.module_id))); });
    supabase.from("quiz_scores").select("*").eq("user_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => { if (data) setScores(data); });
  }, [user]);

  const overallProgress = modules.length > 0 ? Math.round((completedIds.size / modules.length) * 100) : 0;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      <h1 className="font-display text-2xl font-bold text-foreground">Progress</h1>

      {/* Overall */}
      <div className="glass-card-elevated p-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-bold text-foreground">Overall Progress</h2>
          <span className="text-2xl font-bold text-primary">{overallProgress}%</span>
        </div>
        <Progress value={overallProgress} className="h-3" />
        <p className="text-sm text-muted-foreground mt-2">
          {completedIds.size} of {modules.length} modules completed
        </p>
      </div>

      {/* Module Progress */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
          <BarChart3 className="h-5 w-5" /> Module Progress
        </h2>
        {modules.map((mod) => (
          <div key={mod.id} className="glass-card p-4 flex items-center gap-4">
            {completedIds.has(mod.id) ? (
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
            ) : (
              <Circle className="h-5 w-5 text-muted-foreground/40 shrink-0" />
            )}
            <span className="flex-1 text-sm font-medium text-foreground">{mod.title}</span>
            <span className={`text-xs font-bold ${completedIds.has(mod.id) ? "text-primary" : "text-muted-foreground"}`}>
              {completedIds.has(mod.id) ? "Completed" : "Pending"}
            </span>
          </div>
        ))}
      </div>

      {/* Quiz Scores */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
          <Trophy className="h-5 w-5" /> Quiz Scores
        </h2>
        {scores.length > 0 ? scores.map((s, i) => (
          <div key={i} className="glass-card p-4 flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-foreground">{s.topic}</span>
              <p className="text-xs text-muted-foreground">{new Date(s.created_at).toLocaleDateString()}</p>
            </div>
            <span className="text-lg font-bold text-primary">{s.score}/{s.total}</span>
          </div>
        )) : (
          <p className="text-muted-foreground text-sm">No quiz attempts yet.</p>
        )}
      </div>
    </div>
  );
}
