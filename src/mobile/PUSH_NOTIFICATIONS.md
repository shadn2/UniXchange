# Push Notifications Setup

## Current Status

Push notifications are **implemented but require a development build** to test on mobile devices.

## Why Push Notifications Don't Work in Expo Go

Starting with Expo SDK 53, **push notifications were removed from Expo Go**. This is a deliberate change by Expo to improve the development experience and security.

## Platform Support

| Platform | Support | Notes |
|----------|---------|-------|
| **iOS (Dev Build)** | ✅ Full Support | Requires development build |
| **Android (Dev Build)** | ✅ Full Support | Requires development build |
| **Expo Go** | ❌ Not Supported | Use development build instead |
| **Web** | ⚠️ Limited | Browser notifications have restrictions |

## How to Test Push Notifications

### Option 1: Create a Development Build (Recommended)

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure EAS
cd src/mobile
eas build:configure

# Build for your device
eas build --profile development --platform android  # or ios
```

After the build completes:
1. Download and install the APK/IPA on your device
2. Push notifications will work!

### Option 2: Test on Production Build

```bash
# Build production version
eas build --profile production --platform android  # or ios
```

### Option 3: Skip Push Notifications (Current Setup)

The app **gracefully handles** when push notifications aren't available:
- ✅ All features work without push notifications
- ✅ Messages still work (just no push alerts)
- ✅ Ratings and listings work normally
- ⚠️ Users won't get instant notifications (they'll see messages when they open the app)

## Current Behavior

The app automatically detects if push notifications are supported:

```
✅ Development/Production Build → Push notifications enabled
⚠️ Expo Go → Push notifications skipped, app continues
⚠️ Web Browser → Push notifications skipped, app continues
```

## Testing Without Push Notifications

You can fully test the app in Expo Go **without push notifications**:

1. **Messages**: ✅ Work (just refresh to see new ones)
2. **Ratings**: ✅ Work completely
3. **Listings**: ✅ Work completely
4. **All other features**: ✅ Work completely

## When You Need Push Notifications

Push notifications are **nice to have** but not required for development. You only need them if:
- Testing the actual notification experience
- Demoing real-time alerts
- Final production app

## Quick Start (Without Push Notifications)

```bash
cd src/mobile
npx expo start

# Choose your option:
# - Press 'w' for web (no push notifications)
# - Press 'a' for Android Expo Go (no push notifications, but all features work)
# - Press 'i' for iOS Expo Go (no push notifications, but all features work)
```

The app will work perfectly - you just won't get push notification alerts.

## Fixing the Console Warnings

The warnings you see are **expected** and safe to ignore:

1. **"shadow* style props are deprecated"** → Cosmetic warning from React Native Paper
2. **"Push notifications not fully supported on web"** → Expected, we handle this gracefully
3. **"Permission may only be requested from inside event handler"** → Web browser security, expected
4. **"Android push notifications removed from Expo Go"** → Expected, use dev build

## Summary

**For Development**: Use Expo Go and ignore push notification warnings - everything else works!

**For Production**: Create a development or production build to enable push notifications.

The app is designed to work **with or without** push notifications! 🎉
