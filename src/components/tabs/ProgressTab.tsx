import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { MetricPill } from "../ui";

type ProgressTabProps = {
  styles: any;
  progress: any;
  workoutHistoryLength: number;
  maxWeeklyVolume: number;
};

export function ProgressTab({ styles, progress, workoutHistoryLength, maxWeeklyVolume }: ProgressTabProps) {
  return (
    <>
      <View style={styles.card}>
        <View style={styles.recommendationHeader}>
          <Text style={styles.sectionTitle}>Progress Snapshot</Text>
          <View style={styles.recommendationHeaderTag}>
            <Text style={styles.recommendationHeaderTagText}>Live Metrics</Text>
          </View>
        </View>
        <View style={styles.workoutInsightCard}>
          <View style={styles.workoutSectionHeadingRow}>
            <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#DBEAFE" }]}>
              <Ionicons name="speedometer-outline" size={16} color="#1D4ED8" />
            </View>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Current Performance</Text>
          </View>
          <View style={styles.metricRow}>
            <MetricPill label="Workouts Completed" value={`${progress.workoutsCompleted}`} containerStyle={styles.metricPill} labelStyle={styles.metricLabel} valueStyle={styles.metricValue} />
            <MetricPill label="Streak" value={`${progress.currentStreak} days`} containerStyle={styles.metricPill} labelStyle={styles.metricLabel} valueStyle={styles.metricValue} />
            <MetricPill label="Total Volume" value={`${Math.round(progress.totalVolumeAllTime)} kg`} containerStyle={styles.metricPill} labelStyle={styles.metricLabel} valueStyle={styles.metricValue} />
            <MetricPill
              label="Strength Increase"
              value={`${progress.strengthIncreasePercent >= 0 ? "+" : ""}${Math.round(progress.strengthIncreasePercent)}%`}
              containerStyle={styles.metricPill}
              labelStyle={styles.metricLabel}
              valueStyle={styles.metricValue}
            />
          </View>
        </View>
      </View>
      <View style={styles.card}>
        <View style={[styles.workoutInsightCard, { backgroundColor: "#EFF6FF", borderColor: "#93C5FD" }]}>
          <View style={styles.workoutSectionHeadingRow}>
            <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#DBEAFE" }]}>
              <Ionicons name="analytics-outline" size={16} color="#1D4ED8" />
            </View>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Weekly Progress</Text>
          </View>
          {progress.weeklyVolume.map((item: any) => (
            <View key={item.label} style={styles.chartRow}>
              <Text style={styles.chartLabel}>{item.label}</Text>
              <View style={styles.chartBarTrack}>
                <View style={[styles.chartBarFill, { width: `${Math.max(6, (item.volume / maxWeeklyVolume) * 100)}%` }]} />
              </View>
              <Text style={styles.chartValue}>{Math.round(item.volume)}</Text>
            </View>
          ))}
          {workoutHistoryLength === 0 ? <Text style={styles.tintedHelper}>No workouts logged yet.</Text> : null}
        </View>
      </View>
      <View style={styles.card}>
        <View style={[styles.workoutInsightCard, { backgroundColor: "#F8FAFC", borderColor: "#CBD5E1" }]}>
          <View style={styles.workoutSectionHeadingRow}>
            <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#E2E8F0" }]}>
              <Ionicons name="sparkles-outline" size={16} color="#334155" />
            </View>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>AI Progress Insight</Text>
          </View>
          <Text style={styles.workoutSummary}>{progress.progressInsight}</Text>
        </View>
      </View>
    </>
  );
}
