package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
)

func TestAutonomousExecutionLifecycle(t *testing.T) {
	InitAutonomousEngine()

	// 1. Verify initial status is active
	req := httptest.NewRequest(http.MethodGet, "/api/autonomous/status", nil)
	rr := httptest.NewRecorder()
	handleAutonomousStatus(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rr.Code)
	}

	var statusResp map[string]interface{}
	if err := json.NewDecoder(rr.Body).Decode(&statusResp); err != nil {
		t.Fatalf("decode failed: %v", err)
	}
	if statusResp["is_autonomous_active"] != true {
		t.Errorf("expected is_autonomous_active=true, got %v", statusResp["is_autonomous_active"])
	}

	// 2. Heartbeat acknowledgement
	hbReq := httptest.NewRequest(http.MethodPost, "/api/autonomous/heartbeat", nil)
	hbRR := httptest.NewRecorder()
	handleAutonomousHeartbeat(hbRR, hbReq)
	if hbRR.Code != http.StatusOK {
		t.Fatalf("heartbeat failed with %d", hbRR.Code)
	}

	// 3. Toggle dead-man switch off and back on
	dmReq := httptest.NewRequest(http.MethodPost, "/api/autonomous/toggle-deadman", nil)
	dmRR := httptest.NewRecorder()
	handleToggleDeadMan(dmRR, dmReq)
	var dmResp map[string]bool
	json.NewDecoder(dmRR.Body).Decode(&dmResp)
	if dmResp["dead_man_switch_enabled"] != false {
		t.Errorf("expected dead_man_switch_enabled=false after toggle")
	}

	// 4. Trigger Emergency Kill-Switch and verify WORM Audit Trail
	killReq := httptest.NewRequest(http.MethodPost, "/api/autonomous/kill-switch", nil)
	killRR := httptest.NewRecorder()
	handleAutonomousKillSwitch(killRR, killReq)
	if killRR.Code != http.StatusOK {
		t.Fatalf("kill switch failed with %d", killRR.Code)
	}

	GlobalAutonomousEngine.mu.RLock()
	activeAfterKill := GlobalAutonomousEngine.IsAutonomousActive
	latestAudit := GlobalAutonomousEngine.AuditLog[0]
	GlobalAutonomousEngine.mu.RUnlock()

	if activeAfterKill {
		t.Errorf("expected IsAutonomousActive=false after kill switch")
	}
	if latestAudit.Side != "EMERGENCY_CANCEL_ALL" {
		t.Errorf("expected latest WORM audit event Side=EMERGENCY_CANCEL_ALL, got %s", latestAudit.Side)
	}

	// 5. Verify WORM logs endpoint
	wormReq := httptest.NewRequest(http.MethodGet, "/api/audit/worm-logs", nil)
	wormRR := httptest.NewRecorder()
	handleGetWORMAuditLogs(wormRR, wormReq)
	if wormRR.Code != http.StatusOK {
		t.Fatalf("worm logs endpoint failed with %d", wormRR.Code)
	}
}

func TestBasisCarryAndMicrostructureOMS(t *testing.T) {
	// Basis Carry Deploy
	carryBody, _ := json.Marshal(BasisCarryDeployRequest{
		Pair:       "BTC/USDT",
		CapitalUSD: 100000,
		NetAPY:     28.4,
	})
	req := httptest.NewRequest(http.MethodPost, "/api/basis-carry/deploy", bytes.NewBuffer(carryBody))
	rr := httptest.NewRecorder()
	handleBasisCarryDeploy(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("basis carry deploy failed: %d", rr.Code)
	}
	var carryReceipt BasisCarryReceipt
	if err := json.NewDecoder(rr.Body).Decode(&carryReceipt); err != nil {
		t.Fatalf("decode carry receipt failed: %v", err)
	}
	if carryReceipt.LongSpotValue != 50000 || carryReceipt.ShortPerpValue != 50000 {
		t.Errorf("expected 50/50 delta-neutral split, got long=%v short=%v", carryReceipt.LongSpotValue, carryReceipt.ShortPerpValue)
	}

	// Defensive Quote Widen
	defBody, _ := json.Marshal(DefensiveQuoteRequest{
		Ticker:      "SPY",
		WidenBps:    6.5,
		Reason:      "VPIN Spike",
		CancelAggro: true,
	})
	defReq := httptest.NewRequest(http.MethodPost, "/api/microstructure/defensive-quote", bytes.NewBuffer(defBody))
	defRR := httptest.NewRecorder()
	handleDefensiveQuoteWiden(defRR, defReq)
	if defRR.Code != http.StatusOK {
		t.Fatalf("defensive quote failed: %d", defRR.Code)
	}

	// Squeeze Sweep Deploy
	sweepBody, _ := json.Marshal(SqueezeSweepRequest{
		Symbol:       "BTC",
		TriggerPrice: 95000,
		SweepSide:    "BUY_BREAKOUT",
		AllocatedUSD: 25000,
	})
	sweepReq := httptest.NewRequest(http.MethodPost, "/api/liquidations/sweep-order", bytes.NewBuffer(sweepBody))
	sweepRR := httptest.NewRecorder()
	handleSqueezeSweepDeploy(sweepRR, sweepReq)
	if sweepRR.Code != http.StatusOK {
		t.Fatalf("squeeze sweep failed: %d", sweepRR.Code)
	}
}

