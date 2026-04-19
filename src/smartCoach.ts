import { UserProfile, WeeklyWorkoutPlan, WorkoutSession } from "./types";

export interface CoachRecommendation {
  title: string;
  detail: string;
}

export interface AdaptiveAdjustment {
  summary: string;
  changes: string[];
}

export interface Badge {
  id: string;
  title: string;
  unlocked: boolean;
  progressText: string;
}

function parseDaysPerWeek(schedule: UserProfile["schedule"]): number {
  if (schedule.startsWith("2")) return 2;
  if (schedule.startsWith("3")) return 3;
  if (schedule.startsWith("4")) return 4;
  return 5;
}

function firstNumber(value: string): number {
  const found = value.match(/\d+/);
  return found ? parseInt(found[0], 10) : 10;
}

export function getAdaptiveAdjustment(history: WorkoutSession[]): AdaptiveAdjustment {
  const last = history[history.length - 1];
  if (!last) {
    return {
      summary: "No completed workout yet.",
      changes: ["Complete your first session to unlock adaptive suggestions."]
    };
  }

  const completedExercises = last.exerciseLogs.filter((log) => !log.skipped);
  const completionRate =
    last.exerciseLogs.length === 0 ? 0 : completedExercises.length / Math.max(last.exerciseLogs.length, 1);
  const totalCompletedSets = completedExercises.reduce((sum, log) => sum + log.completedSets, 0);
  const avgWeight =
    completedExercises
      .flatMap((log) => log.sets)
      .reduce((sum, set) => sum + set.weightKg, 0) / Math.max(completedExercises.flatMap((log) => log.sets).length, 1);

  const changes: string[] = [];
  if (completionRate >= 0.85 && totalCompletedSets >= 12) {
    changes.push("You completed most of your plan. Increase load by 2.5kg on your primary lift.");
    changes.push("Add 1 set to your first compound exercise next session.");
  } else if (completionRate <= 0.5) {
    changes.push("You skipped several movements. Swap one exercise for a simpler variation.");
    changes.push("Reduce total sets by 20% for your next session to recover.");
  } else {
    changes.push("Maintain current load and focus on cleaner reps before progressing.");
  }

  if (avgWeight > 0 && history.length >= 4) {
    const recent = history.slice(-4);
    const avgRecentVolume = recent.reduce((sum, s) => sum + s.totalVolume, 0) / recent.length;
    const avgOlderVolume =
      history.length > 4 ? history.slice(Math.max(0, history.length - 8), -4).reduce((sum, s) => sum + s.totalVolume, 0) / 4 : 0;
    if (avgOlderVolume > 0 && avgRecentVolume < avgOlderVolume * 0.8) {
      changes.push("Performance dipped over recent sessions. Suggest a deload week at 70% volume.");
    }
  }

  return {
    summary: "Adaptive AI adjustment ready.",
    changes
  };
}

export function getSmartRecommendations(profile: UserProfile, history: WorkoutSession[], weeklyPlan: WeeklyWorkoutPlan): CoachRecommendation[] {
  const targetDays = parseDaysPerWeek(profile.schedule);
  const last7 = history.filter(
    (s) => new Date(s.completedAt).getTime() >= Date.now() - 7 * 24 * 60 * 60 * 1000
  ).length;
  const recommendations: CoachRecommendation[] = [];

  if (last7 === 0) {
    recommendations.push({
      title: "Restart rhythm",
      detail: "No sessions in the last 7 days. Start with Day 1 and keep it moderate."
    });
  } else if (last7 < targetDays) {
    recommendations.push({
      title: "Volume increase",
      detail: `You completed ${last7}/${targetDays} planned sessions. Add one short session this week.`
    });
  } else {
    recommendations.push({
      title: "Recovery first",
      detail: "You hit your weekly goal. Take a rest day or do light mobility."
    });
  }

  const skippedRecently = history
    .slice(-3)
    .flatMap((s) => s.exerciseLogs)
    .filter((e) => e.skipped).length;
  if (skippedRecently >= 2) {
    recommendations.push({
      title: "Workout swap",
      detail: "You skipped some exercises recently. Swap one movement to a preferred alternative."
    });
  }

  if (history.length >= 5) {
    const recent5 = history.slice(-5);
    const avgVolume = recent5.reduce((sum, s) => sum + s.totalVolume, 0) / 5;
    if (avgVolume > 12000) {
      recommendations.push({
        title: "Deload suggestion",
        detail: "Training load is high. Plan a deload week with 60-70% of current volume."
      });
    }
  }

  recommendations.push({
    title: "Today's focus",
    detail: `Do your ${weeklyPlan.days[0]?.dayLabel ?? "Day 1"} workout, focusing on form and technique over rushing reps.`
  });

  return recommendations;
}

export function getMotivationBadges(profile: UserProfile, history: WorkoutSession[], currentStreak: number): Badge[] {
  const targetDays = parseDaysPerWeek(profile.schedule);
  const last7 = history.filter(
    (s) => new Date(s.completedAt).getTime() >= Date.now() - 7 * 24 * 60 * 60 * 1000
  ).length;
  const totalVolume = history.reduce((sum, s) => sum + s.totalVolume, 0);

  return [
    {
      id: "streak_3",
      title: "3-Day Streak",
      unlocked: currentStreak >= 3,
      progressText: `${Math.min(currentStreak, 3)}/3 days`
    },
    {
      id: "weekly_goal",
      title: "Weekly Goal",
      unlocked: last7 >= targetDays,
      progressText: `${Math.min(last7, targetDays)}/${targetDays} sessions`
    },
    {
      id: "volume_50k",
      title: "50k Volume Club",
      unlocked: totalVolume >= 50000,
      progressText: `${Math.round(totalVolume)}/50000 kg`
    },
    {
      id: "consistency_10",
      title: "10 Workouts",
      unlocked: history.length >= 10,
      progressText: `${Math.min(history.length, 10)}/10 workouts`
    }
  ];
}

export function getChatCoachResponse(input: string, profile: UserProfile, weeklyPlan: WeeklyWorkoutPlan, history: WorkoutSession[]): string {
  const text = input.toLowerCase();
  if (!text.trim()) {
    return "Ask me about today's workout, equipment constraints, or time limits.";
  }

  if (text.includes("what should i train today") || text.includes("train today")) {
    const day = weeklyPlan.days[0];
    return `Train ${day.dayLabel}: ${day.title}. Start with ${day.exercises[0]?.name} and keep rest at ${day.exercises[0]?.restSeconds}s.`;
  }
  if (text.includes("dumbbell")) {
    return "Use a dumbbell-only session: Goblet Squat, Single-Arm Row, Push-Up, Lunges, Plank. Keep 3-4 sets each.";
  }
  if (text.includes("20 min") || text.includes("20 mins") || text.includes("20 minutes")) {
    return "Do a 20-minute condensed workout: 3 exercises, 3 sets each, 45-60s rest. Focus on compound movements.";
  }
  if (text.includes("missed yesterday")) {
    return "No stress. Shift the plan forward by one day and reduce volume by 10% for your next workout.";
  }
  if (text.includes("rest") || text.includes("deload")) {
    const recent = history.slice(-3).reduce((sum, s) => sum + s.totalVolume, 0);
    if (recent > 18000) {
      return "You’re accumulating high fatigue. Take a rest day or run a deload session at 60-70% effort.";
    }
    return "You can train today. Keep intensity moderate and focus on form quality.";
  }

  return `Based on your goal (${profile.goal}) and setup (${profile.equipmentAvailable}), prioritize consistency: ${weeklyPlan.days[0]?.title} is your next best session.`;
}
