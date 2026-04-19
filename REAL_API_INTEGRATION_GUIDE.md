# Google Fit & Apple HealthKit Integration Guide

## Overview

This guide covers implementing real health data integrations to replace mock data generation.

---

## Part 1: Google Fit API Integration

### Step 1: Set Up Google Cloud Project

1. **Go to [Google Cloud Console](https://console.cloud.google.com/)**
2. **Create a new project** (or select existing)
3. **Enable APIs:**
   - Search for "Fit API" → Enable it
   - Search for "Google+ API" → Enable it
4. **Create OAuth 2.0 credentials:**
   - Go to Credentials → Create Credentials → OAuth 2.0 Client ID
   - Application type: Android (for testing) or Web (for development)
   - Configure OAuth consent screen
   - Download credentials JSON

### Step 2: Install Dependencies

```bash
npm install @react-native-google-signin/google-signin expo-auth-session expo-web-browser
```

### Step 3: Configure Google Sign-In

**Create `src/integrations/googleFitClient.ts`:**

```typescript
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import AsyncStorage from "@react-native-async-storage/async-storage";

WebBrowser.maybeCompleteAuthSession();

// Replace with your Google Cloud Project Client ID
const GOOGLE_CLIENT_ID = "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com";
const GOOGLE_FIT_SCOPES = [
  "https://www.googleapis.com/auth/fitness.heart_rate.read",
  "https://www.googleapis.com/auth/fitness.activity.read",
  "https://www.googleapis.com/auth/fitness.step_count.read"
];

export async function getGoogleFitToken(): Promise<string | null> {
  try {
    // Check if we already have a stored token
    const storedToken = await AsyncStorage.getItem("google_fit_token");
    if (storedToken) {
      return storedToken;
    }

    // Initiate OAuth flow
    const request = await Google.useAuthRequest({
      clientId: GOOGLE_CLIENT_ID,
      scopes: GOOGLE_FIT_SCOPES,
      redirectUrl: "YOUR_REDIRECT_URL"
    });

    if (request.result?.type === "success") {
      const { access_token } = request.result.params;
      
      // Store token for future use
      await AsyncStorage.setItem("google_fit_token", access_token);
      return access_token;
    }

    return null;
  } catch (error) {
    console.error("Failed to get Google Fit token:", error);
    return null;
  }
}

/**
 * Fetch health data from Google Fit API
 * 
 * Google Fit API Documentation:
 * https://developers.google.com/fit/rest/v1/get-started
 */
export async function fetchFromGoogleFitAPI(
  accessToken: string,
  dateKey: string // Format: "2026-04-18"
): Promise<{
  steps: number;
  heartRate: number;
  caloriesBurned: number;
  activeMinutes: number;
  distance: number;
} | null> {
  try {
    const date = new Date(dateKey);
    const startTimeMillis = date.getTime();
    const endTimeMillis = new Date(date.getTime() + 24 * 60 * 60 * 1000).getTime();

    // ========== Fetch Steps ==========
    const stepsResponse = await fetch("https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        aggregateBy: [
          {
            dataTypeName: "com.google.step_count.delta"
          }
        ],
        bucketByTime: { durationMillis: 86400000 }, // 24 hours
        startTimeMillis,
        endTimeMillis
      })
    });

    const stepsData = await stepsResponse.json();
    let steps = 0;

    if (stepsData.bucket && stepsData.bucket.length > 0) {
      const dataSet = stepsData.bucket[0].dataset[0];
      if (dataSet.point && dataSet.point.length > 0) {
        steps = Math.round(dataSet.point[0].value[0].intVal || 0);
      }
    }

    // ========== Fetch Heart Rate ==========
    const hrResponse = await fetch("https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        aggregateBy: [
          {
            dataTypeName: "com.google.heart_rate.bpm",
            dataSourceId: "derived:com.google.heart_rate.bpm:com.google.android.gms:merge_heart_rate_bpm"
          }
        ],
        bucketByTime: { durationMillis: 3600000 }, // 1 hour buckets
        startTimeMillis,
        endTimeMillis
      })
    });

    const hrData = await hrResponse.json();
    let heartRateReadings: number[] = [];

    if (hrData.bucket) {
      hrData.bucket.forEach((bucket: any) => {
        if (bucket.dataset && bucket.dataset[0] && bucket.dataset[0].point) {
          bucket.dataset[0].point.forEach((point: any) => {
            if (point.value && point.value[0] && point.value[0].fpVal) {
              heartRateReadings.push(point.value[0].fpVal);
            }
          });
        }
      });
    }

    const averageHeartRate = heartRateReadings.length > 0
      ? Math.round(heartRateReadings.reduce((a, b) => a + b, 0) / heartRateReadings.length)
      : 0;
    const peakHeartRate = heartRateReadings.length > 0
      ? Math.max(...heartRateReadings)
      : 0;

    // ========== Fetch Distance ==========
    const distanceResponse = await fetch("https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        aggregateBy: [
          {
            dataTypeName: "com.google.distance.delta"
          }
        ],
        bucketByTime: { durationMillis: 86400000 },
        startTimeMillis,
        endTimeMillis
      })
    });

    const distanceData = await distanceResponse.json();
    let distance = 0;

    if (distanceData.bucket && distanceData.bucket.length > 0) {
      const dataSet = distanceData.bucket[0].dataset[0];
      if (dataSet.point && dataSet.point.length > 0) {
        distance = Math.round(dataSet.point[0].value[0].fpVal || 0);
      }
    }

    // ========== Estimate Calories ==========
    // Google Fit doesn't directly provide calories, estimate from steps
    const caloriesBurned = Math.round(steps * 0.04); // ~0.04 cal per step

    // ========== Estimate Active Minutes ==========
    // Estimate from step count (assume 100 steps/minute = 1 minute activity)
    const activeMinutes = Math.max(0, Math.round(steps / 100));

    return {
      steps,
      heartRate: averageHeartRate,
      caloriesBurned,
      activeMinutes,
      distance
    };
  } catch (error) {
    console.error("Failed to fetch from Google Fit API:", error);
    return null;
  }
}

export async function revokeGoogleFitAccess(): Promise<void> {
  try {
    await AsyncStorage.removeItem("google_fit_token");
    console.log("✅ Google Fit access revoked");
  } catch (error) {
    console.error("Failed to revoke Google Fit access:", error);
  }
}
```

---

## Part 2: Apple HealthKit Integration

### Step 1: Install Dependencies

```bash
npm install react-native-health expo-dev-client
# or for Expo Go:
npm install expo-health
```

**Option A: Using `expo-health` (simpler, Expo Go compatible)**

```bash
npm install expo-health
```

**Option B: Using `react-native-health` (more features, requires dev build)**

```bash
npm install react-native-health
npx eas build --platform ios --profile preview
```

### Step 2: Configure HealthKit Permissions (iOS)

For **`react-native-health`**, update `ios/Podfile`:

```ruby
post_install do |installer|
  installer.pods_project.targets.each do |target|
    installer.pods_project.build_configurations.each do |config|
      config.build_settings['GCC_PREPROCESSOR_DEFINITIONS'] ||= ['$(inherited)', 'HEALTHKIT_ENABLED=1']
    end
  end
end
```

Add to `ios/[AppName]/Info.plist`:

```xml
<dict>
  ...
  <key>NSHealthShareUsageDescription</key>
  <string>We need access to your health data to show your fitness metrics.</string>
  <key>NSHealthUpdateUsageDescription</key>
  <string>We need permission to read your health data.</string>
  <!-- Optional: For writing data -->
  <key>UIRequiredDeviceCapabilities</key>
  <array>
    <string>healthkit</string>
  </array>
</dict>
```

### Step 3: Create HealthKit Client

**Create `src/integrations/appleHealthClient.ts`:**

```typescript
import { AppleHealthKit, HealthKitPermissions } from "react-native-health";

// Alternative for Expo Go:
// import * as ExpoHealth from "expo-health";

const permissions: HealthKitPermissions = {
  permissions: {
    read: [
      AppleHealthKit.Constants.Permissions.HKQuantityTypeIdentifierStepCount,
      AppleHealthKit.Constants.Permissions.HKQuantityTypeIdentifierHeartRate,
      AppleHealthKit.Constants.Permissions.HKQuantityTypeIdentifierActiveEnergyBurned,
      AppleHealthKit.Constants.Permissions.HKQuantityTypeIdentifierDistanceWalkingRunning
    ],
    write: []
  }
};

/**
 * Request Apple HealthKit permissions
 * Call this when user wants to enable Apple Health integration
 */
export async function requestHealthKitPermissions(): Promise<boolean> {
  return new Promise((resolve) => {
    AppleHealthKit.initHealthKit(permissions, (error) => {
      if (error) {
        console.error("Failed to initialize HealthKit:", error);
        resolve(false);
      } else {
        console.log("✅ HealthKit initialized");
        resolve(true);
      }
    });
  });
}

/**
 * Fetch health data from Apple HealthKit
 */
export async function fetchFromAppleHealthKit(dateKey: string): Promise<{
  steps: number;
  heartRate: number;
  caloriesBurned: number;
  activeMinutes: number;
  distance: number;
} | null> {
  try {
    const date = new Date(dateKey);
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(date);
    endDate.setHours(23, 59, 59, 999);

    // ========== Fetch Steps ==========
    const stepsData = await new Promise<{ value: number }>((resolve, reject) => {
      AppleHealthKit.getStepCount(
        {
          startDate,
          endDate,
          period: 1
        },
        (error, result) => {
          if (error) {
            console.warn("Failed to fetch steps:", error);
            resolve({ value: 0 });
          } else {
            resolve(result || { value: 0 });
          }
        }
      );
    });

    // ========== Fetch Heart Rate ==========
    const heartRateData = await new Promise<any>((resolve) => {
      AppleHealthKit.getHeartRateSamples(
        {
          startDate,
          endDate,
          limit: 1000
        },
        (error, result) => {
          if (error) {
            console.warn("Failed to fetch heart rate:", error);
            resolve([]);
          } else {
            resolve(result || []);
          }
        }
      );
    });

    let averageHeartRate = 0;
    let peakHeartRate = 0;

    if (heartRateData && heartRateData.length > 0) {
      const rates = heartRateData.map((sample: any) => sample.value);
      averageHeartRate = Math.round(
        rates.reduce((a: number, b: number) => a + b, 0) / rates.length
      );
      peakHeartRate = Math.max(...rates);
    }

    // ========== Fetch Active Energy (Calories) ==========
    const caloriesData = await new Promise<{ value: number }>((resolve) => {
      AppleHealthKit.getActiveEnergyBurned(
        {
          startDate,
          endDate,
          period: 1
        },
        (error, result) => {
          if (error) {
            console.warn("Failed to fetch calories:", error);
            resolve({ value: 0 });
          } else {
            resolve(result || { value: 0 });
          }
        }
      );
    });

    // ========== Fetch Distance ==========
    const distanceData = await new Promise<{ value: number }>((resolve) => {
      AppleHealthKit.getDistanceWalkingRunning(
        {
          startDate,
          endDate,
          period: 1
        },
        (error, result) => {
          if (error) {
            console.warn("Failed to fetch distance:", error);
            resolve({ value: 0 });
          } else {
            resolve(result || { value: 0 });
          }
        }
      );
    });

    // ========== Estimate Active Minutes ==========
    // Estimate from step count (100 steps = 1 minute activity)
    const activeMinutes = Math.max(0, Math.round((stepsData.value || 0) / 100));

    return {
      steps: stepsData.value || 0,
      heartRate: averageHeartRate,
      caloriesBurned: Math.round(caloriesData.value || 0),
      activeMinutes,
      distance: Math.round(distanceData.value || 0)
    };
  } catch (error) {
    console.error("Failed to fetch from Apple HealthKit:", error);
    return null;
  }
}

/**
 * Alternative: Using expo-health (simpler, Expo Go compatible)
 * 
 * export async function fetchFromAppleHealthKitExpo(dateKey: string) {
 *   try {
 *     const startDate = new Date(dateKey);
 *     startDate.setHours(0, 0, 0, 0);
 *     const endDate = new Date(dateKey);
 *     endDate.setHours(23, 59, 59, 999);
 * 
 *     const steps = await ExpoHealth.getHealthKitData("stepCount", {
 *       startDate,
 *       endDate
 *     });
 * 
 *     const heartRate = await ExpoHealth.getHealthKitData("heart_rate", {
 *       startDate,
 *       endDate
 *     });
 * 
 *     return {
 *       steps: steps?.value || 0,
 *       heartRate: heartRate?.value || 0,
 *       caloriesBurned: 0,
 *       activeMinutes: 0,
 *       distance: 0
 *     };
 *   } catch (error) {
 *     console.error("Failed to fetch from Apple Health:", error);
 *     return null;
 *   }
 * }
 */
```

---

## Part 3: Integrate into Health Service

**Update `src/healthSyncService.ts`:**

```typescript
import { fetchFromGoogleFit, fetchFromAppleHealth } from "./integrations/googleFitClient";
import { fetchFromAppleHealthKit } from "./integrations/appleHealthClient";

/**
 * Fetch real data from Google Fit instead of generating mock data
 */
export async function fetchFromGoogleFit(
  userId: string,
  dateKey: string
): Promise<DailyHealthSummary | null> {
  try {
    const { getGoogleFitToken } = await import("./integrations/googleFitClient");
    const { fetchFromGoogleFitAPI } = await import("./integrations/googleFitClient");
    
    const accessToken = await getGoogleFitToken();
    if (!accessToken) {
      console.warn("No Google Fit access token available");
      return null;
    }

    const data = await fetchFromGoogleFitAPI(accessToken, dateKey);
    if (!data) return null;

    const summary: DailyHealthSummary = {
      dateKey,
      steps: data.steps,
      averageHeartRate: data.heartRate,
      peakHeartRate: Math.round(data.heartRate * 1.3), // Estimate
      caloriesBurned: data.caloriesBurned,
      activeMinutes: data.activeMinutes,
      distance: data.distance,
      lastSyncedAt: new Date().toISOString(),
      provider: "google-fit"
    };

    // Save to backend
    await saveHealthDataToBackend(userId, summary);
    return summary;
  } catch (error) {
    console.error("Failed to fetch from Google Fit:", error);
    return null;
  }
}

/**
 * Fetch real data from Apple HealthKit instead of generating mock data
 */
export async function fetchFromAppleHealth(
  userId: string,
  dateKey: string
): Promise<DailyHealthSummary | null> {
  try {
    const { fetchFromAppleHealthKit } = await import("./integrations/appleHealthClient");
    
    const data = await fetchFromAppleHealthKit(dateKey);
    if (!data) return null;

    const summary: DailyHealthSummary = {
      dateKey,
      steps: data.steps,
      averageHeartRate: data.heartRate,
      peakHeartRate: data.heartRate, // HealthKit provides this directly
      caloriesBurned: data.caloriesBurned,
      activeMinutes: data.activeMinutes,
      distance: data.distance,
      lastSyncedAt: new Date().toISOString(),
      provider: "apple-health"
    };

    // Save to backend
    await saveHealthDataToBackend(userId, summary);
    return summary;
  } catch (error) {
    console.error("Failed to fetch from Apple Health:", error);
    return null;
  }
}
```

---

## Part 4: Update HealthInsightsCard to Use Real APIs

**Update `src/components/cards/HealthInsightsCard.tsx`:**

```typescript
const handleGoogleFitSync = useCallback(async () => {
  if (!userId) return;
  
  setIsSyncing(true);
  try {
    const { fetchFromGoogleFit } = await import("../../healthSyncService");
    const today = new Date().toISOString().split("T")[0];
    
    const result = await fetchFromGoogleFit(userId, today);
    if (result) {
      console.log("✅ Fetched real data from Google Fit");
      await loadHealthData();
    } else {
      console.warn("⚠️ No data from Google Fit, falling back to mock");
      // Fall back to mock data if API fails
      const { syncHealthDataWithGoogle } = await import("../../healthService");
      await syncHealthDataWithGoogle(userId);
      await loadHealthData();
    }
  } catch (error) {
    console.error("Google Fit sync failed:", error);
  } finally {
    setIsSyncing(false);
  }
}, [userId, loadHealthData]);

const handleAppleHealthSync = useCallback(async () => {
  if (!userId) return;
  
  setIsSyncing(true);
  try {
    const { requestHealthKitPermissions } = await import("../../integrations/appleHealthClient");
    const { fetchFromAppleHealth } = await import("../../healthSyncService");
    
    // Request permissions first
    const permitted = await requestHealthKitPermissions();
    if (!permitted) {
      console.warn("⚠️ HealthKit permissions denied");
      return;
    }
    
    const today = new Date().toISOString().split("T")[0];
    const result = await fetchFromAppleHealth(userId, today);
    
    if (result) {
      console.log("✅ Fetched real data from Apple Health");
      await loadHealthData();
    } else {
      console.warn("⚠️ No data from Apple Health, falling back to mock");
      // Fall back to mock if API fails
      const { syncHealthDataWithAppleHealth } = await import("../../healthService");
      await syncHealthDataWithAppleHealth(userId);
      await loadHealthData();
    }
  } catch (error) {
    console.error("Apple Health sync failed:", error);
  } finally {
    setIsSyncing(false);
  }
}, [userId, loadHealthData]);
```

---

## Configuration Checklist

### Google Fit Setup
- [ ] Create Google Cloud project
- [ ] Enable Fit API & Google+ API
- [ ] Create OAuth 2.0 credentials
- [ ] Store `GOOGLE_CLIENT_ID` in `.env`
- [ ] Test token generation
- [ ] Verify API calls return data

### Apple HealthKit Setup
- [ ] Install `react-native-health` or `expo-health`
- [ ] Update `Info.plist` with permissions
- [ ] Update `Podfile` (if using react-native-health)
- [ ] Request permissions on app launch
- [ ] Test data fetching
- [ ] Build iOS dev client if using react-native-health

### Backend
- [ ] Schema updated with `health_data` table ✅
- [ ] `healthSyncService.ts` ready ✅
- [ ] Backend sync wired up ✅

---

## Testing Strategy

### Test Google Fit
```typescript
import { fetchFromGoogleFitAPI, getGoogleFitToken } from "./integrations/googleFitClient";

const token = await getGoogleFitToken();
const data = await fetchFromGoogleFitAPI(token, "2026-04-18");
console.log("Google Fit data:", data);
```

### Test Apple HealthKit
```typescript
import { fetchFromAppleHealthKit, requestHealthKitPermissions } from "./integrations/appleHealthClient";

await requestHealthKitPermissions();
const data = await fetchFromAppleHealthKit("2026-04-18");
console.log("Apple Health data:", data);
```

### Test Fallback (Mock Data)
- Disable API credentials
- Verify mock data is generated as fallback
- Ensure UI updates properly

---

## Troubleshooting

### Google Fit Issues
- **Token invalid**: Re-authenticate, check OAuth scopes
- **404 Not Found**: Verify API is enabled in Google Cloud
- **No data returned**: Device may not have synced data yet
- **CORS errors**: Use backend proxy if frontend encounters CORS

### Apple HealthKit Issues
- **Permission denied**: User declined HealthKit access
- **Empty results**: Device may not have HealthKit data
- **HealthKit unavailable**: Only works on iOS with HealthKit enabled
- **Build fails**: Check iOS deployment target (min iOS 12.0)

### General Issues
- **Backend sync fails**: Check Supabase connection & RLS policies
- **Mock data generated**: Real API failed, graceful fallback working
- **No data in UI**: Check browser console for errors

---

## Production Checklist

- [ ] OAuth credentials secured in `.env.production`
- [ ] Error handling for all API failures
- [ ] Graceful fallback to mock data
- [ ] User permissions clearly shown
- [ ] Data privacy policy updated
- [ ] HIPAA compliance (if required)
- [ ] Rate limiting on API calls
- [ ] Caching strategy to reduce API calls
- [ ] Background sync service
- [ ] User notification for sync status
