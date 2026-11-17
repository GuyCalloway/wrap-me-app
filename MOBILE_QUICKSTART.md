# WrapMe Mobile - Quick Start Guide

Your app is now ready for mobile deployment! 📱

## ⚡ Quick Commands

```bash
# Sync web changes to mobile apps
npm run mobile:sync

# Open in Xcode (iOS)
npm run mobile:open:ios

# Open in Android Studio
npm run mobile:open:android

# Run on iOS simulator/device
npm run mobile:run:ios

# Run on Android emulator/device
npm run mobile:run:android
```

## 📖 Next Steps

### Option 1: Test on Simulator/Emulator (Recommended First)

**iOS**:
```bash
npm run mobile:sync:ios
npm run mobile:open:ios
```
Then click the Play button in Xcode (requires Xcode installed on macOS)

**Android**:
```bash
npm run mobile:sync:android
npm run mobile:open:android
```
Then click Run in Android Studio (requires Android Studio installed)

### Option 2: Build for App Stores

See the comprehensive guide: **[MOBILE_BUILD_GUIDE.md](./MOBILE_BUILD_GUIDE.md)**

This covers:
- ✅ App Store submission (iOS)
- ✅ Play Store submission (Android)
- ✅ Icon generation
- ✅ Signing and certificates
- ✅ Common troubleshooting

## 🎨 Before Submitting

### 1. Create App Icons

You need icons in multiple sizes. Use these tools:

- **All platforms**: https://icon.kitchen/
- **iOS**: https://appicon.co/
- **Android**: https://romannurik.github.io/AndroidAssetStudio/

Start with a **1024x1024px** master icon and generate all sizes.

### 2. Update App Information

**iOS**: Open `ios/App/App.xcworkspace` in Xcode
- Update Bundle Identifier (currently: `com.wrapme.app`)
- Add your Apple Developer Team
- Configure version numbers

**Android**: Edit `android/app/build.gradle`
- Update `versionCode` and `versionName`
- Configure signing (see full guide)

### 3. Test Thoroughly

- ✅ Test on multiple devices/simulators
- ✅ Verify geolocation works
- ✅ Check all clothing recommendations
- ✅ Test weather API integration
- ✅ Verify offline behavior

## 📁 Project Structure

```
wrap-me-app/
├── public/              # Your web app (HTML, CSS, JS)
├── ios/                 # iOS native project (generated)
│   └── App/
│       ├── App.xcodeproj
│       └── App.xcworkspace  ← Open this in Xcode
├── android/             # Android native project (generated)
│   ├── app/
│   └── build.gradle     ← Open this folder in Android Studio
├── capacitor.config.json  # Capacitor configuration
└── MOBILE_BUILD_GUIDE.md  # Comprehensive deployment guide
```

## ⚙️ Configuration

### App Identifier

Currently set to: **`com.wrapme.app`**

To change it:
1. Update `capacitor.config.json` → `appId`
2. Update `android/app/build.gradle` → `applicationId`
3. Update iOS Bundle ID in Xcode

### App Name

Currently set to: **"WrapMe"**

To change it:
1. Update `capacitor.config.json` → `appName`
2. Update `android/app/src/main/res/values/strings.xml`
3. Update iOS Display Name in Xcode

## 🔧 Troubleshooting

### "Command not found: cap"

```bash
npm install
```

### iOS: "No provisioning profiles found"

You need to:
1. Install Xcode from the Mac App Store
2. Create/login to Apple Developer Account
3. Select your team in Xcode → Signing & Capabilities

### Android: "SDK location not found"

Create `android/local.properties`:
```
sdk.dir=/Users/YOUR_USERNAME/Library/Android/sdk
```

### After making web changes, mobile app doesn't update

Always sync after changes:
```bash
npm run mobile:sync
```

## 📞 Need Help?

- **Full deployment guide**: [MOBILE_BUILD_GUIDE.md](./MOBILE_BUILD_GUIDE.md)
- **Capacitor docs**: https://capacitorjs.com/docs
- **iOS submission**: https://developer.apple.com/app-store/submissions/
- **Android submission**: https://support.google.com/googleplay/android-developer/

---

**Ready to ship? 🚀 See MOBILE_BUILD_GUIDE.md for detailed App Store submission instructions!**
