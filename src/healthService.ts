import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DailyHealthSummary,
  HealthDataProvider,
  HealthInsight,
  HealthIntegrationConfig,
  HealthSyncStatus
} from "./types";
import { saveHealthDataToBackend } from "./healthSyncService";

const HEALTH_DATA_KEY_PREFIX = "fitnez_health_data_v1_";
const HEALTH_CONFIG_KEY = "fitnez_health_config_v1";
const HEALTH_SYNC_STATUS_KEY = "fitnez_health_sync_status_v1";

// Default configuration
const DEFAULT_CONFIG: HealthIntegrationConfig = {
  googleFitEnabled: false,
  appleHealthEnabled: false,
  autoSyncEnabled: true,
  syncIntervalMinutes: 30
};

// ============ Health Data Storage ============

export async function saveDailyHealthSummary(summary: DailyHealthSummary, userId?: string): Promise<void> {
  const key = `${HEALTH_DATA_KEY_PREFIX}${summary.dateKey}`;
  
  // Save to local storage immediately (offline-first approach)
  await AsyncStorage.setItem(key, JSON.stringify(summary));
  
  // Sync to backend in background (non-blocking)
  if (userId) {
    saveHealthDataToBackend(userId, summary)
      .then(result => {
        if (result.success) {
          console.log(`✅ Health data synced to backend for ${summary.dateKey}`);
        } else {
          console.warn(`⚠️ Failed to sync health data: ${result.error}`);
        }
      })
      .catch(err => console.error("🔴 Background sync error:", err));
  }
}

export async function getDailyHealthSummary(dateKey: string): Promise<DailyHealthSummary | null> {
  const key = `${HEALTH_DATA_KEY_PREFIX}${dateKey}`;
  const data = await AsyncStorage.getItem(key);
  return data ? JSON.parse(data) : null;
}

export async function getHealthDataRange(startDate: string, endDate: string): Promise<DailyHealthSummary[]> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const healthKeys = keys.filter((key) => key.startsWith(HEALTH_DATA_KEY_PREFIX));
    const data = await AsyncStorage.multiGet(healthKeys);
    const parsed = data
      .map(([_, value]) => (value ? (JSON.parse(value) as DailyHealthSummary) : null))
      .filter((item): item is DailyHealthSummary => item !== null)
      .filter((item) => item.dateKey >= startDate && item.dateKey <= endDate);
    return parsed.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  } catch (error) {
    console.error("Failed to fetch health data range:", error);
    return [];
  }
}

// ============ Health Config Management ============

