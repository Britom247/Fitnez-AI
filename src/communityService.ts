import {
  CommunityChallenge,
  CommunityChallengeProgress,
  CommunityComment,
  CommunityFriend,
  CommunityPost,
  LeaderboardEntry,
  WorkoutSession
} from "./types";
import { supabase } from "./supabase";

export interface CommunityState {
  friends: CommunityFriend[];
  posts: CommunityPost[];
  challenges: CommunityChallenge[];
  challengeProgress: CommunityChallengeProgress[];
}

const defaultChallenges: CommunityChallenge[] = [
  {
    id: "challenge_consistency_7",
    title: "7-Workout Consistency Challenge",
    description: "Complete 7 workouts before the end of the week.",
    targetWorkouts: 7,
    startsOn: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    endsOn: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "challenge_strength_4",
    title: "Strength Sprint",
    description: "Complete 4 focused strength sessions this week.",
    targetWorkouts: 4,
    startsOn: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    endsOn: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()
  }
];

type DbFriend = {
  id: string;
  friend_name: string;
  friend_email: string;
  added_at: string;
  weekly_workouts: number;
};

type DbPost = {
  id: string;
  actor_id: string;
  actor_name: string;
  text: string;
  workout_session_id: string | null;
  created_at: string;
};

type DbLike = {
  post_id: string;
  user_id: string;
};

type DbComment = {
  id: string;
  post_id: string;
  user_id: string;
  user_name: string;
  text: string;
  created_at: string;
};

type DbChallenge = {
  id: string;
  title: string;
  description: string;
  target_workouts: number;
  starts_on: string;
  ends_on: string;
};

type DbChallengeProgress = {
  challenge_id: string;
  user_id: string;
  user_name: string;
  completed_workouts: number;
  updated_at: string;
};

async function ensureDefaultChallenges(): Promise<void> {
  const payload = defaultChallenges.map((challenge) => ({
    id: challenge.id,
    title: challenge.title,
    description: challenge.description,
    target_workouts: challenge.targetWorkouts,
    starts_on: challenge.startsOn,
    ends_on: challenge.endsOn
  }));

  await supabase.from("community_challenges").upsert(payload, { onConflict: "id" });
}

function mapFriend(row: DbFriend): CommunityFriend {
  return {
    id: row.id,
    name: row.friend_name,
    email: row.friend_email,
    addedAt: row.added_at,
    weeklyWorkouts: row.weekly_workouts
  };
}

function mapPost(row: DbPost, likesByPost: Map<string, string[]>, commentsByPost: Map<string, CommunityComment[]>): CommunityPost {
  return {
    id: row.id,
    userId: row.actor_id,
    userName: row.actor_name,
    text: row.text,
    workoutSessionId: row.workout_session_id ?? undefined,
    createdAt: row.created_at,
    likes: likesByPost.get(row.id) ?? [],
    comments: commentsByPost.get(row.id) ?? []
  };
}

export async function getCommunityState(userId: string): Promise<CommunityState> {
  await ensureDefaultChallenges();

  const [{ data: friendsData }, { data: postsData }, { data: challengesData }, { data: challengeProgressData }] = await Promise.all([
    supabase
      .from("community_friends")
      .select("id,friend_name,friend_email,added_at,weekly_workouts")
      .eq("user_id", userId)
      .order("added_at", { ascending: false }),
    supabase
      .from("community_posts")
      .select("id,actor_id,actor_name,text,workout_session_id,created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("community_challenges")
      .select("id,title,description,target_workouts,starts_on,ends_on")
      .order("starts_on", { ascending: true }),
    supabase
      .from("community_challenge_progress")
      .select("challenge_id,user_id,user_name,completed_workouts,updated_at")
      .eq("user_id", userId)
  ]);

  const posts = (postsData as DbPost[] | null) ?? [];
  const postIds = posts.map((post) => post.id);

  let likesByPost = new Map<string, string[]>();
  let commentsByPost = new Map<string, CommunityComment[]>();

  if (postIds.length > 0) {
    const [{ data: likesData }, { data: commentsData }] = await Promise.all([
      supabase.from("community_post_likes").select("post_id,user_id").in("post_id", postIds),
      supabase.from("community_post_comments").select("id,post_id,user_id,user_name,text,created_at").in("post_id", postIds)
    ]);

    for (const like of ((likesData as DbLike[] | null) ?? [])) {
      const current = likesByPost.get(like.post_id) ?? [];
      likesByPost.set(like.post_id, [...current, like.user_id]);
    }

    for (const comment of ((commentsData as DbComment[] | null) ?? [])) {
      const mapped: CommunityComment = {
        id: comment.id,
        userId: comment.user_id,
        userName: comment.user_name,
        text: comment.text,
        createdAt: comment.created_at
      };
      const current = commentsByPost.get(comment.post_id) ?? [];
      commentsByPost.set(comment.post_id, [...current, mapped]);
    }
  }

  return {
    friends: ((friendsData as DbFriend[] | null) ?? []).map(mapFriend),
    posts: posts.map((post) => mapPost(post, likesByPost, commentsByPost)),
    challenges: ((challengesData as DbChallenge[] | null) ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      targetWorkouts: row.target_workouts,
      startsOn: row.starts_on,
      endsOn: row.ends_on
    })),
    challengeProgress: ((challengeProgressData as DbChallengeProgress[] | null) ?? []).map((row) => ({
      challengeId: row.challenge_id,
      userId: row.user_id,
      userName: row.user_name,
      completedWorkouts: row.completed_workouts,
      updatedAt: row.updated_at
    }))
  };
}

