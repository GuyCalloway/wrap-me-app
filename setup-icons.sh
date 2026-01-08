#!/bin/bash

# WrapMe Icon Setup Script
# This script copies your app icons to iOS and Android projects

set -e

echo "🎨 Setting up app icons for iOS and Android..."

# Check if icon files exist
ICON_1024="public/images/AppIcon~ios-marketing.png"
ICON_512="public/images/icon-512.png"

if [ ! -f "$ICON_1024" ]; then
    echo "❌ Error: $ICON_1024 not found"
    exit 1
fi

if [ ! -f "$ICON_512" ]; then
    echo "❌ Error: $ICON_512 not found"
    exit 1
fi

# iOS Setup
echo ""
echo "📱 Setting up iOS icons..."

IOS_ASSETS="ios/App/App/Assets.xcassets/AppIcon.appiconset"

if [ -d "$IOS_ASSETS" ]; then
    echo "   Copying 1024x1024 icon to iOS..."
    cp "$ICON_1024" "$IOS_ASSETS/AppIcon-1024.png"

    echo "   ✅ iOS marketing icon copied"
    echo "   ⚠️  Note: You'll need to generate other iOS icon sizes"
    echo "   ℹ️  Option 1: Use Xcode's built-in icon generator"
    echo "   ℹ️  Option 2: Visit https://appicon.co/ to generate all sizes"
else
    echo "   ⚠️  iOS Assets folder not found. Run 'npx cap sync ios' first."
fi

# Android Setup
echo ""
echo "🤖 Setting up Android icons..."

ANDROID_RES="android/app/src/main/res"

if [ -d "$ANDROID_RES" ]; then
    # Create icon directories if they don't exist
    mkdir -p "$ANDROID_RES/mipmap-mdpi"
    mkdir -p "$ANDROID_RES/mipmap-hdpi"
    mkdir -p "$ANDROID_RES/mipmap-xhdpi"
    mkdir -p "$ANDROID_RES/mipmap-xxhdpi"
    mkdir -p "$ANDROID_RES/mipmap-xxxhdpi"

    echo "   Using icon-512.png as source..."
    echo "   Generating Android icon sizes with ImageMagick..."

    # Check if ImageMagick is installed
    if command -v convert &> /dev/null; then
        # Generate different sizes
        convert "$ICON_512" -resize 48x48 "$ANDROID_RES/mipmap-mdpi/ic_launcher.png"
        convert "$ICON_512" -resize 72x72 "$ANDROID_RES/mipmap-hdpi/ic_launcher.png"
        convert "$ICON_512" -resize 96x96 "$ANDROID_RES/mipmap-xhdpi/ic_launcher.png"
        convert "$ICON_512" -resize 144x144 "$ANDROID_RES/mipmap-xxhdpi/ic_launcher.png"
        convert "$ICON_512" -resize 192x192 "$ANDROID_RES/mipmap-xxxhdpi/ic_launcher.png"

        # Generate round icons
        convert "$ICON_512" -resize 48x48 "$ANDROID_RES/mipmap-mdpi/ic_launcher_round.png"
        convert "$ICON_512" -resize 72x72 "$ANDROID_RES/mipmap-hdpi/ic_launcher_round.png"
        convert "$ICON_512" -resize 96x96 "$ANDROID_RES/mipmap-xhdpi/ic_launcher_round.png"
        convert "$ICON_512" -resize 144x144 "$ANDROID_RES/mipmap-xxhdpi/ic_launcher_round.png"
        convert "$ICON_512" -resize 192x192 "$ANDROID_RES/mipmap-xxxhdpi/ic_launcher_round.png"

        echo "   ✅ Android icons generated for all densities"
    else
        echo "   ⚠️  ImageMagick not installed. Installing via Homebrew..."
        if command -v brew &> /dev/null; then
            brew install imagemagick

            # Retry generation
            convert "$ICON_512" -resize 48x48 "$ANDROID_RES/mipmap-mdpi/ic_launcher.png"
            convert "$ICON_512" -resize 72x72 "$ANDROID_RES/mipmap-hdpi/ic_launcher.png"
            convert "$ICON_512" -resize 96x96 "$ANDROID_RES/mipmap-xhdpi/ic_launcher.png"
            convert "$ICON_512" -resize 144x144 "$ANDROID_RES/mipmap-xxhdpi/ic_launcher.png"
            convert "$ICON_512" -resize 192x192 "$ANDROID_RES/mipmap-xxxhdpi/ic_launcher.png"

            convert "$ICON_512" -resize 48x48 "$ANDROID_RES/mipmap-mdpi/ic_launcher_round.png"
            convert "$ICON_512" -resize 72x72 "$ANDROID_RES/mipmap-hdpi/ic_launcher_round.png"
            convert "$ICON_512" -resize 96x96 "$ANDROID_RES/mipmap-xhdpi/ic_launcher_round.png"
            convert "$ICON_512" -resize 144x144 "$ANDROID_RES/mipmap-xxhdpi/ic_launcher_round.png"
            convert "$ICON_512" -resize 192x192 "$ANDROID_RES/mipmap-xxxhdpi/ic_launcher_round.png"

            echo "   ✅ ImageMagick installed and Android icons generated"
        else
            echo "   ❌ Please install ImageMagick: brew install imagemagick"
            echo "   Or manually generate icons at: https://icon.kitchen/"
        fi
    fi
else
    echo "   ⚠️  Android res folder not found. Run 'npx cap sync android' first."
fi

echo ""
echo "✨ Icon setup complete!"
echo ""
echo "📋 Next steps:"
echo "   1. For iOS: Open in Xcode and verify icons in Assets.xcassets"
echo "      → npm run mobile:open:ios"
echo ""
echo "   2. For Android: Icons are ready! Open Android Studio to verify"
echo "      → npm run mobile:open:android"
echo ""
echo "   3. For additional iOS sizes, use one of these:"
echo "      • Xcode: Select AppIcon in Assets, drag your 1024x1024 icon"
echo "      • Online: https://appicon.co/"
echo ""