export async function getHealthConfig(): Promise<HealthIntegrationConfig> {
  try {
    const data = await AsyncStorage.getItem(HEALTH_CONFIG_KEY);
    return data ? JSON.parse(data) : DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

export async function saveHealthConfig(config: Partial<HealthIntegrationConfig>): Promise<void> {
  const current = await getHealthConfig();
  const updated = { ...current, ...config };
  await AsyncStorage.setItem(HEALTH_CONFIG_KEY, JSON.stringify(updated));
}

export async function resetHealthConfig(): Promise<void> {
  await AsyncStorage.removeItem(HEALTH_CONFIG_KEY);
}

// ============ Health Sync Status ============

export async function getHealthSyncStatus(): Promise<HealthSyncStatus> {
  try {
    const data = await AsyncStorage.getItem(HEALTH_SYNC_STATUS_KEY);
    return data ? JSON.parse(data) : getDefaultSyncStatus();
  } catch {
    return getDefaultSyncStatus();
  }
}

export async function updateHealthSyncStatus(update: Partial<HealthSyncStatus>): Promise<void> {
  const current = await getHealthSyncStatus();
  const updated = { ...current, ...update };
  await AsyncStorage.setItem(HEALTH_SYNC_STATUS_KEY, JSON.stringify(updated));
}

function getDefaultSyncStatus(): HealthSyncStatus {
  return {
    isConnected: false,
    lastSyncedAt: null,
    nextSyncAt: null,
    status: "idle",
    errorMessage: null
  };
}

// ============ Health Insights Generation ============

export function generateHealthInsights(summary: DailyHealthSummary): HealthInsight[] {
  const insights: HealthInsight[] = [];

  // Steps Insight
  const stepsGoal = 10000;
  const stepsPercent = Math.round((summary.steps / stepsGoal) * 100);
  insights.push({
    title: "Daily Steps",
    description: `You've taken ${summary.steps.toLocaleString()} steps today`,
    icon: "footsteps-outline",
    color: "#06B6D4",
    value: `${stepsPercent}%`,
    trend: summary.steps > 8000 ? "up" : "down",
    recommendation:
      stepsPercent < 100
        ? `${stepsGoal - summary.steps} more steps to reach your daily goal!`
        : "Great job reaching your daily step goal!"
  });

  // Heart Rate Insight
  if (summary.averageHeartRate > 0) {
    const hrStatus = summary.averageHeartRate < 100 ? "healthy" : "elevated";
    insights.push({
      title: "Heart Rate",
      description: `Average: ${Math.round(summary.averageHeartRate)} bpm | Peak: ${summary.peakHeartRate} bpm`,
      icon: "heart-outline",
      color: "#EF4444",
      value: `${Math.round(summary.averageHeartRate)} bpm`,
      trend: "stable",
      recommendation:
        hrStatus === "healthy"
          ? "Your resting heart rate looks excellent!"
          : "Your heart rate is elevated. Consider some relaxation or recovery work."
    });
  }

  // Calories Burned Insight
  if (summary.caloriesBurned > 0) {
    insights.push({
      title: "Energy Burned",
      description: `You've burned ${summary.caloriesBurned} calories today`,
      icon: "flame-outline",
      color: "#F97316",
      value: `${summary.caloriesBurned}`,
      trend: "up",
      recommendation:
        summary.caloriesBurned > 500
          ? "Excellent activity level! Remember to refuel with proper nutrition."
          : "Add some activity to increase your daily calorie burn."
    });
  }

  // Active Minutes Insight
  if (summary.activeMinutes > 0) {
    const activeGoal = 150;
    const activePercent = Math.round((summary.activeMinutes / activeGoal) * 100);
    insights.push({
      title: "Active Minutes",
      description: `${summary.activeMinutes} minutes of active exercise`,
      icon: "pulse-outline",
      color: "#10B981",
      value: `${activePercent}%`,
      trend: activePercent >= 100 ? "up" : "down",
      recommendation:
        activePercent >= 100
          ? "You've met your weekly active minutes target! 🎉"
          : `${activeGoal - summary.activeMinutes} more minutes to your weekly goal.`
    });
  }

  // Distance Insight
  if (summary.distance > 0) {
    insights.push({
      title: "Distance Traveled",
      description: `${(summary.distance / 1000).toFixed(2)} km covered today`,
      icon: "location-outline",
      color: "#8B5CF6",
      value: `${(summary.distance / 1000).toFixed(1)} km`,
      trend: "up",
      recommendation: "Keep moving! Consistency builds lifetime health."
    });
  }

  return insights;
}

// ============ Mock Data Generators (for demo/testing) ============

export function generateMockHealthData(dateKey: string, provider: HealthDataProvider = "manual"): DailyHealthSummary {
  const baseSteps = 8500 + Math.random() * 5000;
  const baseHeartRate = 68 + Math.random() * 20;

  return {
    dateKey,
    steps: Math.round(baseSteps),
    averageHeartRate: Math.round(baseHeartRate),
    peakHeartRate: Math.round(baseHeartRate + 20 + Math.random() * 30),
    caloriesBurned: Math.round(2000 + Math.random() * 800),
    activeMinutes: Math.round(45 + Math.random() * 60),
    distance: Math.round((baseSteps / 1300) * 1000), // Rough estimate: 1300 steps ≈ 1km
    lastSyncedAt: new Date().toISOString(),
    provider
  };
}

// ============ Health Data Sync Integration ============

export async function syncHealthDataWithGoogle(userId?: string): Promise<{ success: boolean; error?: string }> {
  try {
    // This would connect to Google Fit API
    // For now, a placeholder for the actual implementation
    console.log("Syncing with Google Fit...");

    // Example: Generate mock data for today
    const today = new Date().toISOString().split("T")[0];
    const mockData = generateMockHealthData(today, "google-fit");
    await saveDailyHealthSummary(mockData, userId);

    await updateHealthSyncStatus({
      isConnected: true,
      lastSyncedAt: new Date().toISOString(),
      status: "idle"
    });

    return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    await updateHealthSyncStatus({
      status: "error",
      errorMessage
    });
    return { success: false, error: errorMessage };
  }
}

export async function syncHealthDataWithAppleHealth(userId?: string): Promise<{ success: boolean; error?: string }> {
  try {
    // This would connect to Apple HealthKit API
    // For now, a placeholder for the actual implementation
    console.log("Syncing with Apple Health...");

    // Example: Generate mock data for today
    const today = new Date().toISOString().split("T")[0];
    const mockData = generateMockHealthData(today, "apple-health");
    await saveDailyHealthSummary(mockData, userId);

    await updateHealthSyncStatus({
      isConnected: true,
      lastSyncedAt: new Date().toISOString(),
      status: "idle"
    });

    return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    await updateHealthSyncStatus({
      status: "error",
      errorMessage
    });
    return { success: false, error: errorMessage };
  }
}

export async function manuallyLogHealth(
  dateKey: string,
  steps: number,
  heartRate: number,
  activeMinutes: number,
  caloriesBurned: number,
  userId?: string
): Promise<void> {
  const summary: DailyHealthSummary = {
    dateKey,
    steps,
    averageHeartRate: heartRate,
    peakHeartRate: heartRate + 10,
    caloriesBurned,
    activeMinutes,
    distance: Math.round((steps / 1300) * 1000),
    lastSyncedAt: new Date().toISOString(),
    provider: "manual"
  };

  await saveDailyHealthSummary(summary, userId);
}
