#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
TMP_DIR="$(mktemp -d)"
PY_PORT="${PY_PORT:-18100}"
GO_PORT="${GO_PORT:-18180}"
PY_PID=""
GO_PID=""

cleanup() {
  if [ -n "$PY_PID" ]; then kill "$PY_PID" 2>/dev/null || true; fi
  if [ -n "$GO_PID" ]; then kill "$GO_PID" 2>/dev/null || true; fi
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

echo "1) Building Go binary..."
(cd "$ROOT_DIR/backend_go" && go build -o "$TMP_DIR/lim_engine" .)

echo "2) Starting Python FastAPI backend (:$PY_PORT)..."
(
  cd "$ROOT_DIR/backend_python"
  export CONTANGO_LIVE_FEEDS=false
  export PY_PORT="$PY_PORT"
  exec "$ROOT_DIR/backend_python/venv/bin/python" main.py > "$TMP_DIR/py.log" 2>&1
) &
PY_PID=$!

echo "3) Starting Go OMS engine (:$GO_PORT)..."
(
  cd "$ROOT_DIR/backend_go"
  export GO_PORT="$GO_PORT"
  export WORM_LEDGER_PATH="$TMP_DIR/worm.jsonl"
  export USERS_STORE_PATH="$TMP_DIR/users.json"
  export SNAPSHOT_STORE_PATH="$TMP_DIR/snapshots.json"
  export KYC_STORE_PATH="$TMP_DIR/kyc.json"
  exec "$TMP_DIR/lim_engine" > "$TMP_DIR/go.log" 2>&1
) &
GO_PID=$!

echo "4a) Waiting for Go (:$GO_PORT) health..."
for i in $(seq 1 20); do
  if curl -sf "http://127.0.0.1:${GO_PORT}/api/autonomous/status" >/dev/null; then
    echo "   Go OMS is UP after ${i}s!"
    break
  fi
  if grep -q "Starting MIM Analytics Engine" "$TMP_DIR/go.log" 2>/dev/null && [ "$i" -ge 3 ]; then
    echo "Loopback HTTP blocked in restricted environment; requires host socket access."
    exit 1
  fi
  sleep 1
done

echo "4b) Waiting for Python (:$PY_PORT) health..."
for i in $(seq 1 150); do
  if ! kill -0 "$PY_PID" 2>/dev/null; then
    echo "Python backend exited early:"
    cat "$TMP_DIR/py.log" 2>/dev/null || true
    exit 1
  fi
  if curl -sf "http://127.0.0.1:${PY_PORT}/api/analytics/qa-monitor" >/dev/null; then
    echo "   Python FastAPI is UP after ${i}s!"
    break
  fi
  sleep 1
  if [ "$i" -eq 150 ]; then
    echo "Timed out waiting for Python backend"
    cat "$TMP_DIR/py.log" || true
    exit 1
  fi
done

echo "5) Verifying live Python & Go HTTP round-trips..."
assert_contains() {
  local label="$1"
  local pattern="$2"
  local body="$3"
  if ! printf '%s' "$body" | grep -q "$pattern"; then
    echo "FAIL [$label]: expected '$pattern' in: $body"
    exit 1
  fi
  echo "   ✓ $label"
}

assert_contains "qa-monitor" "ALL_INVARIANTS_PASSED" "$(curl -sf "http://127.0.0.1:${PY_PORT}/api/analytics/qa-monitor")"
assert_contains "risk-aggregate-var-cov" "covariance_matrix" "$(curl -sf "http://127.0.0.1:${PY_PORT}/api/portfolio/risk-aggregate")"
assert_contains "transcript-tone" "divergence_delta" "$(curl -sf "http://127.0.0.1:${PY_PORT}/api/transcripts/analyze?symbol=NVDA")"
assert_contains "trigger-mesh" "triggered_count" "$(curl -sf "http://127.0.0.1:${PY_PORT}/api/triggers/rules")"
assert_contains "post-trade-tca" "avg_total_is_bps" "$(curl -sf "http://127.0.0.1:${PY_PORT}/api/tca/attribution?symbol=NVDA")"
assert_contains "contagion-graph" "portfolio_impact_pct" "$(curl -sf "http://127.0.0.1:${PY_PORT}/api/network/contagion?shock_node=US10Y&shock_pct=8")"
assert_contains "capital-flows" "liquidity_pulse_score" "$(curl -sf "http://127.0.0.1:${PY_PORT}/api/flows/institutional")"
assert_contains "alpha-ast-compiler" "strategy_ast" "$(curl -sf -X POST "http://127.0.0.1:${PY_PORT}/api/alpha/compile" -H 'Content-Type: application/json' -d '{"prompt":"Breakout NVDA when VPIN < 0.45 Half-Kelly"}')"
assert_contains "ai-router-guardrail" "local_webgpu_fallback" "$(curl -sf -X POST "http://127.0.0.1:${PY_PORT}/api/ai/route" -H 'Content-Type: application/json' -d '{"prompt":"Check NVDA VPIN","ai_consent_granted":false}')"
assert_contains "autonomous-status" "is_autonomous_active" "$(curl -sf "http://127.0.0.1:${GO_PORT}/api/autonomous/status")"
assert_contains "autonomous-arm" "AUTONOMOUS_DESK_ARMED" "$(curl -sf -X POST "http://127.0.0.1:${GO_PORT}/api/autonomous/arm" -H 'X-User-Role: TRADER')"
assert_contains "trade-ticket" "ORDER_ROUTED_WITH_WORM_PROOF" "$(curl -sf -X POST "http://127.0.0.1:${GO_PORT}/api/trade/ticket" -H 'Content-Type: application/json' -H 'X-User-Role: TRADER' -d '{"symbol":"NVDA","side":"BUY","order_type":"LIMIT","quantity":25,"limit_price":141.0,"source_engine":"SMOKE_TEST","venue":"ALPACA"}')"
assert_contains "worm-logs" "SEC_RULE_611_MIFID_II_COMPLIANT" "$(curl -sf "http://127.0.0.1:${GO_PORT}/api/audit/worm-logs")"
assert_contains "copy-trading-leaders" "worm_proof_hash" "$(curl -sf "http://127.0.0.1:${GO_PORT}/api/copy-trading/verified-leaders")"
assert_contains "research-snapshots" "snapshots" "$(curl -sf "http://127.0.0.1:${GO_PORT}/api/research/snapshots")"
assert_contains "gdpr-export" "exported_at" "$(curl -sf "http://127.0.0.1:${GO_PORT}/api/auth/export?username=admin")"
assert_contains "billing-webhook" "SUBSCRIPTION_UPDATED" "$(curl -sf -X POST "http://127.0.0.1:${GO_PORT}/api/billing/webhook" -H 'Content-Type: application/json' -d '{"provider":"STRIPE","username":"admin","subscription_plan":"ENTERPRISE","tenant_tier":"INSTITUTIONAL"}')"

echo "6) Running Playwright E2E against live Python + Go + Frontend..."
(
  cd "$ROOT_DIR/frontend"
  PLAYWRIGHT_PORT="13050" \
  VITE_PY_API_URL="http://127.0.0.1:${PY_PORT}" \
  VITE_GO_API_URL="http://127.0.0.1:${GO_PORT}" \
  VITE_GO_WS_URL="ws://127.0.0.1:${GO_PORT}" \
  npx playwright test --reporter=list
)

echo "FULL-STACK LIVE INTEGRATION SMOKE TEST PASSED!"
