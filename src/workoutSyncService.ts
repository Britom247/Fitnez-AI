import { supabase } from "./supabase";
import { WorkoutSession } from "./types";

type DbWorkoutSession = {
  session_id: string;
  completed_at: string;
  payload: WorkoutSession;
  synced_at: string;
};

export async function fetchWorkoutSessionsRemote(userId: string): Promise<WorkoutSession[]> {
  const { data, error } = await supabase
    .from("workout_sessions")
    .select("session_id,completed_at,payload,synced_at")
    .eq("user_id", userId)
    .order("completed_at", { ascending: true });

  if (error) {
    throw new Error(error.message || "Unable to fetch remote workouts.");
  }

  return ((data as DbWorkoutSession[] | null) ?? []).map((row) => ({
    ...row.payload,
    id: row.session_id,
    syncedAt: row.synced_at
  }));
}

export async function upsertWorkoutSessionRemote(userId: string, session: WorkoutSession): Promise<string> {
  const syncedAt = new Date().toISOString();
  const payload = {
    user_id: userId,
    session_id: session.id,
    completed_at: session.completedAt,
    synced_at: syncedAt,
    payload: {
      ...session,
      syncedAt
    }
  };
  const { error } = await supabase.from("workout_sessions").upsert(payload, {
    onConflict: "user_id,session_id"
  });

  if (error) {
    throw new Error(error.message || "Unable to sync workout.");
  }
  return syncedAt;
}
