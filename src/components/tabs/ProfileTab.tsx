import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Chip } from "../ui";
import { TrainingLocation } from "../../types";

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
  integrationSettings,
  integrationMessage,
  isSyncingIntegrations,
  onToggleSmartwatch,
  onToggleGoogleFit,
  onToggleAppleHealth,
  onToggleStepTracking,
  onToggleHeartRateTracking,
  onSyncIntegrations
}: ProfileTabProps) {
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
        <View style={styles.recommendationHeader}>
          <Text style={styles.sectionTitle}>Ecosystem & Integrations</Text>
          <View style={styles.recommendationHeaderTag}>
            <Text style={styles.recommendationHeaderTagText}>Phase 7</Text>
          </View>
        </View>
        <View style={[styles.workoutInsightCard, { backgroundColor: "#EEF2FF", borderColor: "#A5B4FC" }]}>
          <View style={styles.workoutSectionHeadingRow}>
            <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#E0E7FF" }]}>
              <Ionicons name="watch-outline" size={16} color="#4338CA" />
            </View>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Connected Devices & Apps</Text>
          </View>

          <View style={styles.dailyWorkoutRow}>
            <Text style={styles.dailyWorkoutName}>Smartwatch</Text>
            <Text style={styles.dailyWorkoutMeta}>{integrationSettings.smartwatchConnected ? "Connected" : "Not connected"}</Text>
          </View>
          <View style={styles.dailyWorkoutRow}>
            <Text style={styles.dailyWorkoutName}>Google Fit</Text>
            <Text style={styles.dailyWorkoutMeta}>{integrationSettings.googleFitConnected ? "Connected" : "Not connected"}</Text>
          </View>
          <View style={styles.dailyWorkoutRow}>
            <Text style={styles.dailyWorkoutName}>Apple Health</Text>
            <Text style={styles.dailyWorkoutMeta}>{integrationSettings.appleHealthConnected ? "Connected" : "Not connected"}</Text>
          </View>

          <View style={styles.inlineForm}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={onToggleSmartwatch}>
              <Text style={styles.secondaryBtnText}>
                {integrationSettings.smartwatchConnected ? "Disconnect Watch" : "Connect Watch"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={onToggleGoogleFit}>
              <Text style={styles.secondaryBtnText}>
                {integrationSettings.googleFitConnected ? "Disconnect Fit" : "Connect Fit"}
              </Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.secondaryBtn} onPress={onToggleAppleHealth}>
            <Text style={styles.secondaryBtnText}>
              {integrationSettings.appleHealthConnected ? "Disconnect Apple Health" : "Connect Apple Health"}
            </Text>
          </TouchableOpacity>

          <View style={[styles.workoutInsightCard, { backgroundColor: "#ECFEFF", borderColor: "#67E8F9" }]}>
            <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Tracking Controls</Text>
            <View style={styles.inlineForm}>
              <TouchableOpacity style={styles.secondaryBtn} onPress={onToggleStepTracking}>
                <Text style={styles.secondaryBtnText}>
                  {integrationSettings.stepTrackingEnabled ? "Disable Steps" : "Enable Steps"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtn} onPress={onToggleHeartRateTracking}>
                <Text style={styles.secondaryBtnText}>
                  {integrationSettings.heartRateTrackingEnabled ? "Disable Heart Rate" : "Enable Heart Rate"}
                </Text>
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
            {(["light", "dark", "system"] as ThemePreference[]).map((mode) => (
              <Chip
                key={mode}
                active={themePreference === mode}
                textStyle={styles.lightPanelChipText}
                label={mode === "light" ? "Light Theme" : mode === "dark" ? "Dark Theme" : "System Theme"}
                onPress={() => onThemeChange(mode)}
                chipStyle={styles.chip}
                chipActiveStyle={styles.chipActive}
                chipTextStyle={styles.chipText}
                chipTextActiveStyle={styles.chipTextActive}
              />
            ))}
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
