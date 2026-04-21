import {
  CommunityChallenge,
  CommunityChallengeProgress,
  CommunityComment,
  CommunityFriend,
  CommunityFriendRequest,
  CommunityPost,
  CommunityUserSearchResult,
  LeaderboardEntry,
  WorkoutSession
} from "./types";
import { supabase } from "./supabase";

export interface CommunityState {
  friends: CommunityFriend[];
  incomingFriendRequests: CommunityFriendRequest[];
  outgoingFriendRequests: CommunityFriendRequest[];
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

type DbFriendRequest = {
  id: string;
  requester_id: string;
  requester_name: string;
  requester_email: string;
  recipient_id: string;
  recipient_name: string;
  recipient_email: string;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
  responded_at: string | null;
};

type DbUserSearchResult = {
  user_id: string;
  full_name: string;
  email: string;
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

type DbLeaderboardRow = {
  user_id: string;
  user_name: string;
  workouts_this_week: number;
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

function mapFriendRequest(row: DbFriendRequest): CommunityFriendRequest {
  return {
    id: row.id,
    requesterId: row.requester_id,
    requesterName: row.requester_name,
    requesterEmail: row.requester_email,
    recipientId: row.recipient_id,
    recipientName: row.recipient_name,
    recipientEmail: row.recipient_email,
    status: row.status,
    createdAt: row.created_at,
    respondedAt: row.responded_at ?? undefined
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

  const [{ data: friendsData }, { data: requestsData }, { data: postsData }, { data: challengesData }, { data: challengeProgressData }] = await Promise.all([
    supabase
      .from("community_friends")
      .select("id,friend_name,friend_email,added_at,weekly_workouts")
      .eq("user_id", userId)
      .order("added_at", { ascending: false }),
    supabase
      .from("community_friend_requests")
      .select("id,requester_id,requester_name,requester_email,recipient_id,recipient_name,recipient_email,status,created_at,responded_at")
      .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`)
      .order("created_at", { ascending: false }),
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

  const mappedRequests = ((requestsData as DbFriendRequest[] | null) ?? []).map(mapFriendRequest);
  const pendingRequests = mappedRequests.filter((request) => request.status === "pending");

  return {
    friends: ((friendsData as DbFriend[] | null) ?? []).map(mapFriend),
    incomingFriendRequests: pendingRequests.filter((request) => request.recipientId === userId),
    outgoingFriendRequests: pendingRequests.filter((request) => request.requesterId === userId),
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

export async function searchCommunityUserByEmail(
  currentUserId: string,
  email: string
): Promise<CommunityUserSearchResult | null> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    throw new Error("Enter a valid email address.");
  }

  const { data, error } = await supabase.rpc("search_app_user_by_email", {
    search_email: normalizedEmail
  });

  if (error) {
    throw new Error(error.message || "Could not search for user.");
  }

  const row = ((data as DbUserSearchResult[] | null) ?? []).find((candidate) => candidate.user_id !== currentUserId);
  if (!row) {
    return null;
  }

  return {
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email
  };
}

export async function sendFriendRequest(
  requesterId: string,
  requesterName: string,
  requesterEmail: string,
  recipient: CommunityUserSearchResult
): Promise<void> {
  if (requesterId === recipient.userId) {
    throw new Error("You cannot send a friend request to yourself.");
  }

  const normalizedRequesterEmail = requesterEmail.trim().toLowerCase();
  const normalizedRecipientEmail = recipient.email.trim().toLowerCase();

  const [{ data: existingFriend }, { data: existingRequest }] = await Promise.all([
    supabase
      .from("community_friends")
      .select("id")
      .eq("user_id", requesterId)
      .eq("friend_email", normalizedRecipientEmail)
      .maybeSingle(),
    supabase
      .from("community_friend_requests")
      .select("id,status,requester_id,recipient_id")
      .or(
        `and(requester_id.eq.${requesterId},recipient_id.eq.${recipient.userId}),and(requester_id.eq.${recipient.userId},recipient_id.eq.${requesterId})`
      )
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
  ]);

  if (existingFriend?.id) {
    throw new Error("You are already connected with this user.");
  }

  if (existingRequest?.id && existingRequest.status === "pending") {
    throw new Error("A pending friend request already exists between both users.");
  }

  const { error } = await supabase.from("community_friend_requests").upsert(
    {
      requester_id: requesterId,
      requester_name: requesterName.trim() || "User",
      requester_email: normalizedRequesterEmail,
      recipient_id: recipient.userId,
      recipient_name: recipient.fullName.trim() || "User",
      recipient_email: normalizedRecipientEmail,
      status: "pending",
      responded_at: null
    },
    { onConflict: "requester_id,recipient_id" }
  );

  if (error) {
    throw new Error(error.message || "Could not send friend request.");
  }
}

export async function respondToFriendRequest(
  currentUserId: string,
  requestId: string,
  action: "accept" | "reject"
): Promise<void> {
  const { data: requestRow, error: requestError } = await supabase
    .from("community_friend_requests")
    .select("id,requester_id,requester_name,requester_email,recipient_id,recipient_name,recipient_email,status")
    .eq("id", requestId)
    .maybeSingle();

  if (requestError || !requestRow) {
    throw new Error(requestError?.message || "Friend request not found.");
  }
  if (requestRow.recipient_id !== currentUserId) {
    throw new Error("Only the request recipient can respond.");
  }
  if (requestRow.status !== "pending") {
    throw new Error("This friend request has already been handled.");
  }

  const status = action === "accept" ? "accepted" : "rejected";
  const { error: updateError } = await supabase
    .from("community_friend_requests")
    .update({
      status,
      responded_at: new Date().toISOString()
    })
    .eq("id", requestId)
    .eq("recipient_id", currentUserId);

  if (updateError) {
    throw new Error(updateError.message || "Could not update friend request.");
  }

  if (action === "reject") {
    return;
  }

  const requesterName = requestRow.requester_name.trim() || "User";
  const recipientName = requestRow.recipient_name.trim() || "User";
  const requesterEmail = requestRow.requester_email.trim().toLowerCase();
  const recipientEmail = requestRow.recipient_email.trim().toLowerCase();

  const { error: friendshipError } = await supabase.from("community_friends").upsert(
    [
      {
        user_id: requestRow.requester_id,
        friend_name: recipientName,
        friend_email: recipientEmail,
        weekly_workouts: 0
      },
      {
        user_id: requestRow.recipient_id,
        friend_name: requesterName,
        friend_email: requesterEmail,
        weekly_workouts: 0
      }
    ],
    { onConflict: "user_id,friend_email" }
  );

  if (friendshipError) {
    throw new Error(friendshipError.message || "Friend request accepted, but could not finalize friendship.");
  }

  await supabase.from("community_posts").insert({
    user_id: requestRow.recipient_id,
    actor_id: requestRow.requester_id,
    actor_name: requesterName,
    text: `${requesterName} and ${recipientName} are now connected in Fitnez.`
  });
}

export async function cancelOutgoingFriendRequest(currentUserId: string, requestId: string): Promise<void> {
  const { error } = await supabase
    .from("community_friend_requests")
    .delete()
    .eq("id", requestId)
    .eq("requester_id", currentUserId)
    .eq("status", "pending");

  if (error) {
    throw new Error(error.message || "Could not cancel friend request.");
  }
}

export async function removeFriendConnection(
  currentUserId: string,
  currentUserEmail: string,
  friendEmail: string
): Promise<void> {
  const normalizedCurrentEmail = currentUserEmail.trim().toLowerCase();
  const normalizedFriendEmail = friendEmail.trim().toLowerCase();

  const { error: ownDeleteError } = await supabase
    .from("community_friends")
    .delete()
    .eq("user_id", currentUserId)
    .eq("friend_email", normalizedFriendEmail);

  if (ownDeleteError) {
    throw new Error(ownDeleteError.message || "Could not remove friend.");
  }

  const { data: counterpartUser } = await supabase.rpc("search_app_user_by_email", {
    search_email: normalizedFriendEmail
  });
  const counterpartId = ((counterpartUser as DbUserSearchResult[] | null) ?? [])[0]?.user_id;
  if (!counterpartId) {
    return;
  }

  await supabase
    .from("community_friends")
    .delete()
    .eq("user_id", counterpartId)
    .eq("friend_email", normalizedCurrentEmail);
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
  const { data: challenge, error: challengeError } = await supabase
    .from("community_challenges")
    .select("id,title,target_workouts,starts_on,ends_on")
    .eq("id", challengeId)
    .maybeSingle();

  if (challengeError || !challenge) {
    throw new Error(challengeError?.message || "Challenge not found.");
  }

  const now = new Date();
  const startsOn = new Date(challenge.starts_on);
  const endsOn = new Date(challenge.ends_on);
  if (now < startsOn || now > endsOn) {
    throw new Error("This challenge is not active right now.");
  }

  const { data: existingProgress } = await supabase
    .from("community_challenge_progress")
    .select("id,completed_workouts")
    .eq("challenge_id", challengeId)
    .eq("user_id", userId)
    .maybeSingle();

  if ((existingProgress?.completed_workouts ?? 0) >= challenge.target_workouts) {
    throw new Error("Challenge already completed. Great work.");
  }

  const todayStartIso = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  const { data: todayWorkout } = await supabase
    .from("workout_sessions")
    .select("session_id,completed_at")
    .eq("user_id", userId)
    .gte("completed_at", `${todayStartIso}T00:00:00.000Z`)
    .order("completed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!todayWorkout) {
    throw new Error("Complete at least one workout today before logging challenge progress.");
  }

  const { error: logError } = await supabase.from("community_challenge_logs").insert({
    challenge_id: challengeId,
    user_id: userId,
    user_name: userName,
    date_key: todayStartIso,
    workout_session_id: todayWorkout.session_id
  });
  if (logError) {
    if ((logError as { code?: string }).code === "23505") {
      throw new Error("You've already logged this challenge today.");
    }
    throw new Error(logError.message || "Could not log challenge workout.");
  }

  if (!existingProgress) {
    const { error } = await supabase.from("community_challenge_progress").insert({
      challenge_id: challengeId,
      user_id: userId,
      user_name: userName,
      completed_workouts: 1
    });
    if (error) {
      throw new Error(error.message || "Could not update challenge progress.");
    }
  } else {
    const { error } = await supabase
      .from("community_challenge_progress")
      .update({
        completed_workouts: (existingProgress.completed_workouts ?? 0) + 1,
        user_name: userName,
        updated_at: new Date().toISOString()
      })
      .eq("id", existingProgress.id);
    if (error) {
      throw new Error(error.message || "Could not update challenge progress.");
    }
  }

  const nextCompleted = Math.min((existingProgress?.completed_workouts ?? 0) + 1, challenge.target_workouts);
  if (nextCompleted >= challenge.target_workouts) {
    await supabase.from("community_posts").insert({
      user_id: userId,
      actor_id: userId,
      actor_name: userName,
      text: `${userName} completed "${challenge.title}" challenge.`
    });
  }
}

export async function fetchWeeklyLeaderboard(userId: string): Promise<LeaderboardEntry[]> {
  const { data, error } = await supabase.rpc("get_weekly_leaderboard_for_user", {
    target_user_id: userId
  });
  if (error) {
    throw new Error(error.message || "Could not load leaderboard.");
  }
  const rows = (data as DbLeaderboardRow[] | null) ?? [];
  return rows.map((row) => ({
    userId: row.user_id,
    userName: row.user_name,
    workoutsThisWeek: row.workouts_this_week ?? 0
  }));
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
