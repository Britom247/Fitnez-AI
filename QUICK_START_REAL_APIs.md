# Quick Start: Real Google Fit + Apple Health

## 1. Build requirement (important)
Real Google Fit (`react-native-google-fit`) and Apple Health (`react-native-health`) do **not** work in plain Expo Go.
Use a **development build**.

## 2. Config already added
This project now includes:
- `app.json`
  - iOS HealthKit entitlements + usage descriptions
  - Android permissions for activity recognition/sensors
- `eas.json`
  - `development`, `preview`, and `production` profiles

## 3. Install dependencies
```bash
npm install
```

## 4. Sign in to Expo/EAS
```bash
npx eas login
```

## 5. Build development clients

### Android
```bash
npx eas build --platform android --profile development
```

### iOS
```bash
npx eas build --platform ios --profile development
```

Install the generated app on device.

## 6. Run Metro for the dev client
```bash
npx expo start --dev-client
```

## 7. Test in app
Go to:
`Profile -> Ecosystem & Integrations`

Then:
1. Connect Google Fit (Android) or Apple Health (iOS)
2. Enable step/heart-rate tracking
3. Tap `Sync Integrations Now`

Expected:
- Steps and heart rate update in Profile
- Last synced time updates
- Data is persisted and can sync to backend through existing health sync service

## 8. Platform notes
- Google Fit: Android only
- Apple Health: iOS only
- iOS simulator usually has limited/no real Health data; use a physical iPhone for reliable testing

## 9. If sync says “SDK not available”
You are likely running Expo Go. Reopen the app with the installed **development client**.
