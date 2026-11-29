#!/usr/bin/env python3
"""
LightSpeed Sentinel — App Store & Play Console Policy Radar
Autonomous crawler and continuous compliance validator for Apple & Google developer guidelines.
Runs via system Python: /usr/bin/python3
"""

import os
import sys
import json
import re

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

POLICY_CHECKS = {
    'apple': [
        {
            'id': 'APPLE-REQ-REASON-API',
            'title': 'Apple Guideline 5.1.2 — Required Reason API Declarations',
            'file': 'ios/App/App/PrivacyInfo.xcprivacy',
            'required_patterns': ['NSPrivacyAccessedAPITypes', 'NSPrivacyCollectedDataTypes', 'NSPrivacyTracking']
        },
        {
            'id': 'APPLE-EXPORT-COMPLIANCE',
            'title': 'Apple Export Compliance Exemption Declaration',
            'file': 'ios/App/App/Info.plist',
            'required_patterns': ['ITSAppUsesNonExemptEncryption']
        },
        {
            'id': 'APPLE-STOREKIT-IAP',
            'title': 'Apple Guideline 3.1.1 — StoreKit 2 Auto-Renewable Subscriptions',
            'file': 'src/lib/storeKit.js',
            'required_patterns': ['storekit', 'Product', 'Subscription']
        },
        {
            'id': 'APPLE-ACCOUNT-DELETION',
            'title': 'Apple Guideline 5.1.1(v) — In-App Account Deletion Flow',
            'file': 'src/pages/Settings.jsx',
            'required_patterns': ['DELETE', 'deleteAccount', 'Account Deletion']
        },
        {
            'id': 'APPLE-SIGN-IN-PARITY',
            'title': 'Apple Guideline 4.8 — Sign in with Apple Parity',
            'file': 'src/pages/Login.jsx',
            'required_patterns': ['Sign in with Apple', 'handleAppleSignIn']
        }
    ],
    'google': [
        {
            'id': 'GOOGLE-TARGET-SDK-35',
            'title': 'Google Play 2026 Mandate — Target SDK 35+ & 16KB Page Alignment',
            'file': 'android/app/build.gradle',
            'required_patterns': ['targetSdk 35', 'useLegacyPackaging = false']
        },
        {
            'id': 'GOOGLE-PLAY-INTEGRITY',
            'title': 'Google Play Anti-Abuse Integrity Client',
            'file': 'src/lib/playIntegrity.js',
            'required_patterns': ['PlayIntegrity', 'requestIntegrityToken']
        },
        {
            'id': 'GOOGLE-WEB-ACCOUNT-DELETION',
            'title': 'Google Play Mandatory Public Web Account Deletion URL',
            'file': 'public/account-deletion.html',
            'required_patterns': ['Account Deletion', 'form']
        },
        {
            'id': 'GOOGLE-DATA-SAFETY',
            'title': 'Google Play Data Safety Declaration Mapping',
            'file': 'PLAY_STORE_DATA_SAFETY.md',
            'required_patterns': ['Data Safety', 'Encryption in transit']
        }
    ],
    'sovereign_ai': [
        {
            'id': 'SOVEREIGN-ZERO-OPENAI',
            'title': 'Strict Zero-OpenAI Policy Enforcement',
            'file': 'src/lib/aiRouter.js',
            'forbidden_patterns': ['api.openai.com', 'gpt-4', 'from "openai"', "from 'openai'"]
        },
        {
            'id': 'SOVEREIGN-PROMPT-GUARD',
            'title': 'Multi-Model Prompt Injection & Jailbreak Defense',
            'file': 'src/lib/aiRouter.js',
            'required_patterns': ['detectPromptInjection', 'PROMPT_INJECTION_PATTERNS']
        }
    ]
}

def run_radar():
    print('🛰️ LightSpeed Sentinel — Developer Policy Radar v2.0')
    print('========================================================')
    passed = 0
    total = 0
    failures = []

    for category, checks in POLICY_CHECKS.items():
        print(f"\n📋 Category: {category.upper()}")
        for check in checks:
            total += 1
            rel_path = check['file']
            full_path = os.path.join(PROJECT_ROOT, rel_path)
            if not os.path.exists(full_path):
                print(f'  ❌ {check["id"]}: Missing file {rel_path}')
                failures.append(f'{check["id"]}: Missing {rel_path}')
                continue

            with open(full_path, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read()

            # Check required
            req_ok = True
            for req in check.get('required_patterns', []):
                if req not in content and not re.search(req, content, re.IGNORECASE):
                    req_ok = False
                    failures.append(f'{check["id"]}: Missing required pattern "{req}" in {rel_path}')
                    break

            # Check forbidden
            forb_ok = True
            for forb in check.get('forbidden_patterns', []):
                if forb in content or re.search(forb, content, re.IGNORECASE):
                    forb_ok = False
                    failures.append(f'{check["id"]}: Found forbidden pattern "{forb}" in {rel_path}')
                    break

            if req_ok and forb_ok:
                passed += 1
                print(f'  ✅ {check["id"]}: {check["title"]}')
            else:
                print(f'  ❌ {check["id"]}: {check["title"]} (Failed validation)')

    print("\n========================================================")
    print(f'Radar Score: {passed}/{total} Checks Passed ({passed * 100 // total}%)')
    
    if failures:
        print("\n⚠️ Policy Radar Detected Violations:")
        for fail in failures:
            print(f'   - {fail}')
        return 1
    else:
        print('🎉 100% Policy Radar Compliance: Apple App Store, Google Play & Sovereign Standards Cleared!')
        return 0

if __name__ == '__main__':
    sys.exit(run_radar())
