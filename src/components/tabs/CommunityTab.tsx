import React from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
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
    friendNameInput,
    setFriendNameInput,
    friendEmailInput,
    setFriendEmailInput,
    handleAddFriend,
    friends,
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
    isLoadingCommunity,
    communityMessage
  } = props;

  return (
              <>
                <View style={styles.card}>
                  <View style={styles.recommendationHeader}>
                    <Text style={styles.sectionTitle}>AI Chat Coach</Text>
                    <View style={styles.recommendationHeaderTag}>
                      <Text style={styles.recommendationHeaderTagText}>Live Coach</Text>
                    </View>
                  </View>
                  <View style={[styles.workoutInsightCard, { backgroundColor: "#F8FAFC", borderColor: "#CBD5E1" }]}>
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
                      value={friendNameInput}
                      onChangeText={setFriendNameInput}
                      style={styles.input}
                      placeholder="Friend name"
                      placeholderTextColor={colors.muted}
                    />
                    <TextInput
                      value={friendEmailInput}
                      onChangeText={setFriendEmailInput}
                      style={styles.input}
                      placeholder="Friend email"
                      placeholderTextColor={colors.muted}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity style={styles.secondaryBtn} onPress={() => void handleAddFriend()}>
                      <Text style={styles.secondaryBtnText}>Add Friend</Text>
                    </TouchableOpacity>
                    {friends.map((friend: any) => (
                      <View key={friend.id} style={styles.dailyWorkoutRow}>
                        <Text style={styles.dailyWorkoutName}>{friend.name}</Text>
                        <Text style={styles.dailyWorkoutMeta}>{friend.email}</Text>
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
                      <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>
                        Leaderboard (This Week)
                      </Text>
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
                      const mine = challengeProgress.find(
                        (item: any) => item.challengeId === challenge.id && item.userId === currentUser?.id
                      );
                      const completed = mine?.completedWorkouts ?? 0;
                      return (
                        <View key={challenge.id} style={styles.challengeCard}>
                          <Text style={styles.listItem}>{challenge.title}</Text>
                          <Text style={styles.helper}>{challenge.description}</Text>
                          <Text style={styles.helper}>
                            Progress: {completed}/{challenge.targetWorkouts}
                          </Text>
                          <TouchableOpacity style={styles.secondaryBtn} onPress={() => void handleChallengeWorkout(challenge.id)}>
                            <Text style={styles.secondaryBtnText}>Log Challenge Workout</Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.card}>
                  <View style={[styles.workoutInsightCard, { backgroundColor: "#FAF5FF", borderColor: "#C4B5FD" }]}>
                    <View style={styles.workoutSectionHeadingRow}>
                      <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#EDE9FE" }]}>
                        <Ionicons name="newspaper-outline" size={16} color="#6D28D9" />
                      </View>
                      <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Community Feed</Text>
                    </View>
                    {communityPosts.slice(0, 20).map((post: any) => (
                      <View key={post.id} style={styles.feedCard}>
                        <Text style={styles.listItem}>
                          {post.userName}: {post.text}
                        </Text>
                        <Text style={styles.helper}>{new Date(post.createdAt).toLocaleString()}</Text>
                        <View style={styles.inlineForm}>
                          <TouchableOpacity style={styles.secondaryBtn} onPress={() => void handleToggleLike(post.id)}>
                            <Text style={styles.secondaryBtnText}>
                              {post.likes.includes(currentUser?.id ?? "") ? "Unlike" : "Like"} ({post.likes.length})
                            </Text>
                          </TouchableOpacity>
                        </View>
                        {post.comments.slice(-3).map((comment: any) => (
                          <Text key={comment.id} style={styles.listItem}>
                            - {comment.userName}: {comment.text}
                          </Text>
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
                    ))}
                    {isLoadingCommunity ? <Text style={styles.tintedHelper}>Loading community...</Text> : null}
                    {communityMessage ? <Text style={styles.tintedHelper}>{communityMessage}</Text> : null}
                  </View>
                </View>
              </>
  );
}
