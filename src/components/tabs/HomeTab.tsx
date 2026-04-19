import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { MetricPill } from "../ui";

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
  onGoWorkout
}: HomeTabProps) {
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
