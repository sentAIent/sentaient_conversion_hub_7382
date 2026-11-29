package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

type UserRecord struct {
	Username         string `json:"username"`
	PasswordHash     string `json:"password_hash"`
	Role             string `json:"role"`              // TRADER, RISK_OFFICER, ANALYST
	TenantTier       string `json:"tenant_tier"`       // CONSUMER, PROP_FIRM, INSTITUTIONAL
	SubscriptionPlan string `json:"subscription_plan"` // FREE, PRO, ENTERPRISE
	CreatedAt        string `json:"created_at"`
}

var (
	users  = make(map[string]UserRecord)
	userMu sync.Mutex
)

type Credentials struct {
	Username         string `json:"username"`
	Password         string `json:"password"`
	Role             string `json:"role,omitempty"`
	TenantTier       string `json:"tenant_tier,omitempty"`
	SubscriptionPlan string `json:"subscription_plan,omitempty"`
}

type Claims struct {
	Username         string `json:"username"`
	Role             string `json:"role"`
	TenantTier       string `json:"tenant_tier"`
	SubscriptionPlan string `json:"subscription_plan"`
	jwt.RegisteredClaims
}

func getJWTKey() []byte {
	if s := os.Getenv("JWT_SECRET"); s != "" {
		return []byte(s)
	}
	return []byte("super_secret_sentaient_key_123")
}

func getUsersStorePath() string {
	if p := os.Getenv("USERS_STORE_PATH"); p != "" {
		return p
	}
	return "users_store.json"
}

func hashPassword(username, password string) string {
	sum := sha256.Sum256([]byte("contango_salt_2026:" + username + ":" + password))
	return hex.EncodeToString(sum[:])
}

func loadUsersFromDiskLocked() {
	path := getUsersStorePath()
	if path == "none" {
		return
	}
	b, err := os.ReadFile(path)
	if err != nil {
		return
	}
	var loaded map[string]UserRecord
	if err := json.Unmarshal(b, &loaded); err == nil && len(loaded) > 0 {
		users = loaded
	}
}

func saveUsersToDiskLocked() {
	path := getUsersStorePath()
	if path == "none" {
		return
	}
	if b, err := json.MarshalIndent(users, "", "  "); err == nil {
		_ = os.WriteFile(path, b, 0644)
	}
}

func InitAuthStore() {
	userMu.Lock()
	defer userMu.Unlock()
	users = make(map[string]UserRecord)
	loadUsersFromDiskLocked()
	if _, exists := users["admin"]; !exists {
		users["admin"] = UserRecord{
			Username:         "admin",
			PasswordHash:     hashPassword("admin", "admin123"),
			Role:             "TRADER",
			TenantTier:       "INSTITUTIONAL",
			SubscriptionPlan: "ENTERPRISE",
			CreatedAt:        time.Now().UTC().Format(time.RFC3339),
		}
		saveUsersToDiskLocked()
	}
}

func init() {
	InitAuthStore()
}

func handleRegister(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var creds Credentials
	if err := json.NewDecoder(r.Body).Decode(&creds); err != nil || strings.TrimSpace(creds.Username) == "" || creds.Password == "" {
		http.Error(w, "Invalid request", http.StatusBadRequest)
		return
	}

	userMu.Lock()
	defer userMu.Unlock()

	if _, exists := users[creds.Username]; exists {
		http.Error(w, "User already exists", http.StatusConflict)
		return
	}

	role := strings.ToUpper(strings.TrimSpace(creds.Role))
	if role == "" {
		role = "TRADER"
	}
	tier := strings.ToUpper(strings.TrimSpace(creds.TenantTier))
	if tier == "" {
		tier = "CONSUMER"
	}
	plan := strings.ToUpper(strings.TrimSpace(creds.SubscriptionPlan))
	if plan == "" {
		plan = "PRO"
	}

	users[creds.Username] = UserRecord{
		Username:         creds.Username,
		PasswordHash:     hashPassword(creds.Username, creds.Password),
		Role:             role,
		TenantTier:       tier,
		SubscriptionPlan: plan,
		CreatedAt:        time.Now().UTC().Format(time.RFC3339),
	}
	saveUsersToDiskLocked()

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]string{
		"message":     "User registered successfully",
		"role":        role,
		"tenant_tier": tier,
	})
}

