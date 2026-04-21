import { supabase } from "./supabase";
import { Badge } from "./smartCoach";

type DbUserBadgeRow = {
  badge_id: string;
  badge_title: string;
  unlocked: boolean;
  unlocked_at: string | null;
  progress_text: string;
  updated_at: string;
};

export type RemoteBadgeState = Record<
  string,
  {
    unlocked: boolean;
    unlockedAt?: string;
    progressText: string;
    title: string;
  }
>;

export async function fetchUserBadgesRemote(userId: string): Promise<RemoteBadgeState> {
  const { data, error } = await supabase
    .from("user_badges")
    .select("badge_id,badge_title,unlocked,unlocked_at,progress_text,updated_at")
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message || "Could not fetch user badges.");
  }

  const rows = (data as DbUserBadgeRow[] | null) ?? [];
  const state: RemoteBadgeState = {};
  for (const row of rows) {
    state[row.badge_id] = {
      unlocked: row.unlocked,
      unlockedAt: row.unlocked_at ?? undefined,
      progressText: row.progress_text,
      title: row.badge_title
    };
  }
  return state;
}

export async function syncUserBadgesRemote(userId: string, computedBadges: Badge[]): Promise<RemoteBadgeState> {
  const existing = await fetchUserBadgesRemote(userId);
  const nowIso = new Date().toISOString();

  const payload = computedBadges.map((badge) => {
    const remote = existing[badge.id];
    const unlocked = Boolean(remote?.unlocked) || badge.unlocked;
    const unlockedAt = remote?.unlockedAt ?? (badge.unlocked ? nowIso : null);
    return {
      user_id: userId,
      badge_id: badge.id,
      badge_title: badge.title,
      unlocked,
      unlocked_at: unlockedAt,
      progress_text: badge.progressText
    };
  });

  const { error } = await supabase.from("user_badges").upsert(payload, {
    onConflict: "user_id,badge_id"
  });
  if (error) {
    throw new Error(error.message || "Could not sync user badges.");
  }

  return fetchUserBadgesRemote(userId);
}

