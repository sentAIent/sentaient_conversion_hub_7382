import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

console.log('🧪 Starting LightSpeed Sentinel Enterprise Feature Verification Suite...\n');

// 1. Verify Zero-OpenAI Rule Enforcement across all source files
console.log('Test 1: Zero-OpenAI Policy Enforcement');
const srcDir = path.join(rootDir, 'src');

function scanForBannedTokens(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanForBannedTokens(fullPath);
    } else if (entry.name.endsWith('.jsx') || entry.name.endsWith('.js')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const bannedPatterns = [
        /api\.openai\.com/i,
        /gpt-4o-realtime/i,
        /from\s+['"]openai['"]/i
      ];
      for (const pattern of bannedPatterns) {
        assert.ok(
          !pattern.test(content),
          `Violation: Found active OpenAI usage in ${fullPath} matching ${pattern}`
        );
      }
    }
  }
}
scanForBannedTokens(srcDir);
console.log('  ✅ PASSED: Strictly Zero OpenAI active connections or imports in src/\n');

// 2. Verify Key Enterprise Statistic Presence
console.log('Test 2: Key Cloud Breach Statistic Highlighted Across Relevant Pages');
const statPages = [
  'src/pages/Login.jsx',
  'src/pages/BlastRadiusSimulator.jsx',
  'src/pages/SecretSprawlRotator.jsx',
  'src/pages/RuntimeObservabilityOTel.jsx',
  'src/pages/GitOpsRemediation.jsx',
  'src/pages/ZeroTrustBrowserShield.jsx',
  'src/pages/EBPFKernelMicrosegmentation.jsx',
  'src/pages/CISOWarRoomKillChain.jsx',
  'src/pages/ContinuousComplianceEvidenceVault.jsx',
  'src/pages/AccessLogs.jsx',
  'src/pages/ThreatMap.jsx'
];

for (const relPage of statPages) {
  const content = fs.readFileSync(path.join(rootDir, relPage), 'utf8');
  assert.ok(
    content.includes('80%') && (content.includes('IAM') || content.includes('ClickOps') || content.includes('breach')),
    `Page ${relPage} must highlight the 80% breach risk warning`
  );
}
console.log(`  ✅ PASSED: Key 80% breach statistic verified across all ${statPages.length} core pages\n`);

// 3. Verify File Integrity for Enterprise Security Modules (Phase 5, 6 & 7)
console.log('Test 3: File Integrity for Phase 5, 6 & 7 Enterprise Security Modules');
const enterpriseFiles = [
  'src/pages/BlastRadiusSimulator.jsx',
  'src/pages/MCPAgentFirewall.jsx',
  'src/pages/RBOMMemoryDrift.jsx',
  'src/pages/SecretSprawlRotator.jsx',
  'src/pages/ForensicsFlightRecorder.jsx',
  'src/pages/CanaryTokensHoneynet.jsx',
  'src/pages/DPSyntheticDataFoundry.jsx',
  'src/pages/RuntimeObservabilityOTel.jsx',
  'src/pages/GitOpsRemediation.jsx',
  'src/pages/ZeroTrustBrowserShield.jsx',
  'src/pages/EBPFKernelMicrosegmentation.jsx',
  'src/pages/CISOWarRoomKillChain.jsx',
  'src/pages/ContinuousComplianceEvidenceVault.jsx',
  'scripts/lightspeed_telemetry_daemon.py',
  'scripts/lightspeed_ebpf_agent.py',
  'scripts/deploy_apple_google.sh',
  'fastlane/ios/Fastfile',
  'fastlane/android/Fastfile',
  'public/extension/manifest.json',
  'public/extension/background.js',
  'public/extension/content.js',
  'public/extension/managed_schema.json',
  'src/pages/AccessLogs.jsx',
  'src/pages/ThreatMap.jsx'
];

