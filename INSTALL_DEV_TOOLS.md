# Development Tools Installation Guide

Follow these steps to install the necessary tools for iOS and Android development.

## 📋 Installation Checklist

- [x] Homebrew ✅ (Already installed)
- [x] Xcode Command Line Tools ✅ (Already installed)
- [ ] CocoaPods (Installing now...)
- [ ] Xcode (Full app)
- [ ] Android Studio

---

## 🍎 iOS Development Setup

### Step 1: Install Xcode (Required)

**Option A: Mac App Store (Recommended)**

1. Open the **Mac App Store**
2. Search for "Xcode"
3. Click **Get** / **Install**
4. Wait for download (this is ~15GB and takes a while)
5. Once installed, open Xcode once to accept the license agreement

**Download link**: [Xcode on App Store](https://apps.apple.com/us/app/xcode/id497799835)

**Option B: Direct Download**

1. Visit [Apple Developer Downloads](https://developer.apple.com/download/all/)
2. Sign in with your Apple ID (free)
3. Download the latest Xcode for your macOS version
4. Install the downloaded Xcode.xip file

### Step 2: Configure Xcode

After installing Xcode, run in terminal:

```bash
# Accept Xcode license
sudo xcodebuild -license accept

# Select Xcode as active developer directory
sudo xcode-select -s /Applications/Xcode.app/Contents/Developer

# Verify installation
xcodebuild -version
```

### Step 3: Install CocoaPods (In Progress)

CocoaPods is installing now via Homebrew. After it completes, verify:

```bash
pod --version
```

### Step 4: Setup iOS Project

Once Xcode and CocoaPods are installed:

```bash
# Navigate to iOS folder
cd ios/App

# Install iOS dependencies
pod install

# Return to project root
cd ../..

# Open project in Xcode
npm run mobile:open:ios
```

---

## 🤖 Android Development Setup

### Step 1: Install Android Studio

1. **Download Android Studio**:
   - Visit: https://developer.android.com/studio
   - Click **Download Android Studio**
   - Accept the terms and download

2. **Install Android Studio**:
   - Open the downloaded DMG file
   - Drag "Android Studio" to Applications folder
   - Open Android Studio from Applications

3. **Complete Setup Wizard**:
   - Choose "Standard" installation
   - Accept all component licenses
   - Wait for SDK components to download (~5-10GB)

### Step 2: Configure Android SDK

Android Studio will automatically install:
- ✅ Android SDK
- ✅ Android SDK Platform
- ✅ Android Virtual Device (AVD)
- ✅ Build tools

### Step 3: Create Android Emulator

1. In Android Studio, go to **Tools → Device Manager**
2. Click **Create Device**
3. Choose a device (e.g., "Pixel 6")
4. Select a system image (e.g., "API 34 - Android 14")
5. Click **Finish**

### Step 4: Open Your Project

```bash
# Open project in Android Studio
npm run mobile:open:android
```

In Android Studio:
1. Wait for Gradle sync to complete
2. Select your emulator from the device dropdown
3. Click the green **Run** button (▶️)
4. Your app will launch in the emulator!

---

## ⚡ Quick Commands Reference

Once everything is installed:

```bash
# Sync web changes to mobile
npm run mobile:sync

# iOS
npm run mobile:open:ios      # Open in Xcode
npm run mobile:run:ios        # Run on simulator

# Android
npm run mobile:open:android   # Open in Android Studio
npm run mobile:run:android    # Run on emulator
```

---

## 🔍 Verify Installation

### Check iOS Setup:
```bash
xcodebuild -version
pod --version
```

Should output:
```
Xcode 14.x
Build version XXXXX
1.x.x
```

### Check Android Setup:
```bash
# Check Android Studio installation
ls -la "/Applications/Android Studio.app"

# Check SDK location (after Android Studio setup)
ls -la ~/Library/Android/sdk
```

---

## 🐛 Troubleshooting

### Xcode Issues

**"xcode-select: error: tool 'xcodebuild' requires Xcode"**
- Solution: Install full Xcode app, not just command-line tools
- Run: `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer`

**"Pod install failed"**
- Solution: Make sure CocoaPods is installed: `brew install cocoapods`

### Android Studio Issues

**"SDK location not found"**
- Solution: Open Android Studio → Preferences → Appearance & Behavior → System Settings → Android SDK
- Note the SDK path and create `android/local.properties`:
  ```
  sdk.dir=/Users/YOUR_USERNAME/Library/Android/sdk
  ```

**"Gradle sync failed"**
- Solution: Wait for first sync to complete, or click "Sync Now" in Android Studio

**"No emulators found"**
- Solution: Create an AVD via Tools → Device Manager

---

## 📱 Testing Your App

### iOS Simulator

1. Open Xcode: `npm run mobile:open:ios`
2. Select a simulator (e.g., iPhone 15)
3. Click the Play button (▶️)
4. Your app launches with the green scarf icon! 🧣

### Android Emulator

1. Open Android Studio: `npm run mobile:open:android`
2. Start your AVD (emulator)
3. Click Run (▶️)
4. Your app launches with the green scarf icon! 🧣

---

## 📦 Disk Space Requirements

- **Xcode**: ~15GB
- **Android Studio + SDK**: ~10GB
- **Emulators**: ~2-5GB each
- **Total**: ~25-30GB free space recommended

---

## ⏱️ Installation Time Estimates

- **Xcode**: 30-60 minutes (depending on internet speed)
- **Android Studio**: 20-40 minutes
- **CocoaPods**: 1-2 minutes
- **First Gradle sync**: 5-10 minutes

---

## 🎯 Next Steps After Installation

1. ✅ Install Xcode from Mac App Store
2. ✅ Install Android Studio from website
3. ✅ Run `pod install` in `ios/App` folder
4. ✅ Open projects and verify icons
5. ✅ Test on simulators/emulators
6. 🚀 Build for App Store / Play Store (see `MOBILE_BUILD_GUIDE.md`)

---

## 💡 Alternative: Use Online Build Services

If you don't want to install these large tools locally, consider:

- **Expo Application Services (EAS)**: Build in the cloud
- **Bitrise**: CI/CD with cloud builds
- **Codemagic**: Cloud build service

However, for local testing and development, installing the tools is recommended.

---

Need help? Check the comprehensive guide: **`MOBILE_BUILD_GUIDE.md`**
