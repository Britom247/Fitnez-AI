import React, { useEffect, useRef } from "react";
import { Animated, Easing, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export function CommunityTab(props: any) {
  const {
    styles,
    chatMessages,
    chatInput,
    setChatInput,
    colors,
    isAIThinking,
    sendChatMessage,
    friendSearchEmailInput,
    setFriendSearchEmailInput,
    friendSearchResult,
    handleSearchFriendByEmail,
    handleSendFriendRequest,
    incomingFriendRequests,
    outgoingFriendRequests,
    handleRespondToFriendRequest,
    handleCancelOutgoingRequest,
    friends,
    handleRemoveFriend,
    postInput,
    setPostInput,
    handleShareLatestWorkout,
    handleCreatePost,
    communityLeaderboard,
    communityChallenges,
    challengeProgress,
    currentUser,
    handleChallengeWorkout,
    communityPosts,
    handleToggleLike,
    commentDrafts,
    setCommentDrafts,
    handleAddComment,
    handleRefreshCommunity,
    isLoadingCommunity,
    communityMessage
  } = props;

  const rainbowProgress = useRef(new Animated.Value(0)).current;
  const refreshSpin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(rainbowProgress, {
        toValue: 1,
        duration: 5200,
        easing: Easing.linear,
        useNativeDriver: false
      })
    );
    loop.start();
    return () => loop.stop();
  }, [rainbowProgress]);

  const rainbowBorderColor = rainbowProgress.interpolate({
    inputRange: [0, 0.16, 0.33, 0.5, 0.66, 0.83, 1],
    outputRange: ["#60A5FA", "#A78BFA", "#F472B6", "#F59E0B", "#34D399", "#22D3EE", "#60A5FA"]
  });

  useEffect(() => {
    if (!isLoadingCommunity) {
      refreshSpin.stopAnimation();
      refreshSpin.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(refreshSpin, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true
      })
    );
    loop.start();
    return () => {
      loop.stop();
      refreshSpin.stopAnimation();
      refreshSpin.setValue(0);
    };
  }, [isLoadingCommunity, refreshSpin]);

  const refreshSpinInterpolate = refreshSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"]
  });

  return (
    <>
      <View style={styles.card}>
        <View style={styles.recommendationHeader}>
          <Text style={styles.sectionTitle}>AI Chat Coach</Text>
          <View style={styles.recommendationHeaderTag}>
            <Text style={styles.recommendationHeaderTagText}>Live Coach</Text>
          </View>
        </View>
        <Animated.View
          style={{
            marginTop: 10,
            borderRadius: 16,
            borderWidth: 2,
            borderColor: rainbowBorderColor,
            padding: 1
          }}
        >
          <View style={[styles.workoutInsightCard, { marginTop: 0, backgroundColor: "#F8FAFC", borderColor: "#CBD5E1" }]}>
            <View style={styles.workoutSectionHeadingRow}>
              <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#E2E8F0" }]}>
                <Ionicons name="chatbubble-ellipses-outline" size={16} color="#334155" />
              </View>
              <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Talk to your coach</Text>
            </View>
            {chatMessages.slice(-4).map((msg: any, idx: number) => (
              <View key={`${msg.role}_${idx}`} style={styles.dailyWorkoutRow}>
                {msg.role === "coach" ? (
                  <View style={styles.chatRoleRow}>
                    <Ionicons name="sparkles-outline" size={14} color="#92400E" />
                    <Text style={styles.chatRoleText}>Coach</Text>
                  </View>
                ) : (
                  <Text style={styles.dailyWorkoutName}>You</Text>
                )}
                <Text style={styles.dailyWorkoutMeta}>{msg.text}</Text>
              </View>
            ))}
            <TextInput
              value={chatInput}
              onChangeText={setChatInput}
              style={styles.input}
              placeholder="Ask: I only have dumbbells / I have 20 mins / I missed yesterday"
              placeholderTextColor={colors.muted}
            />
            {isAIThinking ? <Text style={styles.tintedHelper}>Coach is thinking...</Text> : null}
            <TouchableOpacity style={styles.primaryBtn} onPress={sendChatMessage}>
              <Text style={styles.primaryBtnText}>Send To Coach</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>

      <View style={styles.card}>
        <View style={[styles.workoutInsightCard, { backgroundColor: "#EEF2FF", borderColor: "#A5B4FC" }]}>
          <View style={styles.workoutSectionHeadingRow}>
            <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#E0E7FF" }]}>
              <Ionicons name="people-outline" size={16} color="#4338CA" />
            </View>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Add Friends</Text>
          </View>
          <TextInput
            value={friendSearchEmailInput}
            onChangeText={setFriendSearchEmailInput}
            style={styles.input}
            placeholder="Search real user by email"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
          />
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => void handleSearchFriendByEmail()}>
            <Text style={styles.secondaryBtnText}>Search User</Text>
          </TouchableOpacity>

          {friendSearchResult ? (
            <View style={styles.dailyWorkoutRow}>
              <Text style={styles.dailyWorkoutName}>{friendSearchResult.fullName}</Text>
              <Text style={styles.dailyWorkoutMeta}>{friendSearchResult.email}</Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleSendFriendRequest()}>
                <Text style={styles.primaryBtnText}>Send Request</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <Text style={styles.tintedHelper}>Incoming requests</Text>
          {incomingFriendRequests.length === 0 ? <Text style={styles.helper}>No incoming friend requests.</Text> : null}
          {incomingFriendRequests.map((request: any) => (
            <View key={request.id} style={styles.dailyWorkoutRow}>
              <Text style={styles.dailyWorkoutName}>{request.requesterName}</Text>
              <Text style={styles.dailyWorkoutMeta}>{request.requesterEmail}</Text>
              <View style={styles.inlineForm}>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleRespondToFriendRequest(request.id, "accept")}>
                  <Text style={styles.primaryBtnText}>Accept</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={() => void handleRespondToFriendRequest(request.id, "reject")}
                >
                  <Text style={styles.secondaryBtnText}>Reject</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          <Text style={styles.tintedHelper}>Outgoing requests</Text>
          {outgoingFriendRequests.length === 0 ? <Text style={styles.helper}>No pending outgoing requests.</Text> : null}
          {outgoingFriendRequests.map((request: any) => (
            <View key={request.id} style={styles.dailyWorkoutRow}>
              <Text style={styles.dailyWorkoutName}>{request.recipientName}</Text>
              <Text style={styles.dailyWorkoutMeta}>{request.recipientEmail}</Text>
              <View style={styles.inlineForm}>
                <Text style={styles.helper}>Pending</Text>
                <TouchableOpacity style={styles.secondaryBtn} onPress={() => void handleCancelOutgoingRequest(request.id)}>
                  <Text style={styles.secondaryBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          <Text style={styles.tintedHelper}>Connected friends</Text>
          {friends.length === 0 ? <Text style={styles.helper}>No connected friends yet.</Text> : null}
          {friends.map((friend: any) => (
            <View key={friend.id} style={styles.dailyWorkoutRow}>
              <Text style={styles.dailyWorkoutName}>{friend.name}</Text>
              <Text style={styles.dailyWorkoutMeta}>{friend.email}</Text>
              <TouchableOpacity style={styles.secondaryBtn} onPress={() => void handleRemoveFriend(friend.email)}>
                <Text style={styles.secondaryBtnText}>Remove Friend</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <View style={[styles.workoutInsightCard, { backgroundColor: "#ECFEFF", borderColor: "#67E8F9" }]}>
          <View style={styles.workoutSectionHeadingRow}>
            <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#CFFAFE" }]}>
              <Ionicons name="share-social-outline" size={16} color="#0E7490" />
            </View>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Share Workouts</Text>
          </View>
          <TextInput
            value={postInput}
            onChangeText={setPostInput}
            style={styles.input}
            placeholder="Share update (optional for latest workout)"
            placeholderTextColor={colors.muted}
          />
          <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleShareLatestWorkout()}>
            <Text style={styles.primaryBtnText}>Share Latest Workout</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => void handleCreatePost()}>
            <Text style={styles.secondaryBtnText}>Post Update</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.card}>
        <View style={[styles.workoutInsightCard, { backgroundColor: "#FFF7ED", borderColor: "#FDBA74" }]}>
          <View style={styles.workoutSectionHeadingRow}>
            <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#FFEDD5" }]}>
              <Ionicons name="podium-outline" size={16} color="#9A3412" />
            </View>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Leaderboard (This Week)</Text>
          </View>
          {communityLeaderboard.map((entry: any, index: number) => (
            <View key={`${entry.userId}_${index}`} style={styles.communityRankRow}>
              <Text style={styles.communityRankPosition}>{index + 1}</Text>
              <Text style={styles.communityRankName}>{entry.userName}</Text>
              <Text style={styles.communityRankValue}>{entry.workoutsThisWeek} workouts</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <View style={[styles.workoutInsightCard, { backgroundColor: "#F0FDF4", borderColor: "#86EFAC" }]}>
          <View style={styles.workoutSectionHeadingRow}>
            <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#DCFCE7" }]}>
              <Ionicons name="flag-outline" size={16} color="#166534" />
            </View>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Challenges</Text>
          </View>
          {communityChallenges.map((challenge: any) => {
            const mine = challengeProgress.find((item: any) => item.challengeId === challenge.id && item.userId === currentUser?.id);
            const completed = mine?.completedWorkouts ?? 0;
            const now = Date.now();
            const startsOn = new Date(challenge.startsOn).getTime();
            const endsOn = new Date(challenge.endsOn).getTime();
            const isActive = now >= startsOn && now <= endsOn;
            const isCompleted = completed >= challenge.targetWorkouts;
            const ctaLabel = isCompleted ? "Challenge Completed" : isActive ? "Log Challenge Workout" : "Challenge Not Active";
            return (
              <View key={challenge.id} style={styles.challengeCard}>
                <Text style={styles.listItem}>{challenge.title}</Text>
                <Text style={styles.helper}>{challenge.description}</Text>
                <Text style={styles.helper}>
                  Progress: {completed}/{challenge.targetWorkouts}
                </Text>
                <Text style={styles.helper}>
                  Window: {new Date(challenge.startsOn).toLocaleDateString()} - {new Date(challenge.endsOn).toLocaleDateString()}
                </Text>
                <TouchableOpacity
                  style={[styles.secondaryBtn, (!isActive || isCompleted) ? styles.disabledBtn : undefined]}
                  disabled={!isActive || isCompleted}
                  onPress={() => void handleChallengeWorkout(challenge.id)}
                >
                  <Text style={styles.secondaryBtnText}>{ctaLabel}</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <View style={[styles.workoutInsightCard, { backgroundColor: "#FAF5FF", borderColor: "#C4B5FD" }]}>
          <View style={styles.recommendationHeader}>
            <View style={styles.workoutSectionHeadingRow}>
              <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#EDE9FE" }]}>
                <Ionicons name="newspaper-outline" size={16} color="#6D28D9" />
              </View>
              <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Community Feed</Text>
            </View>
            <TouchableOpacity style={styles.feedIconBtn} onPress={() => void handleRefreshCommunity()}>
              <Animated.View style={{ transform: [{ rotate: refreshSpinInterpolate }] }}>
                <Ionicons name="refresh" size={18} color="#6D28D9" />
              </Animated.View>
            </TouchableOpacity>
          </View>
          {communityPosts.length === 0 && !isLoadingCommunity ? (
            <View style={styles.feedEmptyCard}>
              <Ionicons name="people-circle-outline" size={26} color="#7C3AED" />
              <Text style={styles.feedEmptyTitle}>No community posts yet</Text>
              <Text style={styles.feedEmptyText}>Share your latest workout or post an update to get the feed moving.</Text>
            </View>
          ) : null}
          {communityPosts.slice(0, 20).map((post: any) => {
            const initials = (post.userName || "U")
              .split(" ")
              .map((part: string) => part[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            const isLikedByMe = post.likes.includes(currentUser?.id ?? "");
            const commentCount = post.comments.length;

            return (
              <View key={post.id} style={styles.feedPostCard}>
                <View style={styles.feedPostHeader}>
                  <View style={styles.feedAvatar}>
                    <Text style={styles.feedAvatarText}>{initials}</Text>
                  </View>
                  <View style={styles.feedHeaderCopy}>
                    <Text style={styles.feedAuthorName}>{post.userName}</Text>
                    <Text style={styles.feedTimeText}>{new Date(post.createdAt).toLocaleString()}</Text>
                  </View>
                  {post.workoutSessionId ? (
                    <View style={styles.feedWorkoutBadge}>
                      <Ionicons name="barbell-outline" size={12} color="#1D4ED8" />
                      <Text style={styles.feedWorkoutBadgeText}>Workout</Text>
                    </View>
                  ) : null}
                </View>

                <Text style={styles.feedBodyText}>{post.text}</Text>

                <View style={styles.feedStatsRow}>
                  <View style={styles.feedStatsGroup}>
                    <View style={styles.feedStatChip}>
                      <Ionicons name="heart-outline" size={12} color="#BE123C" />
                      <Text style={styles.feedStatText}>{post.likes.length} likes</Text>
                    </View>
                    <View style={styles.feedStatChip}>
                      <Ionicons name="chatbubble-outline" size={12} color="#6D28D9" />
                      <Text style={styles.feedStatText}>{commentCount} comments</Text>
                    </View>
                  </View>
                  <TouchableOpacity style={styles.feedLikeIconBtn} onPress={() => void handleToggleLike(post.id)}>
                    <Ionicons name={isLikedByMe ? "heart" : "heart-outline"} size={18} color={isLikedByMe ? "#BE123C" : "#64748B"} />
                  </TouchableOpacity>
                </View>

                {post.comments.slice(-3).map((comment: any) => (
                  <View key={comment.id} style={styles.feedCommentRow}>
                    <Text style={styles.feedCommentAuthor}>{comment.userName}</Text>
                    <Text style={styles.feedCommentText}>{comment.text}</Text>
                  </View>
                ))}

                <TextInput
                  value={commentDrafts[post.id] ?? ""}
                  onChangeText={(value) => setCommentDrafts((prev: any) => ({ ...prev, [post.id]: value }))}
                  style={styles.input}
                  placeholder="Write a comment"
                  placeholderTextColor={colors.muted}
                />
                <TouchableOpacity style={styles.secondaryBtn} onPress={() => void handleAddComment(post.id)}>
                  <Text style={styles.secondaryBtnText}>Comment</Text>
                </TouchableOpacity>
              </View>
            );
          })}
          {isLoadingCommunity ? <Text style={styles.tintedHelper}>Loading community...</Text> : null}
          {communityMessage ? <Text style={styles.tintedHelper}>{communityMessage}</Text> : null}
        </View>
      </View>
    </>
  );
}
