#!/bin/bash

# Android Icon Setup Script using macOS built-in 'sips' tool
# No need for ImageMagick!

set -e

echo "🤖 Setting up Android icons using macOS sips..."

ICON_512="public/images/icon-512.png"
ANDROID_RES="android/app/src/main/res"

if [ ! -f "$ICON_512" ]; then
    echo "❌ Error: $ICON_512 not found"
    exit 1
fi

if [ ! -d "$ANDROID_RES" ]; then
    echo "❌ Error: Android res folder not found. Run 'npx cap sync android' first."
    exit 1
fi

# Create icon directories
mkdir -p "$ANDROID_RES/mipmap-mdpi"
mkdir -p "$ANDROID_RES/mipmap-hdpi"
mkdir -p "$ANDROID_RES/mipmap-xhdpi"
mkdir -p "$ANDROID_RES/mipmap-xxhdpi"
mkdir -p "$ANDROID_RES/mipmap-xxxhdpi"

echo "   Generating Android icon sizes..."

# Generate different sizes using sips (macOS built-in)
sips -z 48 48 "$ICON_512" --out "$ANDROID_RES/mipmap-mdpi/ic_launcher.png" > /dev/null
sips -z 72 72 "$ICON_512" --out "$ANDROID_RES/mipmap-hdpi/ic_launcher.png" > /dev/null
sips -z 96 96 "$ICON_512" --out "$ANDROID_RES/mipmap-xhdpi/ic_launcher.png" > /dev/null
sips -z 144 144 "$ICON_512" --out "$ANDROID_RES/mipmap-xxhdpi/ic_launcher.png" > /dev/null
sips -z 192 192 "$ICON_512" --out "$ANDROID_RES/mipmap-xxxhdpi/ic_launcher.png" > /dev/null

# Generate round icons (same sizes)
sips -z 48 48 "$ICON_512" --out "$ANDROID_RES/mipmap-mdpi/ic_launcher_round.png" > /dev/null
sips -z 72 72 "$ICON_512" --out "$ANDROID_RES/mipmap-hdpi/ic_launcher_round.png" > /dev/null
sips -z 96 96 "$ICON_512" --out "$ANDROID_RES/mipmap-xhdpi/ic_launcher_round.png" > /dev/null
sips -z 144 144 "$ICON_512" --out "$ANDROID_RES/mipmap-xxhdpi/ic_launcher_round.png" > /dev/null
sips -z 192 192 "$ICON_512" --out "$ANDROID_RES/mipmap-xxxhdpi/ic_launcher_round.png" > /dev/null

echo "   ✅ Android icons generated for all densities!"
echo ""
echo "📋 Generated files:"
echo "   • mipmap-mdpi (48x48)"
echo "   • mipmap-hdpi (72x72)"
echo "   • mipmap-xhdpi (96x96)"
echo "   • mipmap-xxhdpi (144x144)"
echo "   • mipmap-xxxhdpi (192x192)"
echo ""
echo "✨ Android icons setup complete!"
echo ""
echo "🔍 Verify in Android Studio:"
echo "   npm run mobile:open:android"
echo ""
