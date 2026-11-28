#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
TMP_DIR="$(mktemp -d)"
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

echo "2) Starting Python FastAPI backend (:8000)..."
(
  cd "$ROOT_DIR/backend_python"
  export CONTANGO_LIVE_FEEDS=false
  exec "$ROOT_DIR/backend_python/venv/bin/python" main.py > "$TMP_DIR/py.log" 2>&1
) &
PY_PID=$!

echo "3) Starting Go OMS engine (:8080)..."
(
  cd "$ROOT_DIR/backend_go"
  export WORM_LEDGER_PATH="$TMP_DIR/worm.jsonl"
  export USERS_STORE_PATH="$TMP_DIR/users.json"
  exec "$TMP_DIR/lim_engine" > "$TMP_DIR/go.log" 2>&1
) &
GO_PID=$!

echo "4) Waiting for Python (:8000) & Go (:8080) health..."
for i in $(seq 1 90); do
  if curl -sf "http://127.0.0.1:8000/api/analytics/qa-monitor" >/dev/null && \
     curl -sf "http://127.0.0.1:8080/api/autonomous/status" >/dev/null; then
    echo "   Services are UP after ${i}s!"
    break
  fi
  sleep 1
  if [ "$i" -eq 90 ]; then
    echo "Timed out waiting for backends"
    cat "$TMP_DIR/py.log" || true
    cat "$TMP_DIR/go.log" || true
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

assert_contains "qa-monitor" "ALL_INVARIANTS_PASSED" "$(curl -sf 'http://127.0.0.1:8000/api/analytics/qa-monitor')"
assert_contains "risk-aggregate" "nav_usd" "$(curl -sf 'http://127.0.0.1:8000/api/portfolio/risk-aggregate')"
assert_contains "fundamental-health" "altman_z_score" "$(curl -sf 'http://127.0.0.1:8000/api/fundamental/health?symbol=NVDA')"
assert_contains "macro-calendar" "fomc_rate_probability_curves" "$(curl -sf 'http://127.0.0.1:8000/api/macro/calendar')"
assert_contains "autonomous-status" "is_autonomous_active" "$(curl -sf 'http://127.0.0.1:8080/api/autonomous/status')"
assert_contains "autonomous-arm" "AUTONOMOUS_DESK_ARMED" "$(curl -sf -X POST 'http://127.0.0.1:8080/api/autonomous/arm' -H 'X-User-Role: TRADER')"
assert_contains "trade-ticket" "ORDER_ROUTED_WITH_WORM_PROOF" "$(curl -sf -X POST 'http://127.0.0.1:8080/api/trade/ticket' -H 'Content-Type: application/json' -H 'X-User-Role: TRADER' -d '{"symbol":"NVDA","side":"BUY","order_type":"LIMIT","quantity":25,"limit_price":141.0,"source_engine":"SMOKE_TEST","venue":"ALPACA"}')"
assert_contains "worm-logs" "SEC_RULE_611_MIFID_II_COMPLIANT" "$(curl -sf 'http://127.0.0.1:8080/api/audit/worm-logs')"
assert_contains "billing-webhook" "SUBSCRIPTION_UPDATED" "$(curl -sf -X POST 'http://127.0.0.1:8080/api/billing/webhook' -H 'Content-Type: application/json' -d '{"provider":"STRIPE","username":"admin","subscription_plan":"ENTERPRISE","tenant_tier":"INSTITUTIONAL"}')"

echo "6) Running Playwright E2E against live Python + Go + Frontend..."
(cd "$ROOT_DIR/frontend" && npx playwright test --reporter=list)

echo "✅ FULL-STACK LIVE INTEGRATION SMOKE TEST PASSED!"
