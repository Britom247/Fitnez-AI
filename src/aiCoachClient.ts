import { supabase } from "./supabase";
import { AdaptiveAdjustment, CoachRecommendation } from "./smartCoach";
import { UserProfile, WeeklyWorkoutPlan, WorkoutSession } from "./types";

interface AIInsightsPayload {
  adaptive: AdaptiveAdjustment;
  recommendations: CoachRecommendation[];
}

function compactHistory(history: WorkoutSession[]) {
  return history.slice(-8).map((session) => ({
    completedAt: session.completedAt,
    goal: session.goal,
    totalVolume: session.totalVolume,
    totalSets: session.totalSets,
    exercises: session.exerciseLogs.map((log) => ({
      exerciseName: log.exerciseName,
      completedSets: log.completedSets,
      plannedSets: log.plannedSets,
      skipped: log.skipped,
      bestWeightKg: Math.max(...log.sets.map((s) => s.weightKg), 0),
      bestReps: Math.max(...log.sets.map((s) => s.actualReps), 0)
    }))
  }));
}

export async function fetchAIInsights(
  profile: UserProfile,
  weeklyPlan: WeeklyWorkoutPlan,
  history: WorkoutSession[]
): Promise<AIInsightsPayload> {
  const { data, error } = await supabase.functions.invoke("ai-coach", {
    body: {
      mode: "insights",
      profile,
      weeklyPlan,
      history: compactHistory(history)
    }
  });

  if (error) {
    throw new Error(error.message || "AI insights call failed");
  }

  if (!data?.adaptive || !Array.isArray(data?.recommendations)) {
    throw new Error("AI insights response was invalid");
  }

  return data as AIInsightsPayload;
}

export async function fetchAIChatReply(
  message: string,
  profile: UserProfile,
  weeklyPlan: WeeklyWorkoutPlan,
  history: WorkoutSession[],
  chatHistory: Array<{ role: "user" | "coach"; text: string }>
): Promise<string> {
  const { data, error } = await supabase.functions.invoke("ai-coach", {
    body: {
      mode: "chat",
      message,
      profile,
      weeklyPlan,
      history: compactHistory(history),
      chatHistory: chatHistory.slice(-8)
    }
  });

  if (error) {
    throw new Error(error.message || "AI chat call failed");
  }

  const reply = data?.reply;
  if (!reply || typeof reply !== "string") {
    throw new Error("AI chat response was invalid");
  }

  return reply;
}
