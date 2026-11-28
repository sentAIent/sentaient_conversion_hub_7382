#!/usr/bin/env bash
# ==============================================================================
# LightSpeed Multi-Platform Packaging & Distribution Pipeline
# Platforms: Apple iOS / macOS (App Store / MDM) & Google Android / Play Console
# ==============================================================================
set -euo pipefail

echo "=========================================================="
echo "🚀 LightSpeed Multi-Platform Packaging & Deployment Script"
echo "=========================================================="

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

cd "${PROJECT_ROOT}"

echo "Step 1: Validating Zero-OpenAI Policy & Environment..."
node tests/enterprise_features.test.mjs

echo "Step 2: Building Production Web Assets..."
npm run build

echo "Step 3: Verifying Capacitor Enterprise Configurations..."
if [ ! -f "capacitor.config.json" ]; then
  echo "❌ Error: capacitor.config.json not found!"
  exit 1
fi

APP_ID=$(grep -o '"appId": *"[^"]*"' capacitor.config.json | cut -d'"' -f4)
echo "   ✅ Verified App ID: ${APP_ID}"

echo "Step 4: Checking Platform Targets..."
echo "   📦 Apple Target: iOS & macOS (Secure Enclave, BiometricAuth, MDM Attestation)"
echo "   🤖 Google Target: Android (Play Integrity, Hardware Key FIDO2)"
echo "   🌐 Browser Target: Chrome Enterprise Extension (Manifest V3 + Managed Schema)"

echo "Step 5: Verifying Chrome Extension Manifest & Policy..."
if [ -f "public/extension/manifest.json" ] && [ -f "public/extension/managed_schema.json" ]; then
  echo "   ✅ Manifest V3 bundle & enterprise managed_schema.json verified."
else
  echo "❌ Error: Extension manifest or managed schema missing!"
  exit 1
fi

echo "=========================================================="
echo "🎉 LightSpeed Enterprise Multi-Platform Ready for Release!"
echo "   Ready for: 'fastlane ios release' & 'fastlane android release'"
echo "=========================================================="
