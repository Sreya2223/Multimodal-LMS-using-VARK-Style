import { supabase } from "@/integrations/supabase/client";

export interface Recommendation {
  module_id: string;
  title: string;
  description: string | null;
  reason: string | null;
  priority: number;
}

export async function getRecommendations(userId: string): Promise<Recommendation[]> {
  // Get completed modules
  const { data: progress } = await supabase
    .from("module_progress")
    .select("module_id")
    .eq("user_id", userId)
    .eq("completed", true);

  const completedIds = (progress || []).map((p) => p.module_id);
  if (completedIds.length === 0) {
    // If no modules completed, recommend the first module
    const { data: firstModule } = await supabase
      .from("modules")
      .select("id, title, description")
      .order("order_index", { ascending: true })
      .limit(1)
      .single();
    if (firstModule) {
      return [{
        module_id: firstModule.id,
        title: firstModule.title,
        description: firstModule.description,
        reason: "Start your learning journey here!",
        priority: 1,
      }];
    }
    return [];
  }

  // Get recommendations based on completed modules
  const { data: recs } = await supabase
    .from("module_recommendations")
    .select("recommended_module_id, priority, reason")
    .in("source_module_id", completedIds)
    .order("priority", { ascending: true });

  if (!recs || recs.length === 0) return [];

  // Filter out already completed modules
  const uniqueRecs = recs
    .filter((r) => !completedIds.includes(r.recommended_module_id))
    .reduce((acc, r) => {
      if (!acc.find((a) => a.recommended_module_id === r.recommended_module_id)) {
        acc.push(r);
      }
      return acc;
    }, [] as typeof recs);

  if (uniqueRecs.length === 0) return [];

  // Fetch module details
  const moduleIds = uniqueRecs.map((r) => r.recommended_module_id);
  const { data: modules } = await supabase
    .from("modules")
    .select("id, title, description")
    .in("id", moduleIds);

  if (!modules) return [];

  return uniqueRecs.map((r) => {
    const mod = modules.find((m) => m.id === r.recommended_module_id);
    return {
      module_id: r.recommended_module_id,
      title: mod?.title || "Unknown Module",
      description: mod?.description || null,
      reason: r.reason,
      priority: r.priority,
    };
  }).slice(0, 4);
}

export async function getTestPerformanceSummary(userId: string) {
  const { data } = await supabase
    .from("user_test_results")
    .select("module_id, score, total, passed")
    .eq("user_id", userId);

  return (data || []) as Array<{
    module_id: string;
    score: number;
    total: number;
    passed: boolean;
  }>;
}
