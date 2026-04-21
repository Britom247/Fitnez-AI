import React, { useMemo, useState } from "react";
import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TrainingLocation } from "../../types";
import { Badge } from "../../smartCoach";

type ThemePreference = "light" | "dark" | "system";

type ProfileTabProps = {
  styles: any;
  colors: any;
  profile: any;
  accountEmail: string;
  locationLabel: (location: TrainingLocation) => string;
  formatHeight: (profile: any) => string;
  displayedWeightText: string;
  themePreference: ThemePreference;
  resolvedTheme: "light" | "dark";
  onThemeChange: (mode: ThemePreference) => void;
  onEditOnboarding: () => void;
  onOpenNutrition: () => void;
  onOpenCommunity: () => void;
  onLogout: () => void;
  badges: Badge[];
  badgeHighlights: Badge[];
  integrationSettings: {
    smartwatchConnected: boolean;
    googleFitConnected: boolean;
    appleHealthConnected: boolean;
    stepTrackingEnabled: boolean;
    heartRateTrackingEnabled: boolean;
    todaySteps: number;
    currentHeartRate: number;
    lastSyncedAt: string | null;
  };
  integrationMessage: string;
  isSyncingIntegrations: boolean;
  integrationAvailability: {
    googleFitAvailable: boolean;
    appleHealthAvailable: boolean;
  };
  onToggleSmartwatch: () => void;
  onToggleGoogleFit: () => void;
  onToggleAppleHealth: () => void;
  onToggleStepTracking: () => void;
  onToggleHeartRateTracking: () => void;
  onSyncIntegrations: () => void;
};