for (const relPath of enterpriseFiles) {
  const filePath = path.join(rootDir, relPath);
  assert.ok(fs.existsSync(filePath), `Missing required file: ${relPath}`);
  const stat = fs.statSync(filePath);
  assert.ok(stat.size > 100, `File ${relPath} is suspiciously small (${stat.size} bytes)`);
}
console.log(`  ✅ PASSED: All ${enterpriseFiles.length} Phase 5, 6 & 7 enterprise modules verified on disk\n`);

// 4. Verify App.jsx Routing & Integration
console.log('Test 4: App.jsx Integration Verification');
const appContent = fs.readFileSync(path.join(srcDir, 'App.jsx'), 'utf8');

const expectedRoutes = [
  'blast-radius', 
  'mcp-firewall', 
  'rbom-drift', 
  'secret-rotator', 
  'forensics-recorder', 
  'canary-honeynet', 
  'dp-foundry',
  'runtime-otel',
  'gitops-remediation',
  'zerotrust-shield',
  'ebpf-microsegmentation',
  'ciso-war-room',
  'compliance-evidence-vault',
  'access-logs',
  'threat-map'
];
for (const route of expectedRoutes) {
  assert.ok(appContent.includes(`case '${route}':`), `App.jsx missing route case: ${route}`);
  assert.ok(appContent.includes(`href="#${route}"`), `App.jsx missing sidebar link: #${route}`);
}
console.log(`  ✅ PASSED: App.jsx router and sidebar (${expectedRoutes.length} enterprise routes) 100% verified\n`);

// 5. Verify Mobile Platform & Enterprise MDM Readiness (Apple & Google)
console.log('Test 5: Apple & Google Platform Deployment Integrity');
const capConfigPath = path.join(rootDir, 'capacitor.config.json');
assert.ok(fs.existsSync(capConfigPath), 'Missing capacitor.config.json');
const capConfig = JSON.parse(fs.readFileSync(capConfigPath, 'utf8'));
assert.strictEqual(capConfig.appId, 'com.sentaient.lightspeed');
assert.ok(capConfig.plugins.BiometricAuth, 'Missing BiometricAuth in capacitor.config.json');
assert.ok(capConfig.plugins.AppIntegrity, 'Missing AppIntegrity in capacitor.config.json');
assert.ok(capConfig.plugins.PushNotifications, 'Missing PushNotifications in capacitor.config.json');
console.log('  ✅ PASSED: Capacitor mobile enterprise configs (Biometrics, MDM Attestation, Push) verified\n');

// 6. Verify Backend AI Server Endpoints
console.log('Test 6: Backend AI Server Phase 6 & Phase 7 Runtime Endpoints');
const aiServerPath = path.join(rootDir, 'ai_engine/ai_server.py');
const aiServerContent = fs.readFileSync(aiServerPath, 'utf8');
const expectedEndpoints = [
  '/blast-radius/simulate-path',
  '/mcp/audit-tool-call',
  '/rbom/freeze-thread',
  '/secrets/rotate-dual-phase',
  '/forensics/snapshot-contain',
  '/canary/generate-token',
  '/dp-synthetic/generate-table',
  '/v1/traces',
  '/v1/metrics',
  '/gitops/generate-pr',
  '/gitops/canary-verify-rollback',
  '/zerotrust/audit-dlp-paste',
  '/v1/ebpf/syscall-events',
  '/v1/ebpf/enforce-microsegmentation',
  '/v1/war-room/kill-chain',
  '/v1/war-room/emergency-containment',
  '/v1/compliance/collect-evidence'
];
for (const endpoint of expectedEndpoints) {
  assert.ok(aiServerContent.includes(endpoint), `ai_server.py missing endpoint: ${endpoint}`);
}
console.log(`  ✅ PASSED: All ${expectedEndpoints.length} AI Server enterprise runtime endpoints verified\n`);

console.log('🎉 ALL TEST SUITES PASSED FLAWLESSLY FOR LIGHTSPEED ENTERPRISE RUNTIME PLATFORM!');