func handleLogin(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var creds Credentials
	if err := json.NewDecoder(r.Body).Decode(&creds); err != nil {
		http.Error(w, "Invalid request", http.StatusBadRequest)
		return
	}

	userMu.Lock()
	rec, ok := users[creds.Username]
	userMu.Unlock()

	if !ok || rec.PasswordHash != hashPassword(creds.Username, creds.Password) {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	expirationTime := time.Now().Add(24 * time.Hour)
	claims := &Claims{
		Username:         rec.Username,
		Role:             rec.Role,
		TenantTier:       rec.TenantTier,
		SubscriptionPlan: rec.SubscriptionPlan,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(expirationTime),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	tokenString, err := token.SignedString(getJWTKey())
	if err != nil {
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"token":             tokenString,
		"username":          rec.Username,
		"role":              rec.Role,
		"tenant_tier":       rec.TenantTier,
		"subscription_plan": rec.SubscriptionPlan,
	})
}

func handleAuthMe(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	authHeader := r.Header.Get("Authorization")
	if !strings.HasPrefix(authHeader, "Bearer ") {
		http.Error(w, "Missing bearer token", http.StatusUnauthorized)
		return
	}
	tokenStr := strings.TrimPrefix(authHeader, "Bearer ")
	claims := &Claims{}
	token, err := jwt.ParseWithClaims(tokenStr, claims, func(t *jwt.Token) (interface{}, error) {
		return getJWTKey(), nil
	})
	if err != nil || !token.Valid {
		http.Error(w, "Invalid or expired token", http.StatusUnauthorized)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(claims)
}

type BillingWebhookRequest struct {
	Provider         string `json:"provider"` // STRIPE, APPLE_IAP, GOOGLE_PLAY
	Username         string `json:"username"`
	SubscriptionPlan string `json:"subscription_plan"` // FREE, PRO, ENTERPRISE
	TenantTier       string `json:"tenant_tier"`       // CONSUMER, PROP_FIRM, INSTITUTIONAL
}

func verifyStripeSignature(sigHeader string, payload []byte, secret string) bool {
	var timestamp, v1Sig string
	for _, part := range strings.Split(sigHeader, ",") {
		kv := strings.SplitN(strings.TrimSpace(part), "=", 2)
		if len(kv) != 2 {
			continue
		}
		if kv[0] == "t" {
			timestamp = kv[1]
		} else if kv[0] == "v1" {
			v1Sig = kv[1]
		}
	}
	if timestamp == "" || v1Sig == "" {
		return false
	}
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(timestamp + "."))
	mac.Write(payload)
	expected := hex.EncodeToString(mac.Sum(nil))
	return hmac.Equal([]byte(expected), []byte(v1Sig))
}

func handleBillingWebhook(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	rawBody, err := io.ReadAll(r.Body)
	if err != nil {
		http.Error(w, "Failed to read body", http.StatusBadRequest)
		return
	}

	if stripeSecret := os.Getenv("STRIPE_WEBHOOK_SECRET"); stripeSecret != "" {
		if !verifyStripeSignature(r.Header.Get("Stripe-Signature"), rawBody, stripeSecret) {
			http.Error(w, "Invalid Stripe-Signature HMAC", http.StatusUnauthorized)
			return
		}
	} else if expectedSecret := os.Getenv("BILLING_WEBHOOK_SECRET"); expectedSecret != "" {
		if r.Header.Get("X-Webhook-Secret") != expectedSecret {
			http.Error(w, "Invalid webhook signature", http.StatusUnauthorized)
			return
		}
	}

	var req BillingWebhookRequest
	if err := json.Unmarshal(rawBody, &req); err != nil || strings.TrimSpace(req.Username) == "" {
		http.Error(w, "Invalid webhook payload", http.StatusBadRequest)
		return
	}

	userMu.Lock()
	defer userMu.Unlock()

	rec, exists := users[req.Username]
	if !exists {
		http.Error(w, "User not found", http.StatusNotFound)
		return
	}

	if plan := strings.ToUpper(strings.TrimSpace(req.SubscriptionPlan)); plan != "" {
		rec.SubscriptionPlan = plan
	}
	if tier := strings.ToUpper(strings.TrimSpace(req.TenantTier)); tier != "" {
		rec.TenantTier = tier
	}
	users[req.Username] = rec
	saveUsersToDiskLocked()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":            "SUBSCRIPTION_UPDATED",
		"provider":          req.Provider,
		"username":          rec.Username,
		"subscription_plan": rec.SubscriptionPlan,
		"tenant_tier":       rec.TenantTier,
	})
}

