# Health Tracking Backend Integration Guide

## Current Status

| Component | Status | Details |
|-----------|--------|---------|
| **Local Storage** | ✅ Active | AsyncStorage for offline-first access |
| **Mock Data** | ✅ Demo Only | For testing UI without real data |
| **Supabase Backend** | ✅ Ready | Schema created, service ready |
| **Real API Integration** | ⏳ TODO | Google Fit & Apple Health APIs |

---

## How Data Flows Now

```
User Action
    ↓
HealthInsightsCard (UI)
    ↓
healthService.ts (Local Storage)
    ↓
AsyncStorage (Device Storage)
    ↓
❌ NOT SYNCED TO SUPABASE YET
```

---

## How Data Should Flow

```
User Action
    ↓
HealthInsightsCard (UI)
    ↓
healthService.ts (Local)
    ↓
AsyncStorage (Offline Cache)
    ↓
healthSyncService.ts (Backend Sync) ← NEW
    ↓
Supabase health_data Table
    ↓
✅ Persistent, Multi-Device, Cloud-Backed
```

---

## Implementation Steps

### Step 1: Database Setup (Already Done ✅)

The `health_data` table has been created in Supabase with:
- **Columns:** user_id, date_key, steps, heart_rate, calories, active_minutes, distance, provider, timestamps
- **RLS Policies:** Users can only see their own data
- **Unique Index:** One record per user per day

### Step 2: Enable Backend Sync

Update [healthService.ts](src/healthService.ts) to sync after saving:

```typescript
// In healthService.ts, modify saveDailyHealthSummary():

import { saveHealthDataToBackend } from "./healthSyncService";

export async function saveDailyHealthSummary(summary: DailyHealthSummary, userId?: string): Promise<void> {
  const key = `${HEALTH_DATA_KEY_PREFIX}${summary.dateKey}`;
  
  // 1. Save to local storage first (fast, offline-friendly)
  await AsyncStorage.setItem(key, JSON.stringify(summary));
  
  // 2. Try to sync to backend in background (non-blocking)
  if (userId) {
    saveHealthDataToBackend(userId, summary)
      .then(result => {
        if (result.success) {
          console.log(`✅ Health data synced for ${summary.dateKey}`);
        } else {
          console.log(`⚠️ Failed to sync health data: ${result.error}`);
        }
      })
      .catch(err => console.error("Sync error:", err));
  }
}
```

### Step 3: Load Data from Backend

Update [HealthInsightsCard.tsx](src/components/cards/HealthInsightsCard.tsx):

```typescript
import { fetchHealthDataFromBackend } from "../../healthSyncService";

export function HealthInsightsCard({ styles, colors, userId }: HealthInsightsCardProps & { userId: string }) {
  useEffect(() => {
    loadHealthData();
  }, []);

  const loadHealthData = useCallback(async () => {
    try {
      setIsLoading(true);
      const today = new Date().toISOString().split("T")[0];

      // Try backend first (cloud source of truth)
      let health = await fetchHealthDataFromBackend(userId, today);
      
      // Fall back to local if not in backend
      if (!health) {
        health = await getDailyHealthSummary(today);
      }

      setHealthData(health);
      
      if (health) {
        const generatedInsights = generateHealthInsights(health);
        setInsights(generatedInsights);
      }
    } finally {
      setIsLoading(false);
    }
  }, [userId]);
}
```

### Step 4: Sync on App Launch

In [App.tsx](App.tsx), add to `restoreSession()`:

```typescript
import { syncLocalHealthDataToBackend } from "./src/healthSyncService";

async function handleAppLaunch(userId: string) {
  // ... existing auth logic ...

  // Sync any unsynced health data
  const syncResult = await syncLocalHealthDataToBackend(userId);
  if (syncResult.synced > 0) {
    console.log(`📊 Synced ${syncResult.synced} health records to backend`);
  }
}
```

---

## Data Flow Architecture

### Local-First Strategy (Recommended)
```
Save Flow:
  1. User logs health metric
  2. Save to AsyncStorage immediately (fast, offline)
  3. Queue for backend sync
  4. Sync in background (non-blocking)
  5. Update UI when synced

Read Flow:
  1. Check AsyncStorage first (fastest)
  2. Verify with backend (cloud source of truth)
  3. Merge data if both exist
  4. Show UI with latest data
```

### Benefits
- ✅ **Instant feedback** - Local save is immediate
- ✅ **Offline support** - Works without internet
- ✅ **Reliable** - Data is backed up to cloud
- ✅ **Multi-device** - Can access from any device after sync
- ✅ **Bandwidth efficient** - Batch syncs when possible

---

## Supabase Table Schema