func TestAutonomousConcurrencyRaceSafety(t *testing.T) {
	InitAutonomousEngine()
	var wg sync.WaitGroup
	for i := 0; i < 20; i++ {
		wg.Add(3)
		go func() {
			defer wg.Done()
			req := httptest.NewRequest(http.MethodPost, "/api/autonomous/heartbeat", nil)
			handleAutonomousHeartbeat(httptest.NewRecorder(), req)
		}()
		go func() {
			defer wg.Done()
			req := httptest.NewRequest(http.MethodGet, "/api/autonomous/status", nil)
			handleAutonomousStatus(httptest.NewRecorder(), req)
		}()
		go func() {
			defer wg.Done()
			req := httptest.NewRequest(http.MethodGet, "/api/audit/worm-logs", nil)
			handleGetWORMAuditLogs(httptest.NewRecorder(), req)
		}()
	}
	wg.Wait()
}

func TestUnifiedTradeTicketRBACAndWORMPersistence(t *testing.T) {
	wormFile := filepath.Join(t.TempDir(), "worm_test.jsonl")
	t.Setenv("WORM_LEDGER_PATH", wormFile)
	InitAutonomousEngine()

	// 1. ANALYST role must be rejected with 403 Forbidden
	body, _ := json.Marshal(UnifiedTradeTicketRequest{
		Symbol:       "NVDA",
		Side:         "BUY",
		OrderType:    "LIMIT",
		Quantity:     100,
		LimitPrice:   140.5,
		SourceEngine: "NEWS_CATALYST",
		Venue:        "ALPACA",
	})
	reqDenied := httptest.NewRequest(http.MethodPost, "/api/trade/ticket", bytes.NewBuffer(body))
	reqDenied.Header.Set("X-User-Role", "ANALYST")
	rrDenied := httptest.NewRecorder()
	handleUnifiedTradeTicket(rrDenied, reqDenied)
	if rrDenied.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden for ANALYST, got %d", rrDenied.Code)
	}

	// 2. TRADER role routes successfully and persists WORM JSONL record
	reqOK := httptest.NewRequest(http.MethodPost, "/api/trade/ticket", bytes.NewBuffer(body))
	reqOK.Header.Set("X-User-Role", "TRADER")
	rrOK := httptest.NewRecorder()
	handleUnifiedTradeTicket(rrOK, reqOK)
	if rrOK.Code != http.StatusOK {
		t.Fatalf("expected 200 OK for TRADER, got %d", rrOK.Code)
	}

	data, err := os.ReadFile(wormFile)
	if err != nil {
		t.Fatalf("expected WORM ledger file to be written: %v", err)
	}
	if !strings.Contains(string(data), "NVDA") || !strings.Contains(string(data), "SEC_RULE_611_MIFID_II_COMPLIANT") {
		t.Errorf("WORM ledger missing expected trade record: %s", string(data))
	}

	// 3. Trigger kill-switch and verify subsequent trade ticket is blocked (409 Conflict)
	handleAutonomousKillSwitch(httptest.NewRecorder(), httptest.NewRequest(http.MethodPost, "/api/autonomous/kill-switch", nil))
	reqBlocked := httptest.NewRequest(http.MethodPost, "/api/trade/ticket", bytes.NewBuffer(body))
	reqBlocked.Header.Set("X-User-Role", "TRADER")
	rrBlocked := httptest.NewRecorder()
	handleUnifiedTradeTicket(rrBlocked, reqBlocked)
	if rrBlocked.Code != http.StatusConflict {
		t.Fatalf("expected 409 Conflict when desk is halted, got %d", rrBlocked.Code)
	}

	// 4. Manual reconciliation check
	recRR := httptest.NewRecorder()
	handleReconcileNow(recRR, httptest.NewRequest(http.MethodPost, "/api/autonomous/reconcile-now", nil))
	if recRR.Code != http.StatusOK {
		t.Fatalf("reconcile-now failed with %d", recRR.Code)
	}

	// 5. Verified WORM Copy-Trading endpoints
	leadersRR := httptest.NewRecorder()
	handleGetVerifiedLeaders(leadersRR, httptest.NewRequest(http.MethodGet, "/api/copy-trading/verified-leaders", nil))
	if leadersRR.Code != http.StatusOK {
		t.Fatalf("verified-leaders failed with %d", leadersRR.Code)
	}
	mirrorBody, _ := json.Marshal(MirrorLeaderRequest{
		LeaderID:           "pod-carry-alpha",
		FollowerCapitalUSD: 50000,
		RiskMultiplier:     0.5,
	})
	mirrorReq := httptest.NewRequest(http.MethodPost, "/api/copy-trading/mirror", bytes.NewBuffer(mirrorBody))
	mirrorReq.Header.Set("X-User-Role", "TRADER")
	mirrorRR := httptest.NewRecorder()
	handleMirrorLeader(mirrorRR, mirrorReq)
	if mirrorRR.Code != http.StatusOK {
		t.Fatalf("copy-trading mirror failed with %d", mirrorRR.Code)
	}

	// 6. Research Snapshots SHA-256 Notebook Vault
	t.Setenv("SNAPSHOT_STORE_PATH", t.TempDir()+"/snapshots.json")
	snapPostBody := []byte(`{"title":"FOMC Tone Shift","author":"PM","symbol":"TLT","engine_id":"transcript_tone","parameters":{"hawk_score":42.0},"notes_markdown":"Hedge duration."}`)
	snapPostRR := httptest.NewRecorder()
	handleResearchSnapshots(snapPostRR, httptest.NewRequest(http.MethodPost, "/api/research/snapshots", bytes.NewBuffer(snapPostBody)))
	if snapPostRR.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created for snapshot, got %d", snapPostRR.Code)
	}
	snapGetRR := httptest.NewRecorder()
	handleResearchSnapshots(snapGetRR, httptest.NewRequest(http.MethodGet, "/api/research/snapshots", nil))
	if snapGetRR.Code != http.StatusOK {
		t.Fatalf("expected 200 OK for snapshot list, got %d", snapGetRR.Code)
	}

	// 7. GDPR Export, Sign in with Apple Parity, and In-App Account Deletion
	expRR := httptest.NewRecorder()
	handleExportUserData(expRR, httptest.NewRequest(http.MethodGet, "/api/auth/export?username=admin", nil))
	if expRR.Code != http.StatusOK {
		t.Fatalf("expected 200 OK for GDPR export, got %d", expRR.Code)
	}

	appleRR := httptest.NewRecorder()
	handleAppleSignIn(appleRR, httptest.NewRequest(http.MethodPost, "/api/auth/apple", bytes.NewBufferString(`{"identity_token":"apple_tok_123456","email":"trader@icloud.com"}`)))
	if appleRR.Code != http.StatusOK {
		t.Fatalf("expected 200 OK for Apple Sign In, got %d", appleRR.Code)
	}

	delRR := httptest.NewRecorder()
	handleDeleteAccount(delRR, httptest.NewRequest(http.MethodDelete, "/api/auth/account?username=temp_delete_user", nil))
	if delRR.Code != http.StatusOK {
		t.Fatalf("expected 200 OK for account deletion, got %d", delRR.Code)
	}
}
