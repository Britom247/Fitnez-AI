import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { MetricPill } from "../ui";
import { Badge } from "../../smartCoach";

type HomeTabProps = {
  styles: any;
  profileName: string;
  weekTitle: string;
  accountEmail: string;
  progress: {
    currentStreak: number;
    sessionsLast7Days: number;
    totalVolume30Days: number;
  };
  recommendations: Array<{ title: string; detail: string }>;
  recommendationPalette: ReadonlyArray<{ bg: string; border: string; iconBg: string; iconColor: string }>;
  recommendationIcon: (title: string) => keyof typeof Ionicons.glyphMap;
  onGoWorkout: () => void;
  badges: Badge[];
  badgeHighlights: Badge[];
};

export function HomeTab({
  styles,
  profileName,
  weekTitle,
  accountEmail,
  progress,
  recommendations,
  recommendationPalette,
  recommendationIcon,
  onGoWorkout,
  badges,
  badgeHighlights
}: HomeTabProps) {
  const unlockedCount = badges.filter((badge) => badge.unlocked).length;
  const isBadgeNew = (unlockedAt?: string) =>
    Boolean(unlockedAt && Date.now() - new Date(unlockedAt).getTime() <= 24 * 60 * 60 * 1000);

  return (
    <>
      <View style={styles.card}>
        <Text style={styles.welcome}>Hi {profileName}, welcome back.</Text>
        <Text style={styles.planTitle}>{weekTitle}</Text>
        <Text style={styles.accountLine}>Signed in as: {accountEmail}</Text>
        <View style={styles.metricRow}>
          <MetricPill
            label="Current Streak"
            value={`${progress.currentStreak} days`}
            containerStyle={styles.metricPill}
            labelStyle={styles.metricLabel}
            valueStyle={styles.metricValue}
          />
          <MetricPill
            label="Sessions (7d)"
            value={`${progress.sessionsLast7Days}`}
            containerStyle={styles.metricPill}
            labelStyle={styles.metricLabel}
            valueStyle={styles.metricValue}
          />
          <MetricPill
            label="Volume (30d)"
            value={`${Math.round(progress.totalVolume30Days)} kg`}
            containerStyle={styles.metricPill}
            labelStyle={styles.metricLabel}
            valueStyle={styles.metricValue}
          />
        </View>
        <TouchableOpacity style={styles.primaryBtn} onPress={onGoWorkout}>
          <Text style={styles.primaryBtnText}>Go To Workout Tab</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.recommendationHeader}>
          <Text style={styles.sectionTitle}>My Badges</Text>
          <View style={styles.recommendationHeaderTag}>
            <Text style={styles.recommendationHeaderTagText}>
              {unlockedCount}/{badges.length} unlocked
            </Text>
          </View>
        </View>
        {badgeHighlights.length === 0 ? (
          <Text style={styles.helper}>No unlocked badges yet. Keep showing up.</Text>
        ) : (
          badgeHighlights.map((badge) => (
            <View key={badge.id} style={styles.progressBadgeRow}>
              <View style={styles.progressBadgeTitleRow}>
                <Text style={styles.progressBadgeTitle}>{badge.title}</Text>
                {isBadgeNew(badge.unlockedAt) ? (
                  <View style={styles.badgeNewChip}>
                    <Text style={styles.badgeNewChipText}>New</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.progressBadgeState, badge.unlocked && styles.progressBadgeStateUnlocked]}>
                {badge.unlocked ? "Unlocked" : "In progress"} - {badge.progressText}
              </Text>
              {badge.unlockedAt ? <Text style={styles.helper}>Unlocked on {new Date(badge.unlockedAt).toLocaleDateString()}</Text> : null}
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <View style={styles.recommendationHeader}>
          <Text style={styles.sectionTitle}>Smart Recommendations</Text>
          <View style={styles.recommendationHeaderTag}>
            <Text style={styles.recommendationHeaderTagText}>AI Guided</Text>
          </View>
        </View>
        <Text style={styles.helper}>Prioritized suggestions to keep progress strong this week.</Text>
        <View style={styles.recommendationList}>
          {recommendations.map((item, index) => {
            const palette = recommendationPalette[index % recommendationPalette.length];
            return (
              <View
                key={item.title}
                style={[
                  styles.recommendationCard,
                  {
                    backgroundColor: palette.bg,
                    borderColor: palette.border
                  }
                ]}
              >
                <View style={[styles.recommendationIconWrap, { backgroundColor: palette.iconBg }]}>
                  <Ionicons name={recommendationIcon(item.title)} size={16} color={palette.iconColor} />
                </View>
                <View style={styles.recommendationCopyWrap}>
                  <Text style={[styles.recommendationTitle, styles.lightPanelHeadingText]}>{item.title}</Text>
                  <Text style={styles.recommendationDetail}>{item.detail}</Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </>
  );
}