```sql
CREATE TABLE health_data (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  date_key text,              -- "2026-04-18"
  steps int,
  average_heart_rate int,
  peak_heart_rate int,
  calories_burned int,
  active_minutes int,
  distance int,
  provider text,              -- "manual", "google-fit", "apple-health"
  last_synced_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  
  UNIQUE(user_id, date_key)
);
```

---

## Available Functions

### healthService.ts (Local Storage)
```typescript
// Save/fetch from AsyncStorage
saveDailyHealthSummary(summary)
getDailyHealthSummary(dateKey)
getHealthDataRange(startDate, endDate)

// Generate insights
generateHealthInsights(summary) → HealthInsight[]
```

### healthSyncService.ts (Backend Sync) - NEW
```typescript
// Backend operations
saveHealthDataToBackend(userId, summary)
fetchHealthDataFromBackend(userId, dateKey)
fetchHealthDataRangeFromBackend(userId, startDate, endDate)
deleteHealthDataFromBackend(userId, dateKey)

// Batch sync
syncLocalHealthDataToBackend(userId)

// Real API placeholders
fetchFromGoogleFit(userId, dateKey)      // TODO
fetchFromAppleHealth(userId, dateKey)    // TODO
```

---

## Next Steps

### Immediate (Getting Backend Sync Working)
1. [ ] Update `healthService.ts` to call `saveHealthDataToBackend()`
2. [ ] Update `HealthInsightsCard.tsx` to load from backend
3. [ ] Pass `userId` prop through component tree
4. [ ] Test backend sync with manual health data entry

### Short Term (Real Integrations)
1. [ ] Implement Google Fit OAuth + API integration
2. [ ] Implement Apple HealthKit integration (requires native code)
3. [ ] Add automatic daily syncing service
4. [ ] Persist sync errors for retry logic

### Medium Term (Advanced Features)
1. [ ] Historical data charts/graphs
2. [ ] Health trend analysis
3. [ ] Alerts for anomalies
4. [ ] Integration with workouts (HR during exercise)
5. [ ] Integration with nutrition (calorie sync)

### Long Term (Phase 7 Full)
1. [ ] Smartwatch companion app
2. [ ] Real-time push notifications
3. [ ] Health data export (CSV, PDF)
4. [ ] Integration with wearable APIs (Fitbit, Whoop, etc.)
5. [ ] ML-based health recommendations

---

## Testing

### Test Manual Health Entry
```typescript
import { saveDailyHealthSummary } from "./src/healthService";
import { saveHealthDataToBackend } from "./src/healthSyncService";

const today = new Date().toISOString().split("T")[0];
const testData: DailyHealthSummary = {
  dateKey: today,
  steps: 8500,
  averageHeartRate: 72,
  peakHeartRate: 125,
  caloriesBurned: 2200,
  activeMinutes: 60,
  distance: 6500,
  lastSyncedAt: new Date().toISOString(),
  provider: "manual"
};

// Save locally
await saveDailyHealthSummary(testData);

// Sync to backend
const result = await saveHealthDataToBackend(userId, testData);
console.log("Backend sync:", result);
```

### Verify Backend Data
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Navigate to `health_data` table
3. Verify your test record was created
4. Check user_id matches your authenticated user

---

## Troubleshooting

### Data Not Appearing in Supabase
- [ ] Check RLS policies are enabled
- [ ] Verify user_id matches authenticated user
- [ ] Check network request in DevTools
- [ ] Verify `date_key` format is "YYYY-MM-DD"

### Sync Errors
- [ ] Check Supabase API is accessible
- [ ] Verify user has write permissions
- [ ] Check table exists: `SELECT * FROM health_data LIMIT 1;`
- [ ] Check auth token is valid

### Data Not Loading in UI
- [ ] Verify userId is being passed to components
- [ ] Check AsyncStorage has data: `await getDailyHealthSummary(today)`
- [ ] Check backend fetch is being called
- [ ] Verify RLS allows select for your user

---

## Files Updated/Created

| File | Changes | Purpose |
|------|---------|---------|
| `src/healthSyncService.ts` | ✅ NEW | Backend sync operations |
| `supabase/schema.sql` | ✅ UPDATED | Added health_data table + RLS |
| `src/healthService.ts` | ⏳ TODO | Add backend sync call |
| `src/components/cards/HealthInsightsCard.tsx` | ⏳ TODO | Load from backend |
| `App.tsx` | ⏳ TODO | Sync on app launch |

---

## Monitoring

Monitor sync health with:
```typescript
const status = await getHealthSyncStatus();
console.log(`Status: ${status.status}`);
console.log(`Last synced: ${status.lastSyncedAt}`);
console.log(`Errors: ${status.errorMessage}`);
```

---

## Questions?

Refer back to this guide when:
- Backend isn't syncing
- Data appears on one device but not another
- Need to implement real API integrations
- Want to add advanced analytics

The architecture is production-ready. Just need to wire it up! 🚀
