import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  DailyHealthSummary,
  HealthInsight,
  HealthIntegrationConfig,
  HealthSyncStatus
} from "../../types";
import {
  generateHealthInsights,
  getDailyHealthSummary,
  getHealthConfig,
  getHealthSyncStatus
} from "../../healthService";
import {
  fetchHealthDataFromBackend,
  fetchFromGoogleFit,
  fetchFromAppleHealth
} from "../../healthSyncService";

type HealthInsightsCardProps = {
  styles: any;
  colors: any;
  userId?: string;
};

export function HealthInsightsCard({ styles, colors, userId }: HealthInsightsCardProps) {
  const [healthData, setHealthData] = useState<DailyHealthSummary | null>(null);
  const [insights, setInsights] = useState<HealthInsight[]>([]);
  const [config, setConfig] = useState<HealthIntegrationConfig | null>(null);
  const [syncStatus, setSyncStatus] = useState<HealthSyncStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  // Load health data on mount
  useEffect(() => {
    loadHealthData();
  }, [userId]);

  const loadHealthData = useCallback(async () => {
    try {
      setIsLoading(true);
      const today = new Date().toISOString().split("T")[0];

      // Load from backend first (cloud source of truth), fall back to local
      let health: DailyHealthSummary | null = null;
      
      if (userId) {
        health = await fetchHealthDataFromBackend(userId, today);
      }
      
      // If not in backend, try local storage
      if (!health) {
        health = await getDailyHealthSummary(today);
      }

      const [cfg, sync] = await Promise.all([
        getHealthConfig(),
        getHealthSyncStatus()
      ]);

      setHealthData(health);
      setConfig(cfg);
      setSyncStatus(sync);

      if (health) {
        const generatedInsights = generateHealthInsights(health);
        setInsights(generatedInsights);
      }
    } catch (error) {
      console.error("Failed to load health data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  const handleGoogleFitSync = useCallback(async () => {
    if (!userId) {
      console.warn("User ID required for Google Fit sync");
      return;
    }
    
    setIsSyncing(true);
    try {
      const today = new Date().toISOString().split("T")[0];
      console.log("🔄 Fetching real Google Fit data...");
      
      // Fetch real data from Google Fit API
      const result = await fetchFromGoogleFit(userId, today);
      
      if (result) {
        console.log("✅ Successfully fetched real Google Fit data");
        await loadHealthData();
      } else {
        console.warn("⚠️ Google Fit API returned no data - user may need to authenticate");
      }
    } catch (error) {
      console.error("❌ Google Fit sync failed:", error);
    } finally {
      setIsSyncing(false);
    }
  }, [userId, loadHealthData]);

  const handleAppleHealthSync = useCallback(async () => {
    if (!userId) {
      console.warn("User ID required for Apple Health sync");
      return;
    }
    
    setIsSyncing(true);
    try {
      const today = new Date().toISOString().split("T")[0];
      console.log("🔄 Fetching real Apple HealthKit data...");
      
      // Fetch real data from Apple HealthKit
      const result = await fetchFromAppleHealth(userId, today);
      
      if (result) {
        console.log("✅ Successfully fetched real Apple HealthKit data");
        await loadHealthData();
      } else {
        console.warn("⚠️ Apple HealthKit returned no data - user may need to enable permissions");
      }
    } catch (error) {
      console.error("❌ Apple Health sync failed:", error);
    } finally {
      setIsSyncing(false);
    }
  }, [userId, loadHealthData]);

  if (isLoading) {
    return (
      <View style={styles.card}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const syncStatusText =
    syncStatus?.status === "syncing"
      ? "Syncing..."
      : syncStatus?.status === "error"
        ? `Error: ${syncStatus.errorMessage}`
        : syncStatus?.lastSyncedAt
          ? `Last synced: ${new Date(syncStatus.lastSyncedAt).toLocaleTimeString()}`
          : "Not synced";

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.recommendationHeader}>
        <Text style={styles.sectionTitle}>Health Tracking</Text>
        <View style={styles.recommendationHeaderTag}>
          <Text style={styles.recommendationHeaderTagText}>Ecosystem Phase 7</Text>
        </View>
      </View>

      {/* Integration Status */}
      <View style={[styles.workoutInsightCard, { backgroundColor: "#F0FFFE", borderColor: "#A7F3D0" }]}>
        <View style={styles.workoutSectionHeadingRow}>
          <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#CCFBF1" }]}>
            <Ionicons name="cloud-download-outline" size={16} color="#0D9488" />
          </View>
          <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Connected Services</Text>
        </View>

        <Text style={styles.tintedHelper}>{syncStatusText}</Text>

        <View style={{ gap: 8, marginTop: 12 }}>
          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              config?.googleFitEnabled && { borderColor: colors.primary, borderWidth: 2 }
            ]}
            onPress={handleGoogleFitSync}
            disabled={isSyncing}
          >
            {isSyncing ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <>
                <Ionicons name="logo-google" size={16} color={colors.primary} />
                <Text style={styles.secondaryBtnText}>
                  {config?.googleFitEnabled ? "✓ Google Fit Connected" : "Connect Google Fit"}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              config?.appleHealthEnabled && { borderColor: colors.primary, borderWidth: 2 }
            ]}
            onPress={handleAppleHealthSync}
            disabled={isSyncing}
          >
            {isSyncing ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <>
                <Ionicons name="logo-apple" size={16} color={colors.primary} />
                <Text style={styles.secondaryBtnText}>
                  {config?.appleHealthEnabled ? "✓ Apple Health Connected" : "Connect Apple Health"}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Health Insights */}
      {insights.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          style={{ marginTop: 16 }}
        >
          {insights.map((insight, idx) => (
            <HealthInsightCard key={idx} insight={insight} styles={styles} />
          ))}
        </ScrollView>
      )}

      {!healthData && (
        <View style={{ marginTop: 16, padding: 12, backgroundColor: colors.border, borderRadius: 8 }}>
          <Text style={[styles.tintedHelper, { textAlign: "center" }]}>
            No health data available yet. Sync with Google Fit or Apple Health to get started.
          </Text>
        </View>
      )}
    </View>
  );
}

// Individual Health Insight Card
function HealthInsightCard({
  insight,
  styles
}: {
  insight: HealthInsight;
  styles: any;
}) {
  return (
    <View
      style={[
        styles.workoutInsightCard,
        {
          backgroundColor: insight.color + "15",
          borderColor: insight.color,
          width: 160,
          marginRight: 12,
          padding: 12
        }
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
        <View
          style={[
            styles.workoutSectionIconWrap,
            { backgroundColor: insight.color + "30", padding: 6, width: 32, height: 32 }
          ]}
        >
          <Ionicons name={insight.icon as any} size={14} color={insight.color} />
        </View>
        <Text
          style={[
            styles.workoutSectionHeading,
            {
              fontSize: 14,
              marginLeft: 8,
              flex: 1,
              color: insight.color
            }
          ]}
        >
          {insight.value}
        </Text>
        <Ionicons
          name={
            insight.trend === "up"
              ? "trending-up"
              : insight.trend === "down"
                ? "trending-down"
                : "remove-outline"
          }
          size={14}
          color={insight.trend === "up" ? "#10B981" : insight.trend === "down" ? "#EF4444" : "#6B7280"}
        />
      </View>

      <Text style={[styles.tintedHelper, { fontSize: 12, marginBottom: 6 }]}>{insight.title}</Text>

      <Text style={[styles.tintedHelper, { fontSize: 11, color: insight.color, fontStyle: "italic" }]}>
        💡 {insight.recommendation}
      </Text>
    </View>
  );
}
