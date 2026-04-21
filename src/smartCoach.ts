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
  progressPercent: number;
  unlockedAt?: string;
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
  const last30 = history.filter(
    (s) => new Date(s.completedAt).getTime() >= Date.now() - 30 * 24 * 60 * 60 * 1000
  ).length;
  const totalWorkouts = history.length;
  const totalVolume = history.reduce((sum, s) => sum + s.totalVolume, 0);

  const progress = (current: number, target: number) => {
    const safeCurrent = Math.max(0, current);
    const safeTarget = Math.max(1, target);
    const percent = Math.min(100, Math.round((safeCurrent / safeTarget) * 100));
    return { value: Math.min(safeCurrent, safeTarget), percent };
  };

  return [
    {
      id: "streak_3",
      title: "3-Day Streak",
      unlocked: currentStreak >= 3,
      progressText: `${progress(currentStreak, 3).value}/3 days`,
      progressPercent: progress(currentStreak, 3).percent
    },
    {
      id: "streak_7",
      title: "7-Day Streak",
      unlocked: currentStreak >= 7,
      progressText: `${progress(currentStreak, 7).value}/7 days`,
      progressPercent: progress(currentStreak, 7).percent
    },
    {
      id: "streak_14",
      title: "14-Day Streak",
      unlocked: currentStreak >= 14,
      progressText: `${progress(currentStreak, 14).value}/14 days`,
      progressPercent: progress(currentStreak, 14).percent
    },
    {
      id: "streak_30",
      title: "30-Day Streak",
      unlocked: currentStreak >= 30,
      progressText: `${progress(currentStreak, 30).value}/30 days`,
      progressPercent: progress(currentStreak, 30).percent
    },
    {
      id: "weekly_goal",
      title: "Weekly Goal",
      unlocked: last7 >= targetDays,
      progressText: `${progress(last7, targetDays).value}/${targetDays} sessions`,
      progressPercent: progress(last7, targetDays).percent
    },
    {
      id: "weekly_overdrive",
      title: "Weekly Overdrive",
      unlocked: last7 >= targetDays + 2,
      progressText: `${progress(last7, targetDays + 2).value}/${targetDays + 2} sessions`,
      progressPercent: progress(last7, targetDays + 2).percent
    },
    {
      id: "volume_50k",
      title: "50k Volume Club",
      unlocked: totalVolume >= 50000,
      progressText: `${Math.round(progress(totalVolume, 50000).value)}/50000 kg`,
      progressPercent: progress(totalVolume, 50000).percent
    },
    {
      id: "volume_100k",
      title: "100k Volume Club",
      unlocked: totalVolume >= 100000,
      progressText: `${Math.round(progress(totalVolume, 100000).value)}/100000 kg`,
      progressPercent: progress(totalVolume, 100000).percent
    },
    {
      id: "volume_250k",
      title: "250k Volume Elite",
      unlocked: totalVolume >= 250000,
      progressText: `${Math.round(progress(totalVolume, 250000).value)}/250000 kg`,
      progressPercent: progress(totalVolume, 250000).percent
    },
    {
      id: "consistency_10",
      title: "10 Workouts",
      unlocked: totalWorkouts >= 10,
      progressText: `${progress(totalWorkouts, 10).value}/10 workouts`,
      progressPercent: progress(totalWorkouts, 10).percent
    },
    {
      id: "consistency_25",
      title: "25 Workouts",
      unlocked: totalWorkouts >= 25,
      progressText: `${progress(totalWorkouts, 25).value}/25 workouts`,
      progressPercent: progress(totalWorkouts, 25).percent
    },
    {
      id: "consistency_50",
      title: "50 Workouts",
      unlocked: totalWorkouts >= 50,
      progressText: `${progress(totalWorkouts, 50).value}/50 workouts`,
      progressPercent: progress(totalWorkouts, 50).percent
    },
    {
      id: "consistency_100",
      title: "100 Workouts",
      unlocked: totalWorkouts >= 100,
      progressText: `${progress(totalWorkouts, 100).value}/100 workouts`,
      progressPercent: progress(totalWorkouts, 100).percent
    },
    {
      id: "month_8",
      title: "8 Sessions / 30 Days",
      unlocked: last30 >= 8,
      progressText: `${progress(last30, 8).value}/8 sessions`,
      progressPercent: progress(last30, 8).percent
    },
    {
      id: "month_16",
      title: "16 Sessions / 30 Days",
      unlocked: last30 >= 16,
      progressText: `${progress(last30, 16).value}/16 sessions`,
      progressPercent: progress(last30, 16).percent
    },
    {
      id: "month_24",
      title: "24 Sessions / 30 Days",
      unlocked: last30 >= 24,
      progressText: `${progress(last30, 24).value}/24 sessions`,
      progressPercent: progress(last30, 24).percent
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