export async function addFriend(userId: string, name: string, email: string): Promise<CommunityFriend> {
  const friendPayload = {
    user_id: userId,
    friend_name: name.trim(),
    friend_email: email.trim().toLowerCase(),
    weekly_workouts: 0
  };

  const { data, error } = await supabase
    .from("community_friends")
    .upsert(friendPayload, { onConflict: "user_id,friend_email" })
    .select("id,friend_name,friend_email,added_at,weekly_workouts")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Could not add friend.");
  }

  await supabase.from("community_posts").insert({
    user_id: userId,
    actor_id: data.id,
    actor_name: data.friend_name,
    text: `${data.friend_name} joined your Fitnez circle.`
  });

  return mapFriend(data as DbFriend);
}

export async function shareWorkoutPost(
  userId: string,
  userName: string,
  workout: WorkoutSession,
  customText: string
): Promise<CommunityPost> {
  const text = customText.trim() || `${userName} completed ${workout.planTitle} (${workout.totalSets} sets).`;
  const { data, error } = await supabase
    .from("community_posts")
    .insert({
      user_id: userId,
      actor_id: userId,
      actor_name: userName,
      text,
      workout_session_id: workout.id
    })
    .select("id,actor_id,actor_name,text,workout_session_id,created_at")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Could not share workout.");
  }

  return {
    id: data.id,
    userId: data.actor_id,
    userName: data.actor_name,
    text: data.text,
    workoutSessionId: data.workout_session_id ?? undefined,
    createdAt: data.created_at,
    likes: [],
    comments: []
  };
}

export async function createTextPost(userId: string, userName: string, text: string): Promise<CommunityPost> {
  const { data, error } = await supabase
    .from("community_posts")
    .insert({
      user_id: userId,
      actor_id: userId,
      actor_name: userName,
      text: text.trim()
    })
    .select("id,actor_id,actor_name,text,workout_session_id,created_at")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Could not create post.");
  }

  return {
    id: data.id,
    userId: data.actor_id,
    userName: data.actor_name,
    text: data.text,
    workoutSessionId: data.workout_session_id ?? undefined,
    createdAt: data.created_at,
    likes: [],
    comments: []
  };
}

export async function togglePostLike(userId: string, postId: string): Promise<void> {
  const { data: existing } = await supabase
    .from("community_post_likes")
    .select("id")
    .eq("post_id", postId)
    .eq("user_id", userId)
    .maybeSingle();

  if (existing?.id) {
    const { error } = await supabase.from("community_post_likes").delete().eq("id", existing.id);
    if (error) {
      throw new Error(error.message || "Could not unlike post.");
    }
    return;
  }

  const { error } = await supabase.from("community_post_likes").insert({
    post_id: postId,
    user_id: userId
  });
  if (error) {
    throw new Error(error.message || "Could not like post.");
  }
}

export async function addPostComment(
  userId: string,
  userName: string,
  postId: string,
  text: string
): Promise<CommunityComment | null> {
  const { data, error } = await supabase
    .from("community_post_comments")
    .insert({
      post_id: postId,
      user_id: userId,
      user_name: userName,
      text: text.trim()
    })
    .select("id,user_id,user_name,text,created_at")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Could not add comment.");
  }

  return {
    id: data.id,
    userId: data.user_id,
    userName: data.user_name,
    text: data.text,
    createdAt: data.created_at
  };
}

export async function incrementChallengeProgress(
  userId: string,
  userName: string,
  challengeId: string
): Promise<void> {
  const { data: existing } = await supabase
    .from("community_challenge_progress")
    .select("id,completed_workouts")
    .eq("challenge_id", challengeId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!existing) {
    const { error } = await supabase.from("community_challenge_progress").insert({
      challenge_id: challengeId,
      user_id: userId,
      user_name: userName,
      completed_workouts: 1
    });
    if (error) {
      throw new Error(error.message || "Could not update challenge progress.");
    }
    return;
  }

  const { error } = await supabase
    .from("community_challenge_progress")
    .update({
      completed_workouts: (existing.completed_workouts ?? 0) + 1,
      user_name: userName,
      updated_at: new Date().toISOString()
    })
    .eq("id", existing.id);
  if (error) {
    throw new Error(error.message || "Could not update challenge progress.");
  }
}

export function buildLeaderboard(
  userId: string,
  userName: string,
  state: CommunityState,
  workoutHistory: WorkoutSession[]
): LeaderboardEntry[] {
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const selfWorkouts = workoutHistory.filter((session) => new Date(session.completedAt).getTime() >= weekAgo).length;
  const workoutPostCountByUser = new Map<string, number>();
  for (const post of state.posts) {
    if (!post.workoutSessionId) {
      continue;
    }
    const withinWeek = new Date(post.createdAt).getTime() >= weekAgo;
    if (!withinWeek) {
      continue;
    }
    workoutPostCountByUser.set(post.userName, (workoutPostCountByUser.get(post.userName) ?? 0) + 1);
  }

  const fromFeed: LeaderboardEntry[] = [...workoutPostCountByUser.entries()].map(([name, count]) => ({
    userId: name.toLowerCase().replace(/\s+/g, "_"),
    userName: name,
    workoutsThisWeek: count
  }));
  const fromFriends: LeaderboardEntry[] = state.friends.map((friend) => ({
    userId: friend.id,
    userName: friend.name,
    workoutsThisWeek: friend.weeklyWorkouts
  }));
  const base: LeaderboardEntry[] = [{ userId, userName, workoutsThisWeek: selfWorkouts }, ...fromFeed, ...fromFriends];

  const dedup = new Map<string, LeaderboardEntry>();
  for (const row of base) {
    const existing = dedup.get(row.userName);
    if (!existing || row.workoutsThisWeek > existing.workoutsThisWeek) {
      dedup.set(row.userName, row);
    }
  }

  return [...dedup.values()].sort((a, b) => b.workoutsThisWeek - a.workoutsThisWeek).slice(0, 15);
}
