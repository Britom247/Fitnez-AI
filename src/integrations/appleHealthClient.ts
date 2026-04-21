import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const HEALTH_KIT_PERMISSIONS_KEY = "apple_health_permissions_granted_v1";

type AppleHealthKitLike = {
  Constants?: { Permissions?: Record<string, string> };
  initHealthKit?: (permissions: any, callback: (error?: string) => void) => void;
  getStepCount?: (options: any, callback: (error: any, result: any) => void) => void;
  getHeartRateSamples?: (options: any, callback: (error: any, result: any[]) => void) => void;
  getActiveEnergyBurned?: (options: any, callback: (error: any, result: any) => void) => void;
  getDistanceWalkingRunning?: (options: any, callback: (error: any, result: any) => void) => void;
};

function getHealthKitModule(): AppleHealthKitLike | null {
  try {
    const mod = require("react-native-health");
    return (mod?.default ?? mod) as AppleHealthKitLike;
  } catch {
    return null;
  }
}


export async function requestHealthKitPermissions(): Promise<boolean> {
  if (Platform.OS !== "ios") {
    return false;
  }
  const HealthKit = getHealthKitModule();
  if (!HealthKit?.initHealthKit) {
    return false;
  }

  const Permissions = HealthKit.Constants?.Permissions ?? {};

  const readPermissions = [
    Permissions.HKQuantityTypeIdentifierStepCount,
    Permissions.HKQuantityTypeIdentifierHeartRate,
    Permissions.HKQuantityTypeIdentifierActiveEnergyBurned,
    Permissions.HKQuantityTypeIdentifierDistanceWalkingRunning
  ].filter(Boolean);

  return new Promise((resolve) => {
    HealthKit.initHealthKit?.(
      {
        permissions: {
          read: readPermissions,
          write: []
        }
      },
      async (error?: string) => {
        if (error) {
          resolve(false);
          return;
        }
        await AsyncStorage.setItem(HEALTH_KIT_PERMISSIONS_KEY, "true");
        resolve(true);
      }
    );
  });
}

export async function isHealthKitAuthorized(): Promise<boolean> {
  if (Platform.OS !== "ios") {
    return false;
  }
  const cached = await AsyncStorage.getItem(HEALTH_KIT_PERMISSIONS_KEY);
  return cached === "true";
}

export async function revokeHealthKitAccess(): Promise<void> {
  await AsyncStorage.removeItem(HEALTH_KIT_PERMISSIONS_KEY);
}

function dayRange(dateKey: string): { startDate: string; endDate: string } {
  const d = new Date(dateKey);
  const start = new Date(d);
  start.setHours(0, 0, 0, 0);
  const end = new Date(d);
  end.setHours(23, 59, 59, 999);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}

export async function fetchFromAppleHealthKit(dateKey: string): Promise<{
  steps: number;
  averageHeartRate: number;
  peakHeartRate: number;
  caloriesBurned: number;
  activeMinutes: number;
  distance: number;
} | null> {
  if (!(await isHealthKitAuthorized())) {
    const granted = await requestHealthKitPermissions();
    if (!granted) {
      return null;
    }
  }

  const HealthKit = getHealthKitModule();
  if (!HealthKit) {
    return null;
  }
  const { startDate, endDate } = dayRange(dateKey);

  const steps = await new Promise<number>((resolve) => {
    if (!HealthKit.getStepCount) {
      resolve(0);
      return;
    }
    HealthKit.getStepCount({ startDate, endDate, period: 1 }, (error: any, result: any) => {
      if (error) {
        resolve(0);
        return;
      }
      resolve(Math.round(Number(result?.value ?? 0)));
    });
  });

  const heartRate = await new Promise<{ average: number; peak: number }>((resolve) => {
    if (!HealthKit.getHeartRateSamples) {
      resolve({ average: 0, peak: 0 });
      return;
    }
    HealthKit.getHeartRateSamples({ startDate, endDate, ascending: false, limit: 1000 }, (error: any, result: any[]) => {
      if (error || !Array.isArray(result) || result.length === 0) {
        resolve({ average: 0, peak: 0 });
        return;
      }
      const readings = result.map((item: any) => Number(item?.value ?? 0)).filter((n: number) => n > 0);
      if (readings.length === 0) {
        resolve({ average: 0, peak: 0 });
        return;
      }
      const average = Math.round(readings.reduce((a, b) => a + b, 0) / readings.length);
      const peak = Math.round(Math.max(...readings));
      resolve({ average, peak });
    });
  });

  const caloriesBurned = await new Promise<number>((resolve) => {
    if (!HealthKit.getActiveEnergyBurned) {
      resolve(0);
      return;
    }
    HealthKit.getActiveEnergyBurned({ startDate, endDate, period: 1 }, (error: any, result: any) => {
      if (error) {
        resolve(0);
        return;
      }
      resolve(Math.round(Number(result?.value ?? 0)));
    });
  });

  const distance = await new Promise<number>((resolve) => {
    if (!HealthKit.getDistanceWalkingRunning) {
      resolve(0);
      return;
    }
    HealthKit.getDistanceWalkingRunning({ startDate, endDate, period: 1 }, (error: any, result: any) => {
      if (error) {
        resolve(0);
        return;
      }
      resolve(Math.round(Number(result?.value ?? 0)));
    });
  });

  const activeMinutes = Math.max(0, Math.round(steps / 100));
  return {
    steps,
    averageHeartRate: heartRate.average,
    peakHeartRate: heartRate.peak,
    caloriesBurned,
    activeMinutes,
    distance
  };
}
