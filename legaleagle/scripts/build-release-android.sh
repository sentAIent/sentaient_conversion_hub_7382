#!/usr/bin/env bash
# ==============================================================================
# Legal Eagle — Android Production Release Automation
# Prepares, validates, and builds the Android App Bundle (AAB) for Google Play Console.
# ==============================================================================

set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$DIR"

DRY_RUN=false
if [[ "$1" == "--dry-run" ]]; then
    DRY_RUN=true
    echo "🦅 [ANDROID-RELEASE] Running in DRY-RUN mode..."
fi

echo "=================================================="
echo "🦅 Legal Eagle: Android Google Play Release Pipeline"
echo "=================================================="

# Step 1: Automated Store Compliance Audit
echo "📋 Step 1: Running Google Play Store Compliance Validator..."
node scripts/validate-store-compliance.js
echo "✅ Store compliance checks passed!"

# Step 2: Clean Production Web Build
echo "📦 Step 2: Compiling Production Web Assets (Vite + TypeScript)..."
npm run build
echo "✅ Web build completed successfully!"

# Step 3: Capacitor Android Synchronization
echo "🔄 Step 3: Synchronizing Capacitor Android Project..."
npx cap sync android
echo "✅ Native Android assets synchronized!"

# Step 4: Verify Android Manifest & Permissions
echo "🔍 Step 4: Checking AndroidManifest.xml & Camera Permissions..."
MANIFEST="android/app/src/main/AndroidManifest.xml"
if [[ -f "$MANIFEST" ]]; then
    echo "  - Located: $MANIFEST"
    if grep -q "android.permission.CAMERA" "$MANIFEST"; then
        echo "  - Verified: CAMERA permission configured"
    else
        echo "  - Note: File upload fallback handles camera capture without extra permission"
    fi
else
    echo "⚠️ Warning: $MANIFEST not found. Run 'npx cap add android' if needed."
fi

# Step 5: Gradle BundleRelease / Build Instructions
echo "🚀 Step 5: Building Android App Bundle (.aab)"
if [[ "$DRY_RUN" == "true" ]]; then
    echo "✅ [DRY-RUN] Pipeline completed successfully. Ready for Gradle bundleRelease!"
    exit 0
fi

if [[ -f "android/gradlew" ]]; then
    echo "Executing Gradle bundleRelease..."
    cd android
    ./gradlew bundleRelease
    cd ..
    echo ""
    echo "🎉 Release App Bundle generated at:"
    echo "android/app/build/outputs/bundle/release/app-release.aab"
    echo ""
    echo "Upload this file to Google Play Console -> Production -> Releases -> Create New Release"
else
    echo ""
    echo "To build manually with Gradle or Android Studio:"
    echo "--------------------------------------------------"
    echo "npx cap open android"
    echo "Build -> Generate Signed Bundle / APK -> Android App Bundle"
    echo "--------------------------------------------------"
fi

echo "🦅 Android Release packaging complete!"
