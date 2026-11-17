# WrapMe Mobile App Build Guide

This guide will help you build and deploy the WrapMe app to both the Apple App Store and Google Play Store.

## 📋 Prerequisites

### For Both Platforms
- Node.js 16+ installed
- Project dependencies installed: `npm install`

### For iOS (macOS only)
- macOS computer with Xcode 14+ installed
- Apple Developer Account ($99/year)
- CocoaPods installed: `sudo gem install cocoapods`

### For Android
- Android Studio installed
- Java Development Kit (JDK) 11 or higher
- Google Play Developer Account ($25 one-time fee)

---

## 🍎 iOS Build Instructions

### 1. Complete iOS Setup (First Time Only)

```bash
# Install CocoaPods dependencies
cd ios/App
pod install
cd ../..
```

### 2. Update Web Assets

Every time you make changes to your web app, sync them to iOS:

```bash
npm run build  # If you have a build step
npx cap sync ios
```

### 3. Open in Xcode

```bash
npx cap open ios
```

### 4. Configure App in Xcode

1. **Select your development team**:
   - Click on the project in the left sidebar
   - Under "Signing & Capabilities", select your Apple Developer team
   - Xcode will automatically generate provisioning profiles

2. **Update Bundle Identifier** (if needed):
   - Currently set to: `com.wrapme.app`
   - Must be unique in the App Store
   - Format: `com.yourcompany.wrapme`

3. **Update Version Numbers**:
   - General → Identity → Version: `1.0.0`
   - General → Identity → Build: `1`

4. **Configure App Icons**:
   - Click on `Assets.xcassets` → `AppIcon`
   - Drag and drop your app icons (various sizes required)
   - Required sizes: 20x20, 29x29, 40x40, 58x58, 60x60, 76x76, 80x80, 87x87, 120x120, 152x152, 167x167, 180x180, 1024x1024

5. **Configure Permissions** (if using location):
   - Select `Info.plist`
   - Add these keys:
     - `NSLocationWhenInUseUsageDescription`: "WrapMe needs your location to provide accurate weather-based clothing recommendations"
     - `NSLocationAlwaysUsageDescription`: "WrapMe needs your location to provide accurate weather-based clothing recommendations"

### 5. Test on Simulator

```bash
# Run on simulator
npx cap run ios
```

Or in Xcode: Select a simulator → Click Play button

### 6. Test on Physical Device

1. Connect your iPhone via USB
2. Select your device in Xcode
3. Click Play button
4. First time: Trust developer certificate on your iPhone (Settings → General → VPN & Device Management)

### 7. Build for App Store

1. In Xcode, select **Any iOS Device (arm64)** as the build target
2. Go to **Product → Archive**
3. Once complete, the Organizer window opens
4. Click **Distribute App**
5. Select **App Store Connect**
6. Follow the wizard to upload to App Store Connect

### 8. Submit to App Store

1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Create a new app listing
3. Fill in all required metadata:
   - App name: "WrapMe"
   - Description
   - Keywords
   - Screenshots (required sizes for different devices)
   - Privacy policy URL
   - Support URL
4. Select the build you uploaded
5. Submit for review

**Review time**: Typically 24-48 hours

---

## 🤖 Android Build Instructions

### 1. Update Web Assets

Every time you make changes to your web app, sync them to Android:

```bash
npm run build  # If you have a build step
npx cap sync android
```

### 2. Open in Android Studio

```bash
npx cap open android
```

### 3. Configure App in Android Studio

1. **Update App Information**:
   - File: `android/app/build.gradle`
   - Set `versionCode` (integer, increment for each release)
   - Set `versionName` (e.g., "1.0.0")

2. **Update App Name** (if needed):
   - File: `android/app/src/main/res/values/strings.xml`
   - Already set to "WrapMe"

