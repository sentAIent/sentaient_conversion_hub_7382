package main

import (
	"bytes"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"
)

func TestPersistentAuthRBACAndJWT(t *testing.T) {
	storePath := filepath.Join(t.TempDir(), "users_test.json")
	t.Setenv("USERS_STORE_PATH", storePath)
	t.Setenv("JWT_SECRET", "test_jwt_secret_2026")
	InitAuthStore()

	// 1. Register a new PROP_FIRM RISK_OFFICER user
	regBody, _ := json.Marshal(Credentials{
		Username:         "desk_risk_lead",
		Password:         "strong_pass_99",
		Role:             "RISK_OFFICER",
		TenantTier:       "PROP_FIRM",
		SubscriptionPlan: "ENTERPRISE",
	})
	regReq := httptest.NewRequest(http.MethodPost, "/api/register", bytes.NewBuffer(regBody))
	regRR := httptest.NewRecorder()
	handleRegister(regRR, regReq)
	if regRR.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created, got %d", regRR.Code)
	}

	// 2. Re-initialize store from disk to prove persistence
	InitAuthStore()

	// 3. Login and verify JWT + claims
	loginBody, _ := json.Marshal(Credentials{
		Username: "desk_risk_lead",
		Password: "strong_pass_99",
	})
	loginReq := httptest.NewRequest(http.MethodPost, "/api/login", bytes.NewBuffer(loginBody))
	loginRR := httptest.NewRecorder()
	handleLogin(loginRR, loginReq)
	if loginRR.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on login, got %d", loginRR.Code)
	}

	var loginResp map[string]interface{}
	if err := json.NewDecoder(loginRR.Body).Decode(&loginResp); err != nil {
		t.Fatalf("decode login response failed: %v", err)
	}
	token, _ := loginResp["token"].(string)
	if token == "" {
		t.Fatalf("expected non-empty JWT token")
	}
	if loginResp["role"] != "RISK_OFFICER" || loginResp["tenant_tier"] != "PROP_FIRM" {
		t.Errorf("unexpected role/tier in login response: %v", loginResp)
	}

	// 4. Verify /api/auth/me with Bearer token
	meReq := httptest.NewRequest(http.MethodGet, "/api/auth/me", nil)
	meReq.Header.Set("Authorization", "Bearer "+token)
	meRR := httptest.NewRecorder()
	handleAuthMe(meRR, meReq)
	if meRR.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on /api/auth/me, got %d", meRR.Code)
	}

	// 5. Verify billing webhook updates SubscriptionPlan and persists
	t.Setenv("BILLING_WEBHOOK_SECRET", "whsec_test_2026")
	whBody, _ := json.Marshal(BillingWebhookRequest{
		Provider:         "STRIPE",
		Username:         "desk_risk_lead",
		SubscriptionPlan: "PRO",
		TenantTier:       "INSTITUTIONAL",
	})
	whReq := httptest.NewRequest(http.MethodPost, "/api/billing/webhook", bytes.NewBuffer(whBody))
	whReq.Header.Set("X-Webhook-Secret", "whsec_test_2026")
	whRR := httptest.NewRecorder()
	handleBillingWebhook(whRR, whReq)
	if whRR.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on billing webhook, got %d", whRR.Code)
	}

	InitAuthStore()
	userMu.Lock()
	updated := users["desk_risk_lead"]
	userMu.Unlock()
	if updated.SubscriptionPlan != "PRO" || updated.TenantTier != "INSTITUTIONAL" {
		t.Errorf("expected persisted plan=PRO tier=INSTITUTIONAL, got %+v", updated)
	}

	// 6. Verify Stripe-Signature HMAC verification & KYC persistence
	stripeSecret := "whsec_stripe_hmac_secret_2026"
	t.Setenv("STRIPE_WEBHOOK_SECRET", stripeSecret)
	stripePayload, _ := json.Marshal(BillingWebhookRequest{
		Provider:         "STRIPE",
		Username:         "desk_risk_lead",
		SubscriptionPlan: "ENTERPRISE",
		TenantTier:       "INSTITUTIONAL",
	})
	mac := hmac.New(sha256.New, []byte(stripeSecret))
	mac.Write([]byte("1732400000."))
	mac.Write(stripePayload)
	sigHeader := "t=1732400000,v1=" + hex.EncodeToString(mac.Sum(nil))

	hmacReq := httptest.NewRequest(http.MethodPost, "/api/billing/webhook", bytes.NewBuffer(stripePayload))
	hmacReq.Header.Set("Stripe-Signature", sigHeader)
	hmacRR := httptest.NewRecorder()
	handleBillingWebhook(hmacRR, hmacReq)
	if hmacRR.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on valid Stripe-Signature HMAC, got %d", hmacRR.Code)
	}

	// Invalid signature must return 401
	badReq := httptest.NewRequest(http.MethodPost, "/api/billing/webhook", bytes.NewBuffer(stripePayload))
	badReq.Header.Set("Stripe-Signature", "t=1732400000,v1=deadbeef")
	badRR := httptest.NewRecorder()
	handleBillingWebhook(badRR, badReq)
	if badRR.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 Unauthorized on invalid Stripe-Signature, got %d", badRR.Code)
	}

	// 7. KYC Save & Retrieve
	t.Setenv("KYC_STORE_PATH", filepath.Join(t.TempDir(), "kyc_test.json"))
	kycBody, _ := json.Marshal(KYCProfile{
		Username:          "desk_risk_lead",
		RiskTolerance:     "AGGRESSIVE",
		InvestmentHorizon: "5-10Y",
		PrimaryObjective:  "ALPHA_GROWTH",
		TargetAllocation:  map[string]interface{}{"Equities": 60, "Options": 40},
	})
	kycSaveRR := httptest.NewRecorder()
	handleSaveKYC(kycSaveRR, httptest.NewRequest(http.MethodPost, "/api/kyc/save", bytes.NewBuffer(kycBody)))
	if kycSaveRR.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on KYC save, got %d", kycSaveRR.Code)
	}
	kycGetRR := httptest.NewRecorder()
	handleGetKYC(kycGetRR, httptest.NewRequest(http.MethodGet, "/api/kyc/profile?username=desk_risk_lead", nil))
	if kycGetRR.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on KYC get, got %d", kycGetRR.Code)
	}
}
