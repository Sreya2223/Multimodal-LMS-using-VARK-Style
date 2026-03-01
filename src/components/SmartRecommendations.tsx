import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { getRecommendations, Recommendation } from "@/services/recommendationService";
import { Button } from "@/components/ui/button";
import { ArrowRight, Compass, Sparkles } from "lucide-react";

interface Props {
  refreshKey?: number;
  variant?: "dashboard" | "compact";
}

export default function SmartRecommendations({ refreshKey = 0, variant = "dashboard" }: Props) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    getRecommendations(user.id).then((r) => {
      setRecs(r);
      setLoading(false);
    });
  }, [user, refreshKey]);

  if (loading || recs.length === 0) return null;

  if (variant === "compact") {
    return (
      <div className="glass-card p-5 mt-6">
        <h3 className="font-display text-sm font-bold text-foreground mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" /> Recommended Next
        </h3>
        <div className="space-y-2">
          {recs.slice(0, 3).map((rec) => (
            <button
              key={rec.module_id}
              onClick={() => navigate(`/dashboard/modules/${rec.module_id}`)}
              className="w-full text-left p-3 rounded-lg border border-border bg-card hover:border-primary hover:bg-primary/5 transition-all"
            >
              <p className="text-sm font-bold text-foreground">{rec.title}</p>
              {rec.reason && <p className="text-xs text-muted-foreground mt-0.5">{rec.reason}</p>}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section className="animate-fade-up">
      <h2 className="font-display text-lg font-bold text-foreground mb-4 flex items-center gap-2">
        <Compass className="h-5 w-5 text-primary" /> Smart Recommendations
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {recs.map((rec, idx) => (
          <div key={rec.module_id} className="glass-card p-5 relative overflow-hidden animate-fade-up"
            style={{ animationDelay: `${idx * 0.05}s` }}>
            <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl" style={{ background: "var(--gradient-primary)" }} />
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl text-white shrink-0"
                style={{ background: "var(--gradient-primary)" }}>
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-display text-sm font-bold text-foreground mb-1">{rec.title}</p>
                {rec.reason && <p className="text-xs text-muted-foreground mb-2">{rec.reason}</p>}
                {rec.description && <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{rec.description}</p>}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/dashboard/modules/${rec.module_id}`)}
                  className="gap-1"
                >
                  Start Module <ArrowRight className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
