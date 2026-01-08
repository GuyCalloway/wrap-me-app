#!/bin/bash

# Android Emulator Setup Script for WrapMe App
# Sets up environment and provides commands to manage emulator

# Set Android SDK location
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
export PATH=$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH

echo "🤖 WrapMe Android Emulator Manager"
echo "===================================="
echo ""
echo "ANDROID_HOME: $ANDROID_HOME"
echo ""

# Check what's installed
echo "📦 Installed SDK Components:"
sdkmanager --list_installed 2>/dev/null | grep -E "Path|emulator|system-images" | head -10
echo ""

# Check for AVDs
echo "📱 Available Virtual Devices:"
if [ -d "$HOME/.android/avd" ]; then
    avdmanager list avd | grep "Name:" || echo "   No AVDs created yet"
else
    echo "   No AVDs created yet"
fi
echo ""

echo "💡 Quick Commands:"
echo "   Create AVD:    ./android-emulator-setup.sh create"
echo "   List AVDs:     ./android-emulator-setup.sh list"
echo "   Start AVD:     ./android-emulator-setup.sh start"
echo "   Run app:       npm run mobile:run:android"
echo ""

# Handle commands
case "$1" in
    create)
        echo "🔧 Creating Android Virtual Device..."
        echo ""
        echo "Available system images:"
        sdkmanager --list | grep "system-images" | grep "google_apis"
        echo ""

        AVD_NAME="WrapMe_Emulator"
        SYSTEM_IMAGE="system-images;android-34;google_apis;arm64-v8a"

        echo "Creating AVD: $AVD_NAME"
        echo "System image: $SYSTEM_IMAGE"
        echo ""

        echo "no" | avdmanager create avd \
            --name "$AVD_NAME" \
            --package "$SYSTEM_IMAGE" \
            --device "pixel_6"

        if [ $? -eq 0 ]; then
            echo ""
            echo "✅ AVD created successfully!"
            echo ""
            echo "Next: Run './android-emulator-setup.sh start' to launch it"
        else
            echo ""
            echo "❌ Failed to create AVD"
            echo "Make sure the system image is installed:"
            echo "   sdkmanager \"$SYSTEM_IMAGE\""
        fi
        ;;

    list)
        echo "📱 Installed Virtual Devices:"
        avdmanager list avd
        ;;

    start)
        AVD_NAME="WrapMe_Emulator"
        echo "🚀 Starting emulator: $AVD_NAME"
        echo ""
        echo "This will open the emulator in a new window..."
        echo "Press Ctrl+C to stop the emulator"
        echo ""

        # Start emulator
        emulator -avd "$AVD_NAME" -no-snapshot-load
        ;;

    *)
        # Default: just show info
        ;;
esac
