import { DailyHealthSummary } from "./types";
import { supabase } from "./supabase";
import { fetchFromGoogleFitAPI, isGoogleFitAuthenticated } from "./integrations/googleFitClient";
import { fetchFromAppleHealthKit, isHealthKitAuthorized } from "./integrations/appleHealthClient";

/**
 * Health data syncing with Supabase backend
 * Persists health data to the cloud for multi-device access
 */

const TABLE_NAME = "health_data";

// ============ Supabase Health Data Operations ============

export async function saveHealthDataToBackend(
  userId: string,
  summary: DailyHealthSummary
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.from(TABLE_NAME).upsert(
      {
        user_id: userId,
        date_key: summary.dateKey,
        steps: summary.steps,
        average_heart_rate: summary.averageHeartRate,
        peak_heart_rate: summary.peakHeartRate,
        calories_burned: summary.caloriesBurned,
        active_minutes: summary.activeMinutes,
        distance: summary.distance,
        provider: summary.provider,
        last_synced_at: summary.lastSyncedAt,
        created_at: new Date().toISOString()
      },
      { onConflict: "user_id,date_key" }
    );

    if (error) {
      console.error("Supabase health data save error:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Failed to save health data to backend:", message);
    return { success: false, error: message };
  }
}

export async function fetchHealthDataFromBackend(
  userId: string,
  dateKey: string
): Promise<DailyHealthSummary | null> {
  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select("*")
      .eq("user_id", userId)
      .eq("date_key", dateKey)
      .single();

    if (error && error.code !== "PGRST116") {
      // PGRST116 = no rows returned (normal case)
      console.error("Supabase health data fetch error:", error);
      return null;
    }

    if (!data) return null;

    return {
      dateKey: data.date_key,
      steps: data.steps,
      averageHeartRate: data.average_heart_rate,
      peakHeartRate: data.peak_heart_rate,
      caloriesBurned: data.calories_burned,
      activeMinutes: data.active_minutes,
      distance: data.distance,
      lastSyncedAt: data.last_synced_at,
      provider: data.provider
    };
  } catch (err) {
    console.error("Failed to fetch health data from backend:", err);
    return null;
  }
}

export async function fetchHealthDataRangeFromBackend(
  userId: string,
  startDate: string,
  endDate: string
): Promise<DailyHealthSummary[]> {
  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select("*")
      .eq("user_id", userId)
      .gte("date_key", startDate)
      .lte("date_key", endDate)
      .order("date_key", { ascending: true });

    if (error) {
      console.error("Supabase health data range fetch error:", error);
      return [];
    }

    if (!data) return [];

    return data.map((row) => ({
      dateKey: row.date_key,
      steps: row.steps,
      averageHeartRate: row.average_heart_rate,
      peakHeartRate: row.peak_heart_rate,
      caloriesBurned: row.calories_burned,
      activeMinutes: row.active_minutes,
      distance: row.distance,
      lastSyncedAt: row.last_synced_at,
      provider: row.provider
    }));
  } catch (err) {
    console.error("Failed to fetch health data range from backend:", err);
    return [];
  }
}

export async function deleteHealthDataFromBackend(
  userId: string,
  dateKey: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from(TABLE_NAME)
      .delete()
      .eq("user_id", userId)
      .eq("date_key", dateKey);

    if (error) {
      console.error("Supabase health data delete error:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Failed to delete health data from backend:", message);
    return { success: false, error: message };
  }
}

// ============ Sync Strategy: Local-First with Backend Sync ============

/**
 * Smart sync strategy:
 * 1. Save to AsyncStorage immediately (fast, offline support)
 * 2. Try to sync to Supabase in background
 * 3. Mark as synced when successful
 * 4. On next app launch, sync any unsynced data
 */

export async function syncLocalHealthDataToBackend(
  userId: string
): Promise<{ success: boolean; synced: number; failed: number }> {
  try {
    const { getDailyHealthSummary } = await import("./healthService");
    let synced = 0;
    let failed = 0;

    // Get last 30 days of data
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateKey = date.toISOString().split("T")[0];

      const localData = await getDailyHealthSummary(dateKey);
      if (!localData) continue;

      const result = await saveHealthDataToBackend(userId, localData);
      if (result.success) {
        synced++;
      } else {
        failed++;
      }
    }

    console.log(`Health data sync complete: ${synced} synced, ${failed} failed`);
    return { success: failed === 0, synced, failed };
  } catch (err) {
    console.error("Failed to sync local health data:", err);
    return { success: false, synced: 0, failed: 0 };
  }
}