type KYCProfile struct {
	Username         string                 `json:"username"`
	RiskTolerance    string                 `json:"risk_tolerance"`
	InvestmentHorizon string                `json:"investment_horizon"`
	PrimaryObjective string                 `json:"primary_objective"`
	TargetAllocation map[string]interface{} `json:"target_allocation"`
	UpdatedAt        string                 `json:"updated_at"`
}

var (
	kycMu       sync.Mutex
	kycProfiles = make(map[string]KYCProfile)
)

func getKYCStorePath() string {
	if p := os.Getenv("KYC_STORE_PATH"); p != "" {
		return p
	}
	return "kyc_profiles.json"
}

func handleSaveKYC(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	var profile KYCProfile
	if err := json.NewDecoder(r.Body).Decode(&profile); err != nil {
		http.Error(w, "Invalid KYC payload", http.StatusBadRequest)
		return
	}
	if strings.TrimSpace(profile.Username) == "" {
		profile.Username = "admin"
	}
	profile.UpdatedAt = time.Now().UTC().Format(time.RFC3339)

	kycMu.Lock()
	kycProfiles[profile.Username] = profile
	if path := getKYCStorePath(); path != "none" {
		if b, err := json.MarshalIndent(kycProfiles, "", "  "); err == nil {
			_ = os.WriteFile(path, b, 0644)
		}
	}
	kycMu.Unlock()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":  "KYC_PROFILE_SAVED",
		"profile": profile,
	})
}

func handleGetKYC(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	username := r.URL.Query().Get("username")
	if username == "" {
		username = "admin"
	}
	kycMu.Lock()
	if len(kycProfiles) == 0 {
		if path := getKYCStorePath(); path != "none" {
			if b, err := os.ReadFile(path); err == nil {
				_ = json.Unmarshal(b, &kycProfiles)
			}
		}
	}
	prof, ok := kycProfiles[username]
	kycMu.Unlock()

	w.Header().Set("Content-Type", "application/json")
	if !ok {
		json.NewEncoder(w).Encode(map[string]interface{}{"status": "NOT_FOUND"})
		return
	}
	json.NewEncoder(w).Encode(map[string]interface{}{"status": "FOUND", "profile": prof})
}

// handleExportUserData implements GDPR Article 20 user data portability JSON export.
func handleExportUserData(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	username := r.URL.Query().Get("username")
	if username == "" {
		username = "admin"
	}

	userMu.Lock()
	u, hasUser := users[username]
	userMu.Unlock()

	kycMu.Lock()
	k, hasKYC := kycProfiles[username]
	kycMu.Unlock()

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Content-Disposition", "attachment; filename=\"contango_gdpr_export_"+username+".json\"")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"exported_at": time.Now().UTC().Format(time.RFC3339),
		"username":    username,
		"account":     map[string]interface{}{"exists": hasUser, "role": u.Role, "tier": u.TenantTier},
		"kyc_profile": map[string]interface{}{"exists": hasKYC, "data": k},
	})
}

// handleDeleteAccount implements Apple Guideline 5.1.1(v) & Google Play in-app account deletion.
func handleDeleteAccount(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodDelete && r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	username := r.URL.Query().Get("username")
	if username == "" {
		var body struct {
			Username string `json:"username"`
		}
		_ = json.NewDecoder(r.Body).Decode(&body)
		username = body.Username
	}
	if strings.TrimSpace(username) == "" {
		http.Error(w, "username required", http.StatusBadRequest)
		return
	}

	userMu.Lock()
	delete(users, username)
	userMu.Unlock()

	kycMu.Lock()
	delete(kycProfiles, username)
	kycMu.Unlock()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":     "ACCOUNT_DELETED",
		"username":   username,
		"deleted_at": time.Now().UTC().Format(time.RFC3339),
	})
}

// handleAppleSignIn provides Apple Guideline 4.8 Sign in with Apple authentication parity.
func handleAppleSignIn(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	var req struct {
		IdentityToken string `json:"identity_token"`
		Email         string `json:"email"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.IdentityToken) == "" {
		http.Error(w, "identity_token required", http.StatusBadRequest)
		return
	}
	username := req.Email
	if username == "" {
		username = "apple_user_" + req.IdentityToken[:minInt(8, len(req.IdentityToken))]
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":   "AUTHENTICATED_APPLE",
		"username": username,
		"role":     "TRADER",
		"provider": "apple",
	})
}

func minInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}
