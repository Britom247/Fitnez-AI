import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const GOOGLE_FIT_CONNECTED_KEY = "google_fit_connected_v1";

type GoogleFitLike = {
  authorize?: (options?: any) => Promise<any>;
  checkIsAuthorized?: () => Promise<boolean>;
  getDailyStepCountSamples?: (options: any) => Promise<any[]>;
  getHeartRateSamples?: (options: any) => Promise<any[]>;
  disconnect?: () => Promise<void>;
};

function getGoogleFitModule(): GoogleFitLike | null {
  try {
    const mod = require("react-native-google-fit");
    return (mod?.default ?? mod) as GoogleFitLike;
  } catch {
    return null;
  }
}


export async function connectGoogleFit(): Promise<{ success: boolean; error?: string }> {
  if (Platform.OS !== "android") {
    return { success: false, error: "Google Fit is available on Android only." };
  }
  const GoogleFit = getGoogleFitModule();
  if (!GoogleFit?.authorize) {
    return { success: false, error: "Google Fit SDK not available in this build. Use a dev build." };
  }
  try {
    await GoogleFit.authorize({
      scopes: [
        "https://www.googleapis.com/auth/fitness.activity.read",
        "https://www.googleapis.com/auth/fitness.body.read",
        "https://www.googleapis.com/auth/fitness.heart_rate.read",
        "https://www.googleapis.com/auth/fitness.location.read"
      ]
    });
    await AsyncStorage.setItem(GOOGLE_FIT_CONNECTED_KEY, "true");
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Google Fit authorization failed.";
    return { success: false, error: message };
  }
}

export async function revokeGoogleFitAccess(): Promise<void> {
  const GoogleFit = getGoogleFitModule();
  try {
    if (GoogleFit?.disconnect) {
      await GoogleFit.disconnect();
    }
  } catch {
    // no-op
  }
  await AsyncStorage.removeItem(GOOGLE_FIT_CONNECTED_KEY);
}

export async function isGoogleFitAuthenticated(): Promise<boolean> {
  if (Platform.OS !== "android") {
    return false;
  }
  const GoogleFit = getGoogleFitModule();
  if (GoogleFit?.checkIsAuthorized) {
    try {
      const authorized = await GoogleFit.checkIsAuthorized();
      if (authorized) {
        await AsyncStorage.setItem(GOOGLE_FIT_CONNECTED_KEY, "true");
        return true;
      }
    } catch {
      // fallback to cached state
    }
  }
  const cached = await AsyncStorage.getItem(GOOGLE_FIT_CONNECTED_KEY);
  return cached === "true";
}

function startEndFor(dateKey: string): { startDate: string; endDate: string } {
  const date = new Date(dateKey);
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}

export async function fetchFromGoogleFitAPI(dateKey: string): Promise<{
  steps: number;
  averageHeartRate: number;
  peakHeartRate: number;
  caloriesBurned: number;
  activeMinutes: number;
  distance: number;
} | null> {
  if (!(await isGoogleFitAuthenticated())) {
    return null;
  }
  const GoogleFit = getGoogleFitModule();
  if (!GoogleFit?.getDailyStepCountSamples) {
    return null;
  }

  try {
    const { startDate, endDate } = startEndFor(dateKey);

    const stepSamples = await GoogleFit.getDailyStepCountSamples({
      startDate,
      endDate
    });

    const mergedSteps = (stepSamples ?? []).reduce((sum, source: any) => {
      const sourceSteps = (source?.steps ?? []).reduce((s: number, item: any) => s + (item?.value ?? 0), 0);
      return sum + sourceSteps;
    }, 0);
    const steps = Math.max(0, Math.round(mergedSteps));

    let heartReadings: number[] = [];
    if (GoogleFit.getHeartRateSamples) {
      const hr = await GoogleFit.getHeartRateSamples({ startDate, endDate });
      heartReadings = (hr ?? []).map((item: any) => Number(item?.value ?? 0)).filter((n: number) => n > 0);
    }

    const averageHeartRate =
      heartReadings.length > 0
        ? Math.round(heartReadings.reduce((a, b) => a + b, 0) / heartReadings.length)
        : 0;
    const peakHeartRate = heartReadings.length > 0 ? Math.round(Math.max(...heartReadings)) : 0;
    const caloriesBurned = Math.round(steps * 0.04);
    const activeMinutes = Math.max(0, Math.round(steps / 100));
    const distance = Math.round((steps / 1300) * 1000);

    return {
      steps,
      averageHeartRate,
      peakHeartRate,
      caloriesBurned,
      activeMinutes,
      distance
    };
  } catch {
    return null;
  }
}