// ============ Real API Integration: Google Fit ============

/**
 * Fetch real health data from Google Fit API
 * Replaces mock data with actual health metrics from user's Google Fit account
 */
export async function fetchFromGoogleFit(
  userId: string,
  dateKey: string
): Promise<DailyHealthSummary | null> {
  try {
    // Check if user has authenticated with Google Fit
    const isAuthenticated = await isGoogleFitAuthenticated();
    if (!isAuthenticated) {
      console.warn("⚠️ Google Fit not authenticated. Please connect first.");
      return null;
    }

    console.log(`📊 Fetching real Google Fit data for ${dateKey}...`);

    // Fetch data from Google Fit API
    const apiData = await fetchFromGoogleFitAPI(dateKey);
    if (!apiData) {
      console.warn("⚠️ Google Fit API returned no data");
      return null;
    }

    // Create health summary from API data
    const summary: DailyHealthSummary = {
      dateKey,
      steps: apiData.steps,
      averageHeartRate: apiData.averageHeartRate,
      peakHeartRate: apiData.peakHeartRate,
      caloriesBurned: apiData.caloriesBurned,
      activeMinutes: apiData.activeMinutes,
      distance: apiData.distance,
      lastSyncedAt: new Date().toISOString(),
      provider: "google-fit"
    };

    // Save to Supabase in background (non-blocking)
    saveHealthDataToBackend(userId, summary)
      .then((result) => {
        if (result.success) {
          console.log(`✅ Google Fit data synced to Supabase for ${dateKey}`);
        } else {
          console.warn(`⚠️ Failed to sync Google Fit data: ${result.error}`);
        }
      })
      .catch((err) => {
        console.error("Error syncing Google Fit data:", err);
      });

    return summary;
  } catch (error) {
    console.error("❌ Failed to fetch from Google Fit API:", error);
    return null;
  }
}

// ============ Real API Integration: Apple HealthKit ============

/**
 * Fetch real health data from Apple HealthKit
 * Replaces mock data with actual health metrics from user's iPhone HealthKit
 * iOS only - not available on Android
 */
export async function fetchFromAppleHealth(
  userId: string,
  dateKey: string
): Promise<DailyHealthSummary | null> {
  try {
    // Check if user has authorized HealthKit access
    const isAuthorized = await isHealthKitAuthorized();
    if (!isAuthorized) {
      console.warn("⚠️ Apple HealthKit not authorized. Please enable permissions first.");
      return null;
    }

    console.log(`📊 Fetching real Apple HealthKit data for ${dateKey}...`);

    // Fetch data from Apple HealthKit
    const apiData = await fetchFromAppleHealthKit(dateKey);
    if (!apiData) {
      console.warn("⚠️ Apple HealthKit returned no data");
      return null;
    }

    // Create health summary from HealthKit data
    const summary: DailyHealthSummary = {
      dateKey,
      steps: apiData.steps,
      averageHeartRate: apiData.averageHeartRate,
      peakHeartRate: apiData.peakHeartRate,
      caloriesBurned: apiData.caloriesBurned,
      activeMinutes: apiData.activeMinutes,
      distance: apiData.distance,
      lastSyncedAt: new Date().toISOString(),
      provider: "apple-health"
    };

    // Save to Supabase in background (non-blocking)
    saveHealthDataToBackend(userId, summary)
      .then((result) => {
        if (result.success) {
          console.log(`✅ Apple HealthKit data synced to Supabase for ${dateKey}`);
        } else {
          console.warn(`⚠️ Failed to sync Apple HealthKit data: ${result.error}`);
        }
      })
      .catch((err) => {
        console.error("Error syncing Apple HealthKit data:", err);
      });

    return summary;
  } catch (error) {
    console.error("❌ Failed to fetch from Apple HealthKit:", error);
    return null;
  }
}
