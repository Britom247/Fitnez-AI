import AsyncStorage from "@react-native-async-storage/async-storage";
import { ProgressMetrics, WorkoutSession } from "./types";

function sessionsKey(userId: string): string {
  return `fitnez_workout_sessions_v1_${userId}`;
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function toDateKey(date: Date): string {
  return startOfDay(date).toISOString().slice(0, 10);
}

function weekdayAbbrevWithPeriod(date: Date): string {
  const labels = ["Sun.", "Mon.", "Tue.", "Wed.", "Thu.", "Fri.", "Sat."];
  return labels[date.getDay()] ?? "Day.";
}

function weekStart(date: Date): Date {
  const d = startOfDay(date);
  const day = d.getDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return d;
}

function formatWeekRangeLabel(start: Date, end: Date): string {
  const startLabel = start.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const endLabel = end.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return `${startLabel}-${endLabel}`;
}

export async function getWorkoutHistory(userId: string): Promise<WorkoutSession[]> {
  const raw = await AsyncStorage.getItem(sessionsKey(userId));
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as WorkoutSession[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveWorkoutSession(userId: string, session: WorkoutSession): Promise<void> {
  const history = await getWorkoutHistory(userId);
  const next = [...history.filter((item) => item.id !== session.id), session].sort(
    (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
  );
  await AsyncStorage.setItem(sessionsKey(userId), JSON.stringify(next));
}

export async function saveWorkoutHistory(userId: string, history: WorkoutSession[]): Promise<void> {
  const ordered = [...history].sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());
  await AsyncStorage.setItem(sessionsKey(userId), JSON.stringify(ordered));
}

export function mergeWorkoutHistory(localHistory: WorkoutSession[], remoteHistory: WorkoutSession[]): WorkoutSession[] {
  const byId = new Map<string, WorkoutSession>();
  for (const session of [...localHistory, ...remoteHistory]) {
    const existing = byId.get(session.id);
    if (!existing) {
      byId.set(session.id, session);
      continue;
    }
    const existingSyncedAt = existing.syncedAt ? new Date(existing.syncedAt).getTime() : 0;
    const incomingSyncedAt = session.syncedAt ? new Date(session.syncedAt).getTime() : 0;
    if (incomingSyncedAt >= existingSyncedAt) {
      byId.set(session.id, session);
    }
  }
  return [...byId.values()].sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());
}

export function getUnsyncedWorkoutSessions(history: WorkoutSession[]): WorkoutSession[] {
  return history.filter((session) => !session.syncedAt);
}

export function markWorkoutSessionSynced(session: WorkoutSession, syncedAt = new Date().toISOString()): WorkoutSession {
  return { ...session, syncedAt };
}

export async function markWorkoutSyncedById(userId: string, sessionId: string, syncedAt = new Date().toISOString()): Promise<void> {
  const history = await getWorkoutHistory(userId);
  const next = history.map((session) => (session.id === sessionId ? { ...session, syncedAt } : session));
  await AsyncStorage.setItem(sessionsKey(userId), JSON.stringify(next));
}

export function calculateProgressMetrics(history: WorkoutSession[]): ProgressMetrics {
  const now = new Date();
  const today = startOfDay(now);
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);

  const sessionsLast7Days = history.filter((s) => new Date(s.completedAt) >= sevenDaysAgo).length;
  const totalVolume30Days = history
    .filter((s) => new Date(s.completedAt) >= thirtyDaysAgo)
    .reduce((sum, session) => sum + session.totalVolume, 0);
  const workoutsCompleted = history.length;
  const totalVolumeAllTime = history.reduce((sum, session) => sum + session.totalVolume, 0);

  const daySet = new Set(history.map((s) => toDateKey(new Date(s.completedAt))));
  let streak = 0;
  const cursor = new Date(today);
  while (daySet.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const weeklyVolume = Array.from({ length: 7 }).map((_, index) => {
    const day = new Date(today);
    day.setDate(day.getDate() - (6 - index));
    const key = toDateKey(day);
    const monthDay = day.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    const label = `${weekdayAbbrevWithPeriod(day)} ${monthDay}`;
    const volume = history
      .filter((s) => toDateKey(new Date(s.completedAt)) === key)
      .reduce((sum, s) => sum + s.totalVolume, 0);
    return { label, volume };
  });

  const weeklyConsistency = Array.from({ length: 4 }).map((_, index) => {
    const end = weekStart(new Date(today));
    end.setDate(end.getDate() - (3 - index) * 7 + 6);
    const start = weekStart(new Date(end));
    const sessions = history.filter((s) => {
      const d = new Date(s.completedAt);
      return d >= start && d <= end;
    }).length;
    return {
      label: formatWeekRangeLabel(start, end),
      sessions
    };
  });

  const weeklyWeightLifted = Array.from({ length: 4 }).map((_, index) => {
    const end = weekStart(new Date(today));
    end.setDate(end.getDate() - (3 - index) * 7 + 6);
    const start = weekStart(new Date(end));
    const weight = history
      .filter((s) => {
        const d = new Date(s.completedAt);
        return d >= start && d <= end;
      })
      .reduce((sum, session) => sum + session.totalVolume, 0);
    return {
      label: formatWeekRangeLabel(start, end),
      weight
    };
  });

  const recent14Start = new Date(today);
  recent14Start.setDate(recent14Start.getDate() - 13);
  const prev14Start = new Date(today);
  prev14Start.setDate(prev14Start.getDate() - 27);
  const prev14End = new Date(today);
  prev14End.setDate(prev14End.getDate() - 14);

  const recentTopWeight = history
    .filter((s) => new Date(s.completedAt) >= recent14Start)
    .flatMap((s) => s.exerciseLogs.flatMap((e) => e.sets.map((set) => set.weightKg)))
    .reduce((max, w) => Math.max(max, w), 0);
  const prevTopWeight = history
    .filter((s) => {
      const d = new Date(s.completedAt);
      return d >= prev14Start && d <= prev14End;
    })
    .flatMap((s) => s.exerciseLogs.flatMap((e) => e.sets.map((set) => set.weightKg)))
    .reduce((max, w) => Math.max(max, w), 0);

  const strengthIncreasePercent =
    prevTopWeight > 0 ? ((recentTopWeight - prevTopWeight) / prevTopWeight) * 100 : recentTopWeight > 0 ? 100 : 0;

  const prMap = new Map<string, { exerciseName: string; bestWeightKg: number; bestVolume: number; bestReps: number }>();
  for (const session of history) {
    for (const exercise of session.exerciseLogs) {
      if (exercise.skipped || exercise.sets.length === 0) {
        continue;
      }
      const current = prMap.get(exercise.exerciseId);
      const bestWeightKg = Math.max(...exercise.sets.map((s) => s.weightKg), 0);
      const bestReps = Math.max(...exercise.sets.map((s) => s.actualReps), 0);
      const bestVolume = exercise.volume;
      if (!current) {
        prMap.set(exercise.exerciseId, {
          exerciseName: exercise.exerciseName,
          bestWeightKg,
          bestVolume,
          bestReps
        });
      } else {
        prMap.set(exercise.exerciseId, {
          exerciseName: exercise.exerciseName,
          bestWeightKg: Math.max(current.bestWeightKg, bestWeightKg),
          bestVolume: Math.max(current.bestVolume, bestVolume),
          bestReps: Math.max(current.bestReps, bestReps)
        });
      }
    }
  }

  const prs = [...prMap.values()].sort((a, b) => b.bestVolume - a.bestVolume).slice(0, 5);
  const avgWeeklyVolume =
    weeklyVolume.reduce((sum, day) => sum + day.volume, 0) / Math.max(weeklyVolume.length, 1);
  const progressInsight =
    sessionsLast7Days >= 3
      ? `Strong consistency this week. Avg daily volume is ${Math.round(avgWeeklyVolume)} kg.`
      : "Build momentum: target at least 3 sessions this week to improve progression.";

  return {
    workoutsCompleted,
    currentStreak: streak,
    totalVolumeAllTime,
    strengthIncreasePercent,
    sessionsLast7Days,
    totalVolume30Days,
    weeklyVolume,
    weeklyConsistency,
    weeklyWeightLifted,
    prs,
    progressInsight
  };
}