export function ProfileTab({
  styles,
  colors,
  profile,
  accountEmail,
  locationLabel,
  formatHeight,
  displayedWeightText,
  themePreference,
  resolvedTheme,
  onThemeChange,
  onEditOnboarding,
  onOpenNutrition,
  onOpenCommunity,
  onLogout,
  badges,
  badgeHighlights,
  integrationSettings,
  integrationMessage,
  isSyncingIntegrations,
  integrationAvailability,
  onToggleSmartwatch,
  onToggleGoogleFit,
  onToggleAppleHealth,
  onToggleStepTracking,
  onToggleHeartRateTracking,
  onSyncIntegrations
}: ProfileTabProps) {
  const actionBtnBase = {
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    borderWidth: 1,
    minHeight: 52
  };
  const actionBtnOn = {
    backgroundColor: "#DCFCE7",
    borderColor: "#86EFAC"
  };
  const actionBtnOff = {
    backgroundColor: "#FFFFFF",
    borderColor: "#CBD5E1"
  };
  const actionBtnTextOn = {
    color: "#166534",
    fontWeight: "700" as const
  };
  const actionBtnTextOff = {
    color: "#0F172A",
    fontWeight: "700" as const
  };
  const actionBtnContent = {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "flex-start" as const,
    gap: 8
  };
  const isBadgeNew = (unlockedAt?: string) =>
    Boolean(unlockedAt && Date.now() - new Date(unlockedAt).getTime() <= 24 * 60 * 60 * 1000);
  const [isBadgeModalOpen, setIsBadgeModalOpen] = useState(false);
  const sortedBadges = useMemo(
    () =>
      [...badges].sort((a, b) => {
        if (a.progressPercent !== b.progressPercent) return b.progressPercent - a.progressPercent;
        const aUnlockedAt = a.unlockedAt ? new Date(a.unlockedAt).getTime() : 0;
        const bUnlockedAt = b.unlockedAt ? new Date(b.unlockedAt).getTime() : 0;
        if (aUnlockedAt !== bUnlockedAt) return bUnlockedAt - aUnlockedAt;
        return a.title.localeCompare(b.title);
      }),
    [badges]
  );
  const unlockedCount = badges.filter((badge) => badge.unlocked).length;

  return (
    <>
      <View style={styles.card}>
        <View style={styles.recommendationHeader}>
          <Text style={styles.sectionTitle}>Profile Overview</Text>
          <View style={styles.recommendationHeaderTag}>
            <Text style={styles.recommendationHeaderTagText}>Account</Text>
          </View>
        </View>
        <View style={[styles.workoutInsightCard, { backgroundColor: "#EFF6FF", borderColor: "#93C5FD" }]}>
          <View style={styles.workoutSectionHeadingRow}>
            <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#DBEAFE" }]}>
              <Ionicons name="person-circle-outline" size={16} color="#1D4ED8" />
            </View>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>{profile.fullName || "Your profile"}</Text>
          </View>
          <Text style={styles.tintedHelper}>Signed in as {accountEmail}</Text>
          <View style={styles.dailyWorkoutRow}><Text style={styles.dailyWorkoutName}>Goal</Text><Text style={styles.dailyWorkoutMeta}>{profile.goal}</Text></View>
          <View style={styles.dailyWorkoutRow}><Text style={styles.dailyWorkoutName}>Training Level</Text><Text style={styles.dailyWorkoutMeta}>{profile.level}</Text></View>
          <View style={styles.dailyWorkoutRow}><Text style={styles.dailyWorkoutName}>Location</Text><Text style={styles.dailyWorkoutMeta}>{locationLabel(profile.location)}</Text></View>
          <View style={styles.dailyWorkoutRow}><Text style={styles.dailyWorkoutName}>Height</Text><Text style={styles.dailyWorkoutMeta}>{formatHeight(profile)}</Text></View>
          <View style={styles.dailyWorkoutRow}><Text style={styles.dailyWorkoutName}>Weight</Text><Text style={styles.dailyWorkoutMeta}>{displayedWeightText}</Text></View>
          <View style={styles.dailyWorkoutRow}><Text style={styles.dailyWorkoutName}>Equipment</Text><Text style={styles.dailyWorkoutMeta}>{profile.equipmentAvailable}</Text></View>
        </View>
      </View>

      <View style={styles.card}>
        <View style={[styles.workoutInsightCard, { backgroundColor: "#FAF5FF", borderColor: "#C4B5FD" }]}>
          <View style={styles.recommendationHeader}>
            <View style={styles.workoutSectionHeadingRow}>
              <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#EDE9FE" }]}>
                <Ionicons name="ribbon-outline" size={16} color="#6D28D9" />
              </View>
              <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Badge Highlights</Text>
            </View>
            <View style={styles.recommendationHeaderTag}>
              <Text style={styles.recommendationHeaderTagText}>
                {unlockedCount}/{badges.length}
              </Text>
            </View>
          </View>
          <View style={styles.profileBadgePreviewGrid}>
            {badgeHighlights.map((badge) => (
              <View key={badge.id} style={styles.profileBadgeTile}>
                <View style={styles.profileBadgeIconWrap}>
                  <Ionicons
                    name={badge.unlocked ? "ribbon" : "lock-closed-outline"}
                    size={16}
                    color={badge.unlocked ? "#6D28D9" : "#64748B"}
                  />
                </View>
                <Text style={styles.profileBadgeTitle} numberOfLines={1}>
                  {badge.title}
                </Text>
                <Text style={styles.profileBadgeMeta}>
                  {badge.unlocked ? "Unlocked" : "Locked"}
                </Text>
                {isBadgeNew(badge.unlockedAt) ? (
                  <View style={styles.badgeNewChip}>
                    <Text style={styles.badgeNewChipText}>New</Text>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => setIsBadgeModalOpen(true)}>
            <Text style={styles.secondaryBtnText}>View All Badges</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Modal visible={isBadgeModalOpen} transparent animationType="fade" onRequestClose={() => setIsBadgeModalOpen(false)}>
        <View style={styles.badgeModalBackdrop}>
          <View style={styles.badgeModalCard}>
            <View style={styles.badgeModalHeader}>
              <Text style={styles.sectionTitle}>All Badges</Text>
              <TouchableOpacity style={styles.feedIconBtn} onPress={() => setIsBadgeModalOpen(false)}>
                <Ionicons name="close" size={18} color="#6D28D9" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {sortedBadges.map((badge) => (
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
                  {badge.unlockedAt ? (
                    <Text style={styles.helper}>Unlocked on {new Date(badge.unlockedAt).toLocaleDateString()}</Text>
                  ) : null}
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <View style={styles.card}>
        <View style={styles.recommendationHeader}>
          <Text style={styles.sectionTitle}>Ecosystem & Integrations</Text>
          <View style={styles.recommendationHeaderTag}>
            <Text style={styles.recommendationHeaderTagText}>Health Hub</Text>
          </View>
        </View>
        <View style={[styles.workoutInsightCard, { backgroundColor: "#EEF2FF", borderColor: "#A5B4FC" }]}>
          <View style={styles.workoutSectionHeadingRow}>
            <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#E0E7FF" }]}>
              <Ionicons name="watch-outline" size={16} color="#4338CA" />
            </View>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Connected Devices & Apps</Text>
          </View>

          <View style={{ gap: 12 }}>
            <View style={styles.dailyWorkoutRow}>
              <View>
                <Text style={styles.dailyWorkoutName}>Smartwatch</Text>
                <Text style={styles.dailyWorkoutMeta}>{integrationSettings.smartwatchConnected ? "Connected" : "Not connected"}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[actionBtnBase, integrationSettings.smartwatchConnected ? actionBtnOn : actionBtnOff]}
              onPress={onToggleSmartwatch}
            >
              <View style={[actionBtnContent, { width: "100%" }]}>
                <Ionicons
                  name="watch-outline"
                  size={16}
                  color={integrationSettings.smartwatchConnected ? "#166534" : "#0F172A"}
                />
                <Text style={integrationSettings.smartwatchConnected ? actionBtnTextOn : actionBtnTextOff}>
                  {integrationSettings.smartwatchConnected ? "Disconnect Watch" : "Connect Watch"}
                </Text>
              </View>
            </TouchableOpacity>

            <View style={styles.dailyWorkoutRow}>
              <View>
                <Text style={styles.dailyWorkoutName}>Google Fit</Text>
                <Text style={styles.dailyWorkoutMeta}>{integrationSettings.googleFitConnected ? "Connected" : "Not connected"}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[
                actionBtnBase,
                integrationSettings.googleFitConnected ? actionBtnOn : actionBtnOff,
                !integrationAvailability.googleFitAvailable && { opacity: 0.55 }
              ]}
              onPress={onToggleGoogleFit}
              disabled={!integrationAvailability.googleFitAvailable}
            >
              <View style={[actionBtnContent, { width: "100%" }]}>
                <Ionicons
                  name="logo-google"
                  size={16}
                  color={integrationSettings.googleFitConnected ? "#166534" : "#0F172A"}
                />
                <Text style={integrationSettings.googleFitConnected ? actionBtnTextOn : actionBtnTextOff}>
                  {!integrationAvailability.googleFitAvailable
                    ? "Google Fit (Android only)"
                    : integrationSettings.googleFitConnected
                      ? "Disconnect Google Fit"
                      : "Connect Google Fit"}
                </Text>
              </View>
            </TouchableOpacity>

            <View style={styles.dailyWorkoutRow}>
              <View>
                <Text style={styles.dailyWorkoutName}>Apple Health</Text>
                <Text style={styles.dailyWorkoutMeta}>{integrationSettings.appleHealthConnected ? "Connected" : "Not connected"}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[
                actionBtnBase,
                integrationSettings.appleHealthConnected ? actionBtnOn : actionBtnOff,
                !integrationAvailability.appleHealthAvailable && { opacity: 0.55 }
              ]}
              onPress={onToggleAppleHealth}
              disabled={!integrationAvailability.appleHealthAvailable}
            >
              <View style={[actionBtnContent, { width: "100%" }]}>
                <Ionicons
                  name="logo-apple"
                  size={16}
                  color={integrationSettings.appleHealthConnected ? "#166534" : "#0F172A"}
                />
                <Text style={integrationSettings.appleHealthConnected ? actionBtnTextOn : actionBtnTextOff}>
                  {!integrationAvailability.appleHealthAvailable
                    ? "Apple Health (iOS only)"
                    : integrationSettings.appleHealthConnected
                      ? "Disconnect Apple Health"
                      : "Connect Apple Health"}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={[styles.workoutInsightCard, { backgroundColor: "#ECFEFF", borderColor: "#67E8F9" }]}>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Tracking Controls</Text>
            <View style={{ gap: 10 }}>
              <TouchableOpacity
                style={[actionBtnBase, integrationSettings.stepTrackingEnabled ? actionBtnOn : actionBtnOff]}
                onPress={onToggleStepTracking}
              >
                <View style={[actionBtnContent, { width: "100%" }]}>
                  <Ionicons
                    name="footsteps-outline"
                    size={16}
                    color={integrationSettings.stepTrackingEnabled ? "#166534" : "#0F172A"}
                  />
                  <Text style={integrationSettings.stepTrackingEnabled ? actionBtnTextOn : actionBtnTextOff}>
                    {integrationSettings.stepTrackingEnabled ? "Steps Enabled" : "Enable Step Tracking"}
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[actionBtnBase, integrationSettings.heartRateTrackingEnabled ? actionBtnOn : actionBtnOff]}
                onPress={onToggleHeartRateTracking}
              >
                <View style={[actionBtnContent, { width: "100%" }]}>
                  <Ionicons
                    name="heart-outline"
                    size={16}
                    color={integrationSettings.heartRateTrackingEnabled ? "#166534" : "#0F172A"}
                  />
                  <Text style={integrationSettings.heartRateTrackingEnabled ? actionBtnTextOn : actionBtnTextOff}>
                    {integrationSettings.heartRateTrackingEnabled ? "Heart Rate Enabled" : "Enable Heart Rate"}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
            <View style={styles.dailyWorkoutRow}>
              <Text style={styles.dailyWorkoutName}>Today Steps</Text>
              <Text style={styles.dailyWorkoutMeta}>{integrationSettings.todaySteps.toLocaleString()}</Text>
            </View>
            <View style={styles.dailyWorkoutRow}>
              <Text style={styles.dailyWorkoutName}>Heart Rate</Text>
              <Text style={styles.dailyWorkoutMeta}>
                {integrationSettings.currentHeartRate > 0 ? `${integrationSettings.currentHeartRate} bpm` : "No reading yet"}
              </Text>
            </View>
            <Text style={styles.tintedHelper}>
              Last sync:{" "}
              {integrationSettings.lastSyncedAt ? new Date(integrationSettings.lastSyncedAt).toLocaleString() : "Never"}
            </Text>
            {integrationMessage ? <Text style={styles.tintedHelper}>{integrationMessage}</Text> : null}
            <TouchableOpacity
              style={[styles.primaryBtn, isSyncingIntegrations && styles.disabledBtn]}
              onPress={onSyncIntegrations}
              disabled={isSyncingIntegrations}
            >
              <Text style={styles.primaryBtnText}>{isSyncingIntegrations ? "Syncing..." : "Sync Integrations Now"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <View style={[styles.workoutInsightCard, { backgroundColor: "#F8FAFC", borderColor: "#CBD5E1" }]}>
          <View style={styles.workoutSectionHeadingRow}>
            <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#E2E8F0" }]}>
              <Ionicons name="color-palette-outline" size={16} color="#334155" />
            </View>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Appearance</Text>
          </View>
          <Text style={styles.tintedHelper}>Choose Light, Dark, or System mode. System automatically follows your phone theme.</Text>
          <View style={styles.optionWrap}>
            {([
              { mode: "light" as ThemePreference, label: "Light", icon: "sunny-outline" as const },
              { mode: "dark" as ThemePreference, label: "Dark", icon: "moon-outline" as const },
              { mode: "system" as ThemePreference, label: "System", icon: "phone-portrait-outline" as const }
            ]).map((item) => {
              const isActive = themePreference === item.mode;
              return (
                <TouchableOpacity
                  key={item.mode}
                  onPress={() => onThemeChange(item.mode)}
                  style={[styles.chip, isActive && styles.chipActive, { flexDirection: "row", alignItems: "center", gap: 6 }]}
                >
                  <Ionicons
                    name={item.icon}
                    size={14}
                    color={isActive ? "#FFFFFF" : "#111827"}
                  />
                  <Text style={[styles.chipText, styles.lightPanelChipText, isActive && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.tintedHelper}>
            Active mode: {resolvedTheme === "dark" ? "Dark" : "Light"}
            {themePreference === "system" ? " (from System)" : ""}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={[styles.workoutInsightCard, { backgroundColor: "#ECFEFF", borderColor: "#67E8F9" }]}>
          <View style={styles.workoutSectionHeadingRow}>
            <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#CFFAFE" }]}>
              <Ionicons name="settings-outline" size={16} color="#0E7490" />
            </View>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Profile Actions</Text>
          </View>
          <TouchableOpacity style={styles.secondaryBtn} onPress={onEditOnboarding}>
            <Text style={styles.secondaryBtnText}>Edit Onboarding & Preferences</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={onOpenNutrition}>
            <Text style={styles.secondaryBtnText}>Open Nutrition Settings</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={onOpenCommunity}>
            <Text style={styles.secondaryBtnText}>Open Community Settings</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.dangerBtn} onPress={onLogout}>
            <Text style={styles.dangerBtnText}>Log out</Text>
          </TouchableOpacity>
        </View>
      </View>
    </>
  );
}