3. **Configure App Icons**:
   - Generate icons using [Android Asset Studio](https://romannurik.github.io/AndroidAssetStudio/)
   - Or use Image Asset tool in Android Studio: Right-click `res` → New → Image Asset
   - Place icons in:
     - `android/app/src/main/res/mipmap-hdpi/`
     - `android/app/src/main/res/mipmap-mdpi/`
     - `android/app/src/main/res/mipmap-xhdpi/`
     - `android/app/src/main/res/mipmap-xxhdpi/`
     - `android/app/src/main/res/mipmap-xxxhdpi/`

4. **Configure Permissions**:
   - File: `android/app/src/main/AndroidManifest.xml`
   - Location permission is already configured
   - Internet permission is already configured

### 4. Test on Emulator

1. Create an Android Virtual Device (AVD) in Android Studio
2. Run the app: **Run → Run 'app'**

Or via command line:
```bash
npx cap run android
```

### 5. Test on Physical Device

1. Enable Developer Mode on your Android device
2. Enable USB Debugging
3. Connect via USB
4. Select your device in Android Studio
5. Click Run

### 6. Build Release APK/AAB

#### Generate Signing Key (First Time Only)

```bash
cd android/app
keytool -genkey -v -keystore wrapme-release-key.keystore -alias wrapme -keyalg RSA -keysize 2048 -validity 10000
```

**⚠️ IMPORTANT**:
- Save the keystore file securely
- Remember your passwords
- **NEVER commit the keystore to git**
- If you lose this, you cannot update your app on Play Store

#### Configure Signing in Android Studio

1. Create file: `android/key.properties` with:
```properties
storePassword=YOUR_KEYSTORE_PASSWORD
keyPassword=YOUR_KEY_PASSWORD
keyAlias=wrapme
storeFile=app/wrapme-release-key.keystore
```

2. Update `android/app/build.gradle`:

```gradle
// Add after android { block
def keystoreProperties = new Properties()
def keystorePropertiesFile = rootProject.file('key.properties')
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}

android {
    ...
    signingConfigs {
        release {
            keyAlias keystoreProperties['keyAlias']
            keyPassword keystoreProperties['keyPassword']
            storeFile keystoreProperties['storeFile'] ? file(keystoreProperties['storeFile']) : null
            storePassword keystoreProperties['storePassword']
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
}
```

#### Build the Release

In Android Studio:
1. **Build → Generate Signed Bundle / APK**
2. Select **Android App Bundle** (required for Play Store)
3. Select your keystore
4. Enter passwords
5. Select **release** build variant
6. Click **Finish**

Or via command line:
```bash
cd android
./gradlew bundleRelease
```

The AAB file will be at: `android/app/build/outputs/bundle/release/app-release.aab`

### 7. Submit to Google Play Store

1. Go to [Google Play Console](https://play.google.com/console)
2. Create a new app
3. Fill in Store Listing:
   - App name: "WrapMe"
   - Short description
   - Full description
   - Screenshots (required for phone, tablet)
   - Feature graphic (1024 x 500)
   - App icon (512 x 512)
   - Privacy policy URL
4. Go to **Production → Create new release**
5. Upload your AAB file
6. Fill in release notes
7. Review and rollout

**Review time**: Typically a few hours to a few days

---

## 🎨 Creating App Icons

### Recommended Icon Sizes

Create a master icon at **1024x1024px** and generate all other sizes from it.

#### Tools for Icon Generation

- **iOS**: [App Icon Generator](https://appicon.co/)
- **Android**: [Android Asset Studio](https://romannurik.github.io/AndroidAssetStudio/)
- **Both**: [Icon Kitchen](https://icon.kitchen/)

### Icon Design Guidelines

- **iOS**: Rounded corners are automatically applied
- **Android**: Can have transparency, but provide adaptive icon
- Use simple, recognizable design
- Ensure it looks good at small sizes
- Test on both light and dark backgrounds

---

## 🔄 Update Workflow

When you need to update the app:

### 1. Update Web Code

Make changes to your web app in the `public/` directory.

### 2. Increment Version Numbers

**iOS** (Xcode):
- Version: 1.0.0 → 1.0.1 (for minor updates)
- Build: 1 → 2 (must increment every upload)

**Android** (`android/app/build.gradle`):
```gradle
versionCode 2  // Increment by 1
versionName "1.0.1"  // Semantic versioning
```

### 3. Sync and Build

```bash
# Sync web assets
npx cap sync

# iOS
npx cap open ios
# Then archive in Xcode

# Android
npx cap open android
# Then generate signed bundle
```

### 4. Test Thoroughly

- Test on multiple devices
- Test all features
- Verify geolocation works
- Test offline behavior

### 5. Submit Updates

Follow the same submission process as initial release.

---

## 🛠️ Useful Commands

```bash
# Sync web code to native projects
npx cap sync

# Update native dependencies
npx cap sync ios
npx cap sync android

# Open in IDEs
npx cap open ios
npx cap open android

# Run on device/emulator
npx cap run ios
npx cap run android

# Add plugins
npm install @capacitor/[plugin-name]
npx cap sync
```

---

## 📱 App Store Metadata Checklist

### Both Stores
- [ ] App name
- [ ] App description (short and long)
- [ ] Keywords/categories
- [ ] Screenshots (multiple device sizes)
- [ ] App icon (1024x1024)
- [ ] Privacy policy URL
- [ ] Support/contact URL
- [ ] Content rating

### iOS Specific
- [ ] Apple ID created
- [ ] Bundle ID registered
- [ ] Signing certificate configured
- [ ] App Store screenshots (6.7", 6.5", 5.5" iPhones, 12.9" iPad)
- [ ] App preview video (optional)

### Android Specific
- [ ] Keystore generated and backed up
- [ ] Feature graphic (1024 x 500)
- [ ] Screenshots (phone: 16:9 or 9:16, tablet: 16:9 or 9:16)
- [ ] Content rating questionnaire completed

---

## ⚠️ Common Issues

### iOS

**"No provisioning profiles found"**
- Solution: Select your development team in Xcode

**"Pod install failed"**
- Solution: Run `sudo gem install cocoapods` and `cd ios/App && pod install`

**"Untrusted Developer"**
- Solution: On iOS device, go to Settings → General → VPN & Device Management → Trust

### Android

**"SDK location not found"**
- Solution: Create `android/local.properties` with: `sdk.dir=/Users/YOUR_USERNAME/Library/Android/sdk`

**"Build failed: Could not find signingConfig"**
- Solution: Ensure `key.properties` exists and paths are correct

**"INSTALL_FAILED_UPDATE_INCOMPATIBLE"**
- Solution: Uninstall the app from device and reinstall

---

## 📝 Maintenance Tips

1. **Keep dependencies updated**:
   ```bash
   npm update
   npx cap sync
   ```

2. **Test on latest OS versions**: Before each release

3. **Monitor crash reports**: Check App Store Connect and Google Play Console

4. **Respond to reviews**: Engage with user feedback

5. **Backup keystore**: Store Android keystore in secure location (password manager, encrypted backup)

---

## 🔗 Useful Resources

- [Capacitor Documentation](https://capacitorjs.com/docs)
- [Apple Developer Documentation](https://developer.apple.com/documentation/)
- [Android Developer Documentation](https://developer.android.com/docs)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Google Play Policy Center](https://play.google.com/about/developer-content-policy/)

---

## 📞 Support

For technical questions about the WrapMe app build process, refer to the main repository or contact the development team.

---

**Good luck with your app store submission! 🚀**
