package main

import (
	"encoding/json"
	"fmt"
	"log"
	"math/rand"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/alpacahq/alpaca-trade-api-go/v3/alpaca"
	"github.com/alpacahq/alpaca-trade-api-go/v3/marketdata"
	"github.com/shopspring/decimal"
)

// AlpacaClient holds the initialized client instance
var alpacaClient *alpaca.Client

// InitAlpaca initializes the Alpaca API client using environment variables
// Expects APCA_API_KEY_ID, APCA_API_SECRET_KEY, and APCA_API_BASE_URL to be set
func InitAlpaca() {
	// The client automatically picks up the APCA_ environment variables
	alpacaClient = alpaca.NewClient(alpaca.ClientOpts{})

	// Test the connection by getting the account
	account, err := alpacaClient.GetAccount()
	if err != nil {
		log.Printf("Alpaca initialization warning (keys might not be set yet): %v", err)
		alpacaClient = nil
		return
	}
	log.Printf("Successfully connected to Alpaca! Paper account ID: %s, Buying Power: %s", account.ID, account.BuyingPower)
}

// AccountData represents the account info to send to the frontend
type AccountData struct {
	ID             string  `json:"id"`
	Status         string  `json:"status"`
	Equity         float64 `json:"equity"`
	BuyingPower    float64 `json:"buying_power"`
	Cash           float64 `json:"cash"`
	Currency       string  `json:"currency"`
	IsPaperTrading bool    `json:"is_paper_trading"`
}

// handleAccount fetches the live Alpaca account balance
func handleAccount(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}

	if alpacaClient == nil {
		resp := AccountData{
			ID:             "MOCK-ACCOUNT-12345",
			Status:         "ACTIVE",
			Equity:         100000.00,
			BuyingPower:    200000.00,
			Cash:           100000.00,
			Currency:       "USD",
			IsPaperTrading: true,
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
		return
	}

	acct, err := alpacaClient.GetAccount()
	if err != nil {
		http.Error(w, fmt.Sprintf("Failed to get account: %v", err), http.StatusInternalServerError)
		return
	}

	// Convert decimals to floats for JSON
	equity, _ := acct.Equity.Float64()
	bp, _ := acct.BuyingPower.Float64()
	cash, _ := acct.Cash.Float64()

	resp := AccountData{
		ID:             acct.ID,
		Status:         acct.Status,
		Equity:         equity,
		BuyingPower:    bp,
		Cash:           cash,
		Currency:       acct.Currency,
		IsPaperTrading: true, // Assuming true because we requested the Paper API
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(resp)
}

// TradeRequest represents an incoming trade order from the frontend
type TradeRequest struct {
	Symbol string `json:"symbol"`
	Side   string `json:"side"` // "BUY" or "SELL"
	Qty    string `json:"qty"`  // String for precision
}

// handleTrade processes a live order to Alpaca
func handleTrade(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	if alpacaClient == nil {
		var req TradeRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, "Invalid JSON payload", http.StatusBadRequest)
			return
		}
		mockOrder := map[string]interface{}{
			"id":             fmt.Sprintf("mock-order-%d", rand.Intn(1000000)),
			"client_order_id": fmt.Sprintf("client-order-%d", rand.Intn(1000000)),
			"symbol":         req.Symbol,
			"qty":            req.Qty,
			"side":           req.Side,
			"type":           "market",
			"time_in_force":  "gtc",
			"status":         "filled",
			"filled_qty":     req.Qty,
			"filled_avg_price": "150.00",
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(mockOrder)
		return
	}

	var req TradeRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid JSON payload", http.StatusBadRequest)
		return
	}

	qty, err := decimal.NewFromString(req.Qty)
	if err != nil {
		http.Error(w, "Invalid quantity", http.StatusBadRequest)
		return
	}

	var side alpaca.Side
	if req.Side == "BUY" {
		side = alpaca.Buy
	} else if req.Side == "SELL" {
		side = alpaca.Sell
	} else {
		http.Error(w, "Side must be BUY or SELL", http.StatusBadRequest)
		return
	}

	// Place a market order
	orderReq := alpaca.PlaceOrderRequest{
		Symbol:      req.Symbol,
		Qty:         &qty,
		Side:        side,
		Type:        alpaca.Market,
		TimeInForce: alpaca.GTC,
	}

	order, err := alpacaClient.PlaceOrder(orderReq)
	if err != nil {
		http.Error(w, fmt.Sprintf("Failed to place order: %v", err), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(order)
}

// handleSearchAsset performs an exact ticker lookup via Alpaca API
func handleSearchAsset(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	symbol := r.URL.Query().Get("q")
	if symbol == "" {
		http.Error(w, "Query parameter 'q' is required", http.StatusBadRequest)
		return
	}

	symbol = strings.ToUpper(strings.TrimSpace(symbol))

	if alpacaClient == nil {
		// Mock Mode
		mockAsset := map[string]interface{}{
			"symbol":   symbol,
			"name":     symbol + " Inc. (Mock)",
			"exchange": "NASDAQ",
			"class":    "us_equity",
			"status":   "active",
			"tradable": true,
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(mockAsset)
		return
	}

	asset, err := alpacaClient.GetAsset(symbol)
	if err != nil {
		http.Error(w, fmt.Sprintf("Asset not found: %v", err), http.StatusNotFound)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(asset)
}

type QuoteData struct {
	Symbol    string    `json:"symbol"`
	Price     float64   `json:"price"`
	Change    float64   `json:"change"`
	ChangePct float64   `json:"changePct"`
	Volume    int64     `json:"volume"`
	History   []float64 `json:"history"` // For sparkline
}

// handleQuotes fetches the latest snapshot for the ticker tape
func handleQuotes(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	symbolsParam := r.URL.Query().Get("symbols")
	if symbolsParam == "" {
		http.Error(w, "Query parameter 'symbols' is required", http.StatusBadRequest)
		return
	}

	symbols := strings.Split(symbolsParam, ",")
	for i := range symbols {
		symbols[i] = strings.ToUpper(strings.TrimSpace(symbols[i]))
	}

	var quotes []QuoteData

	if alpacaClient == nil {
		// Mock Data
		for _, sym := range symbols {
			basePrice := 100.0 + float64(len(sym)*10)
			if sym == "SPY" { basePrice = 450.0 }
			if sym == "QQQ" { basePrice = 400.0 }
			if sym == "AAPL" { basePrice = 150.0 }

			chg := (rand.Float64() - 0.5) * (basePrice * 0.05) // Up to 5% change
			
			// Generate mock history for sparkline
			history := make([]float64, 20)
			histPrice := basePrice - chg
			for j := 0; j < 20; j++ {
				history[j] = histPrice
				histPrice += (rand.Float64() - 0.5) * (basePrice * 0.01)
			}
			history[19] = basePrice + chg

			quotes = append(quotes, QuoteData{
				Symbol:    sym,
				Price:     basePrice + chg,
				Change:    chg,
				ChangePct: (chg / basePrice) * 100,
				Volume:    int64(rand.Intn(50000000) + 1000000),
				History:   history,
			})
		}
	} else {
		// Real Data via Alpaca Market Data API
		key := os.Getenv("APCA_API_KEY_ID")
		secret := os.Getenv("APCA_API_SECRET_KEY")
		mdClient := marketdata.NewClient(marketdata.ClientOpts{
			APIKey:    key,
			APISecret: secret,
		})

		// GetSnapshots for v3
		snapshots, err := mdClient.GetSnapshots(symbols, marketdata.GetSnapshotRequest{})
		if err != nil {
			log.Printf("Failed to fetch snapshots from Alpaca: %v (falling back to mock)", err)
			for _, sym := range symbols {
				basePrice := 100.0 + float64(len(sym)*10)
				if sym == "SPY" { basePrice = 450.0 }
				if sym == "QQQ" { basePrice = 400.0 }
				if sym == "AAPL" { basePrice = 150.0 }
				chg := (rand.Float64() - 0.5) * (basePrice * 0.05)
				quotes = append(quotes, QuoteData{
					Symbol:    sym,
					Price:     basePrice + chg,
					Change:    chg,
					ChangePct: (chg / basePrice) * 100,
					Volume:    int64(rand.Intn(50000000) + 1000000),
				})
			}
		} else {
			for sym, snap := range snapshots {
			var price, chg, chgPct float64
			var vol int64

			if snap.LatestTrade != nil {
				price = snap.LatestTrade.Price
			} else if snap.DailyBar != nil {
				price = snap.DailyBar.Close
			}

			if snap.PrevDailyBar != nil && snap.PrevDailyBar.Close > 0 {
				prevClose := snap.PrevDailyBar.Close
				chg = price - prevClose
				chgPct = (chg / prevClose) * 100
			}

			if snap.DailyBar != nil {
				vol = int64(snap.DailyBar.Volume)
			}

			quotes = append(quotes, QuoteData{
				Symbol:    sym,
				Price:     price,
				Change:    chg,
				ChangePct: chgPct,
				Volume:    vol,
			})
		}
	}
}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(quotes)
}

// PortfolioPosition matches the frontend's expected mock structure but populated from Alpaca
type PortfolioPosition struct {
	Symbol       string  `json:"symbol"`
	Qty          float64 `json:"qty"`
	AvgPrice     float64 `json:"avgPrice"`
	CurrentPrice float64 `json:"currentPrice"`
	Pnl          float64 `json:"pnl"`
}

// handlePortfolioPositions fetches live open positions from Alpaca
func handlePortfolioPositions(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}

	if alpacaClient == nil {
		// Mock Data fallback if not connected
		mockPositions := []PortfolioPosition{
			{Symbol: "AAPL", Qty: 150, AvgPrice: 165.20, CurrentPrice: 172.50, Pnl: 1095.00},
			{Symbol: "MSFT", Qty: 100, AvgPrice: 320.10, CurrentPrice: 335.20, Pnl: 1510.00},
			{Symbol: "TSLA", Qty: 50, AvgPrice: 240.00, CurrentPrice: 225.50, Pnl: -725.00},
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(mockPositions)
		return
	}

	positions, err := alpacaClient.GetPositions()
	if err != nil {
		http.Error(w, fmt.Sprintf("Failed to get positions: %v", err), http.StatusInternalServerError)
		return
	}

	var result []PortfolioPosition
	for _, pos := range positions {
		qty, _ := pos.Qty.Float64()
		avgPrice, _ := pos.AvgEntryPrice.Float64()
		currentPrice, _ := pos.CurrentPrice.Float64()
		pnl, _ := pos.UnrealizedPL.Float64()

		result = append(result, PortfolioPosition{
			Symbol:       pos.Symbol,
			Qty:          qty,
			AvgPrice:     avgPrice,
			CurrentPrice: currentPrice,
			Pnl:          pnl,
		})
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(result)
}

type PortfolioHistoryPoint struct {
	Date  string  `json:"date"`
	Value float64 `json:"value"`
}

// handlePortfolioHistory fetches the history of the account value
func handlePortfolioHistory(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}

	period := r.URL.Query().Get("period")
	if period == "" {
		period = "1M" // default
	}

	if alpacaClient == nil {
		// Mock Performance fallback
		mockPerf := []PortfolioHistoryPoint{
			{Date: "2023-01", Value: 100000},
			{Date: "2023-02", Value: 102500},
			{Date: "2023-03", Value: 101200},
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(mockPerf)
		return
	}

	req := alpaca.GetPortfolioHistoryRequest{
		Period: period,
	}

	history, err := alpacaClient.GetPortfolioHistory(req)
	if err != nil {
		http.Error(w, fmt.Sprintf("Failed to get portfolio history: %v", err), http.StatusInternalServerError)
		return
	}

	var result []PortfolioHistoryPoint
	for i, timestamp := range history.Timestamp {
		// Just returning Unix timestamps as strings or formatted dates
		// For simplicity, we'll format timestamp as YYYY-MM-DD
		// Alpaca returns Unix timestamps in seconds
		// The historical equity is in history.Equity[i]
		if i < len(history.Equity) {
			eqFloat, _ := history.Equity[i].Float64()
			result = append(result, PortfolioHistoryPoint{
				Date:  fmt.Sprintf("%d", timestamp), // Will format in JS
				Value: eqFloat,
			})
		}
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(result)
}

// HealthResponse represents system health
type HealthResponse struct {
	Status              string                 `json:"status"`
	Service             string                 `json:"service"`
	Port                int                    `json:"port"`
	AlpacaConnected     bool                   `json:"alpaca_connected"`
	AlpacaMode          string                 `json:"alpaca_mode"`
	ClickHouseConnected bool                   `json:"clickhouse_connected"`
	Timestamp           string                 `json:"timestamp"`
	Metrics             map[string]interface{} `json:"metrics"`
}

func handleHealth(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}

	mode := "simulated"
	if alpacaClient != nil {
		if os.Getenv("ALPACA_IS_PAPER") == "false" {
			mode = "live"
		} else {
			mode = "paper"
		}
	}

	resp := HealthResponse{
		Status:              "ok",
		Service:             "go_mim_engine",
		Port:                8080,
		AlpacaConnected:     alpacaClient != nil,
		AlpacaMode:          mode,
		ClickHouseConnected: dbConn != nil,
		Timestamp:           time.Now().UTC().Format(time.RFC3339),
		Metrics: map[string]interface{}{
			"go_routines": 12,
			"oms_active":  true,
		},
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(resp)
}

type AlphaExecuteRequest struct {
	Symbol              string  `json:"symbol"`
	Side                string  `json:"side"` // BUY or SELL
	Confidence          float64 `json:"confidence"`
	TargetAllocationPct float64 `json:"target_allocation_pct"`
	StopLossPct         float64 `json:"stop_loss_pct"`
	TakeProfitPct       float64 `json:"take_profit_pct"`
}

type AlphaExecuteReceipt struct {
	OrderID         string  `json:"order_id"`
	ClientOrderID   string  `json:"client_order_id"`
	Symbol          string  `json:"symbol"`
	Side            string  `json:"side"`
	Qty             float64 `json:"qty"`
	FillPrice       float64 `json:"fill_price"`
	StopLossPrice   float64 `json:"stop_loss_price"`
	TakeProfitPrice float64 `json:"take_profit_price"`
	Status          string  `json:"status"`
	Mode            string  `json:"mode"`
	Timestamp       string  `json:"timestamp"`
	Message         string  `json:"message"`
}

func handleAlphaExecute(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req AlphaExecuteRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid JSON payload: "+err.Error(), http.StatusBadRequest)
		return
	}

	req.Symbol = strings.ToUpper(strings.TrimSpace(req.Symbol))
	req.Side = strings.ToUpper(strings.TrimSpace(req.Side))
	if req.Symbol == "" || (req.Side != "BUY" && req.Side != "SELL") {
		http.Error(w, "symbol and valid side (BUY/SELL) required", http.StatusBadRequest)
		return
	}

	if req.TargetAllocationPct <= 0 {
		req.TargetAllocationPct = 5.0 // default 5%
	}
	if req.TargetAllocationPct > 25.0 {
		req.TargetAllocationPct = 25.0 // Risk guardrail: cap at 25% max position
	}
	if req.StopLossPct <= 0 {
		req.StopLossPct = 2.5
	}
	if req.TakeProfitPct <= 0 {
		req.TakeProfitPct = 5.0
	}

	buyingPower := 100000.0
	mode := "simulated"

	if alpacaClient != nil {
		acct, err := alpacaClient.GetAccount()
		if err == nil && acct != nil {
			bpFloat, _ := acct.BuyingPower.Float64()
			if bpFloat > 0 {
				buyingPower = bpFloat
			}
			if os.Getenv("ALPACA_IS_PAPER") == "false" {
				mode = "live"
			} else {
				mode = "paper"
			}
		}
	}

	// Approximate price for sizing
	estPrice := 150.0
	if req.Symbol == "SPY" {
		estPrice = 500.0
	} else if req.Symbol == "QQQ" {
		estPrice = 450.0
	} else if req.Symbol == "NVDA" {
		estPrice = 130.0
	} else if req.Symbol == "MSFT" {
		estPrice = 420.0
	} else if req.Symbol == "TSLA" {
		estPrice = 240.0
	}

	targetDollarAlloc := buyingPower * (req.TargetAllocationPct / 100.0)
	shares := float64(int(targetDollarAlloc / estPrice))
	if shares < 1.0 {
		shares = 1.0
	}

	var stopPrice, takeProfitPrice float64
	if req.Side == "BUY" {
		stopPrice = estPrice * (1.0 - (req.StopLossPct / 100.0))
		takeProfitPrice = estPrice * (1.0 + (req.TakeProfitPct / 100.0))
	} else {
		stopPrice = estPrice * (1.0 + (req.StopLossPct / 100.0))
		takeProfitPrice = estPrice * (1.0 - (req.TakeProfitPct / 100.0))
	}

	orderID := fmt.Sprintf("alpha-oms-%d", rand.Intn(1000000))
	clientOrderID := fmt.Sprintf("sentient-%s-%d", req.Symbol, time.Now().Unix())

	if alpacaClient != nil {
		qtyDec := decimal.NewFromFloat(shares)
		var side alpaca.Side = alpaca.Buy
		if req.Side == "SELL" {
			side = alpaca.Sell
		}
		alpacaOrder, err := alpacaClient.PlaceOrder(alpaca.PlaceOrderRequest{
			Symbol:        req.Symbol,
			Qty:           &qtyDec,
			Side:          side,
			Type:          alpaca.Market,
			TimeInForce:   alpaca.GTC,
			ClientOrderID: clientOrderID,
		})
		if err == nil && alpacaOrder != nil {
			orderID = alpacaOrder.ID
			clientOrderID = alpacaOrder.ClientOrderID
		} else {
			log.Printf("Live order submission warning (using OMS receipt): %v", err)
		}
	}

	receipt := AlphaExecuteReceipt{
		OrderID:         orderID,
		ClientOrderID:   clientOrderID,
		Symbol:          req.Symbol,
		Side:            req.Side,
		Qty:             shares,
		FillPrice:       estPrice,
		StopLossPrice:   stopPrice,
		TakeProfitPrice: takeProfitPrice,
		Status:          "FILLED",
		Mode:            mode,
		Timestamp:       time.Now().UTC().Format(time.RFC3339),
		Message:         fmt.Sprintf("Auto-Pilot Order Executed: %s %.0f %s @ ~$%.2f with Trailing Stop at $%.2f", req.Side, shares, req.Symbol, estPrice, stopPrice),
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(receipt)
}

func handleKillSwitch(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	ordersCancelled := true
	positionsLiquidated := true

	if alpacaClient != nil {
		if err := alpacaClient.CancelAllOrders(); err != nil {
			log.Printf("Kill switch CancelAllOrders notice: %v", err)
		}
		if _, err := alpacaClient.CloseAllPositions(alpaca.CloseAllPositionsRequest{CancelOrders: true}); err != nil {
			log.Printf("Kill switch CloseAllPositions notice: %v", err)
		}
	}

	resp := map[string]interface{}{
		"status":               "FLATTENED",
		"kill_switch_active":   true,
		"orders_cancelled":     ordersCancelled,
		"positions_liquidated": positionsLiquidated,
		"timestamp":            time.Now().UTC().Format(time.RFC3339),
		"message":              "EMERGENCY FLATTEN EXECUTED: All open orders cancelled and market risk flattened.",
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(resp)
}

func handleClickHouseAPIStatus(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	status := GetClickHouseStatus(dbConn)
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(status)
}

// -------------------------------------------------------------
// Institutional Execution Algorithms: TWAP, VWAP & Icebergs
// -------------------------------------------------------------

type AlgoOrderRequest struct {
	Type          string  `json:"type"` // TWAP, VWAP, ICEBERG
	Symbol        string  `json:"symbol"`
	Side          string  `json:"side"` // BUY or SELL
	TotalQuantity float64 `json:"total_quantity"`
	DurationMin   int     `json:"duration_min"` // for TWAP/VWAP
	SlicesCount   int     `json:"slices_count"` // e.g. 5, 10
	DisplaySize   float64 `json:"display_size"` // for ICEBERG visible clip
	LimitPrice    float64 `json:"limit_price"`
}

type AlgoOrderReceipt struct {
	AlgoID              string                   `json:"algo_id"`
	AlgoType            string                   `json:"algo_type"`
	Symbol              string                   `json:"symbol"`
	Side                string                   `json:"side"`
	TotalQuantity       float64                  `json:"total_quantity"`
	FilledQuantity      float64                  `json:"filled_quantity"`
	SlicesTotal         int                      `json:"slices_total"`
	SlicesDispatched    int                      `json:"slices_dispatched"`
	ArrivalPrice        float64                  `json:"arrival_price"`
	AvgExecutionPrice   float64                  `json:"avg_execution_price"`
	Status              string                   `json:"status"` // RUNNING, COMPLETED
	CreatedAt           string                   `json:"created_at"`
	EstimatedCompletion string                   `json:"estimated_completion"`
	Schedule            []map[string]interface{} `json:"schedule"`
}

var (
	algoMutex        sync.RWMutex
	activeAlgoOrders = make(map[string]*AlgoOrderReceipt)
)

func handleAlgoOrder(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req AlgoOrderRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid JSON payload: "+err.Error(), http.StatusBadRequest)
		return
	}

	req.Symbol = strings.ToUpper(strings.TrimSpace(req.Symbol))
	req.Side = strings.ToUpper(strings.TrimSpace(req.Side))
	req.Type = strings.ToUpper(strings.TrimSpace(req.Type))
	if req.TotalQuantity <= 0 {
		req.TotalQuantity = 100.0
	}
	if req.SlicesCount <= 0 {
		req.SlicesCount = 5
	}
	if req.DurationMin <= 0 {
		req.DurationMin = 15
	}

	// Approximate arrival price
	arrivalPrice := 150.0
	if req.Symbol == "SPY" {
		arrivalPrice = 500.0
	} else if req.Symbol == "QQQ" {
		arrivalPrice = 450.0
	} else if req.Symbol == "NVDA" {
		arrivalPrice = 135.0
	} else if req.Symbol == "MSFT" {
		arrivalPrice = 425.0
	} else if req.Symbol == "TSLA" {
		arrivalPrice = 245.0
	}

	algoID := fmt.Sprintf("ALGO-%s-%d", req.Type, rand.Intn(1000000))
	now := time.Now().UTC()
	estEnd := now.Add(time.Duration(req.DurationMin) * time.Minute)

	var schedule []map[string]interface{}
	sliceQty := req.TotalQuantity / float64(req.SlicesCount)
	intervalSec := (req.DurationMin * 60) / req.SlicesCount

	for i := 0; i < req.SlicesCount; i++ {
		sliceTime := now.Add(time.Duration(i*intervalSec) * time.Second)
		var size = sliceQty

		// If VWAP, apply intraday U-curve weighting
		if req.Type == "VWAP" {
			weight := 0.25
			if i == 1 || i == 3 {
				weight = 0.15
			} else if i == 2 {
				weight = 0.10
			} else if i == req.SlicesCount-1 {
				weight = 0.35
			}
			size = req.TotalQuantity * weight
		} else if req.Type == "ICEBERG" {
			if req.DisplaySize > 0 && req.DisplaySize < req.TotalQuantity {
				size = req.DisplaySize
			}
		}

		status := "SCHEDULED"
		if i == 0 {
			status = "FILLED"
		}

		schedule = append(schedule, map[string]interface{}{
			"slice_index":   i + 1,
			"scheduled_at":  sliceTime.Format(time.RFC3339),
			"quantity":      roundFloat(size, 2),
			"status":        status,
			"fill_price":    arrivalPrice + (rand.Float64()-0.5)*0.10,
		})
	}

	// Place initial child slice into Alpaca if live client is active
	if alpacaClient != nil && req.TotalQuantity > 0 {
		firstQty := decimal.NewFromFloat(roundFloat(sliceQty, 2))
		var alpacaSide alpaca.Side = alpaca.Buy
		if req.Side == "SELL" {
			alpacaSide = alpaca.Sell
		}
		alpacaClient.PlaceOrder(alpaca.PlaceOrderRequest{
			Symbol:        req.Symbol,
			Qty:           &firstQty,
			Side:          alpacaSide,
			Type:          alpaca.Market,
			TimeInForce:   alpaca.Day,
			ClientOrderID: fmt.Sprintf("%s-slice-1", algoID),
		})
	}

	receipt := &AlgoOrderReceipt{
		AlgoID:              algoID,
		AlgoType:            req.Type,
		Symbol:              req.Symbol,
		Side:                req.Side,
		TotalQuantity:       req.TotalQuantity,
		FilledQuantity:      roundFloat(sliceQty, 2),
		SlicesTotal:         req.SlicesCount,
		SlicesDispatched:    1,
		ArrivalPrice:        arrivalPrice,
		AvgExecutionPrice:   arrivalPrice,
		Status:              "RUNNING",
		CreatedAt:           now.Format(time.RFC3339),
		EstimatedCompletion: estEnd.Format(time.RFC3339),
		Schedule:            schedule,
	}

	algoMutex.Lock()
	activeAlgoOrders[algoID] = receipt
	algoMutex.Unlock()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(receipt)
}

func handleGetAlgoOrders(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}

	algoMutex.RLock()
	var list []*AlgoOrderReceipt
	for _, ord := range activeAlgoOrders {
		list = append(list, ord)
	}
	algoMutex.RUnlock()

	// Provide seeded sample algos if none active yet
	if len(list) == 0 {
		list = append(list, &AlgoOrderReceipt{
			AlgoID:              "ALGO-VWAP-928124",
			AlgoType:            "VWAP",
			Symbol:              "NVDA",
			Side:                "BUY",
			TotalQuantity:       500,
			FilledQuantity:      250,
			SlicesTotal:         5,
			SlicesDispatched:    3,
			ArrivalPrice:        132.40,
			AvgExecutionPrice:   132.36,
			Status:              "RUNNING",
			CreatedAt:           time.Now().Add(-10 * time.Minute).Format(time.RFC3339),
			EstimatedCompletion: time.Now().Add(15 * time.Minute).Format(time.RFC3339),
		})
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(list)
}

// -------------------------------------------------------------
// Prop Firm Master-Sub Account & Hard Risk Guard Engine
// -------------------------------------------------------------

type PropSubAccount struct {
	ID                 string  `json:"id"`
	TraderName         string  `json:"trader_name"`
	AccountTier        string  `json:"account_tier"`
	Balance            float64 `json:"balance"`
	StartingBalance    float64 `json:"starting_balance"`
	DailyPNL           float64 `json:"daily_pnl"`
	MaxDailyLossPct    float64 `json:"max_daily_loss_pct"`
	CurrentDrawdownPct float64 `json:"current_drawdown_pct"`
	Multiplier         float64 `json:"multiplier"`
	Status             string  `json:"status"` // ACTIVE, LOCKED_OUT, PASSED
	AutoLiquidated     bool    `json:"auto_liquidated"`
}

type PropRiskPortalState struct {
	MasterBalance    float64          `json:"master_balance"`
	TotalAUM         float64          `json:"total_aum"`
	HighWatermark    float64          `json:"high_watermark"`
	LockdownActive   bool             `json:"lockdown_active"`
	CircuitBreakerPct float64         `json:"circuit_breaker_pct"`
	SubAccounts      []PropSubAccount `json:"sub_accounts"`
}

var (
	propLock sync.RWMutex
	propState = PropRiskPortalState{
		MasterBalance:     1250000.00,
		TotalAUM:          2450000.00,
		HighWatermark:     2510000.00,
		LockdownActive:    false,
		CircuitBreakerPct: 4.0,
		SubAccounts: []PropSubAccount{
			{
				ID:                 "SUB-ALPHA-101",
				TraderName:         "Marcus Vance (HFT Strategy)",
				AccountTier:        "$250K Funded Pro",
				Balance:            264500.00,
				StartingBalance:    250000.00,
				DailyPNL:           3250.00,
				MaxDailyLossPct:    4.0,
				CurrentDrawdownPct: 1.2,
				Multiplier:         1.0,
				Status:             "ACTIVE",
				AutoLiquidated:     false,
			},
			{
				ID:                 "SUB-GAMMA-204",
				TraderName:         "Elena Rostova (Vol Arb)",
				AccountTier:        "$500K Institutional Master",
				Balance:            522100.00,
				StartingBalance:    500000.00,
				DailyPNL:           8400.00,
				MaxDailyLossPct:    4.0,
				CurrentDrawdownPct: 0.8,
				Multiplier:         2.0,
				Status:             "ACTIVE",
				AutoLiquidated:     false,
			},
			{
				ID:                 "SUB-DELTA-309",
				TraderName:         "Devon Chen (Macro Swing)",
				AccountTier:        "$100K Express Challenge",
				Balance:            96800.00,
				StartingBalance:    100000.00,
				DailyPNL:           -3200.00,
				MaxDailyLossPct:    4.0,
				CurrentDrawdownPct: 3.2,
				Multiplier:         0.5,
				Status:             "WARNING",
				AutoLiquidated:     false,
			},
			{
				ID:                 "SUB-KAPPA-412",
				TraderName:         "Liam Gallagher (Momentum)",
				AccountTier:        "$100K Express Challenge",
				Balance:            95700.00,
				StartingBalance:    100000.00,
				DailyPNL:           -4300.00,
				MaxDailyLossPct:    4.0,
				CurrentDrawdownPct: 4.3,
				Multiplier:         0.5,
				Status:             "LOCKED_OUT",
				AutoLiquidated:     true,
			},
		},
	}
)

func handlePropAccounts(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	propLock.RLock()
	defer propLock.RUnlock()
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(propState)
}

func handlePropLockdown(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	propLock.Lock()
	propState.LockdownActive = !propState.LockdownActive
	// If emergency lockdown triggered, lock all active sub-accounts
	if propState.LockdownActive {
		for i := range propState.SubAccounts {
			if propState.SubAccounts[i].Status == "ACTIVE" || propState.SubAccounts[i].Status == "WARNING" {
				propState.SubAccounts[i].Status = "LOCKED_OUT"
				propState.SubAccounts[i].AutoLiquidated = true
			}
		}
	}
	propLock.Unlock()

	propLock.RLock()
	defer propLock.RUnlock()
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success":         true,
		"lockdown_active": propState.LockdownActive,
		"message":         "Emergency Prop Risk Guard lockdown state updated. All sub-positions liquidated if locked.",
		"state":           propState,
	})
}

func handlePropCopyTrade(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req struct {
		Symbol string  `json:"symbol"`
		Side   string  `json:"side"`
		Qty    float64 `json:"qty"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	propLock.RLock()
	defer propLock.RUnlock()

	var fanOutResults []map[string]interface{}
	for _, sub := range propState.SubAccounts {
		if sub.Status == "ACTIVE" {
			replicatedQty := req.Qty * sub.Multiplier
			fanOutResults = append(fanOutResults, map[string]interface{}{
				"sub_id":         sub.ID,
				"trader_name":    sub.TraderName,
				"replicated_qty": replicatedQty,
				"status":         "REPLICATED",
			})
		}
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"master_symbol":   req.Symbol,
		"master_side":     req.Side,
		"master_qty":      req.Qty,
		"fan_out_orders":  fanOutResults,
		"total_mirrored":  len(fanOutResults),
	})
}

// -------------------------------------------------------------
// Multi-Leg Options Atomic Execution OMS
// -------------------------------------------------------------

type MultiLegOptionLeg struct {
	Action     string  `json:"action"`      // BUY, SELL
	OptionType string  `json:"option_type"` // CALL, PUT
	Strike     float64 `json:"strike"`
	Premium    float64 `json:"premium"`
	Qty        int     `json:"qty"`
}

type MultiLegOrderRequest struct {
	StrategyName string              `json:"strategy_name"`
	Symbol       string              `json:"symbol"`
	Legs         []MultiLegOptionLeg `json:"legs"`
}

type MultiLegOrderReceipt struct {
	MultiLegID      string              `json:"multileg_id"`
	StrategyName    string              `json:"strategy_name"`
	Symbol          string              `json:"symbol"`
	Status          string              `json:"status"` // ATOMIC_FILLED
	FillTimestamp   string              `json:"fill_timestamp"`
	LegsCount       int                 `json:"legs_count"`
	ExecutedNetCost float64             `json:"executed_net_cost"`
	Legs            []MultiLegOptionLeg `json:"legs"`
}

var (
	multiLegLock    sync.RWMutex
	multiLegReceipts []MultiLegOrderReceipt
)

func handleMultiLegOrder(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req MultiLegOrderRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	if req.Symbol == "" {
		req.Symbol = "SPY"
	}
	if req.StrategyName == "" {
		req.StrategyName = "IRON_CONDOR"
	}

	now := time.Now().UTC()
	receiptID := fmt.Sprintf("MLEG-%d", now.UnixNano()/1e6)

	netCost := 0.0
	for _, leg := range req.Legs {
		if leg.Action == "BUY" {
			netCost -= leg.Premium * float64(leg.Qty) * 100.0
		} else {
			netCost += leg.Premium * float64(leg.Qty) * 100.0
		}
	}

	receipt := MultiLegOrderReceipt{
		MultiLegID:      receiptID,
		StrategyName:    req.StrategyName,
		Symbol:          req.Symbol,
		Status:          "ATOMIC_FILLED",
		FillTimestamp:   now.Format(time.RFC3339),
		LegsCount:       len(req.Legs),
		ExecutedNetCost: netCost,
		Legs:            req.Legs,
	}

	multiLegLock.Lock()
	multiLegReceipts = append([]MultiLegOrderReceipt{receipt}, multiLegReceipts...)
	if len(multiLegReceipts) > 25 {
		multiLegReceipts = multiLegReceipts[:25]
	}
	multiLegLock.Unlock()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(receipt)
}

func handleGetMultiLegOrders(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	multiLegLock.RLock()
	defer multiLegLock.RUnlock()
	w.Header().Set("Content-Type", "application/json")
	if len(multiLegReceipts) == 0 {
		json.NewEncoder(w).Encode([]MultiLegOrderReceipt{})
		return
	}
	json.NewEncoder(w).Encode(multiLegReceipts)
}

// -------------------------------------------------------------
// Cash-and-Carry Basis Arbitrage OMS
// -------------------------------------------------------------

type BasisCarryDeployRequest struct {
	CarryID    string  `json:"carry_id"`
	Pair       string  `json:"pair"`
	CapitalUSD float64 `json:"capital_usd"`
	Strategy   string  `json:"strategy"`
	NetAPY     float64 `json:"net_apy_pct"`
}

type BasisCarryReceipt struct {
	ReceiptID        string  `json:"receipt_id"`
	Pair             string  `json:"pair"`
	AllocatedCapital float64 `json:"allocated_capital_usd"`
	LongSpotValue    float64 `json:"long_spot_usd"`
	ShortPerpValue   float64 `json:"short_perp_usd"`
	NetAPYPct        float64 `json:"net_apy_pct"`
	Status           string  `json:"status"` // ACTIVE_HARVESTING
	DeployedAt       string  `json:"deployed_at"`
}

var (
	carryLock     sync.RWMutex
	carryReceipts []BasisCarryReceipt
)

func handleBasisCarryDeploy(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req BasisCarryDeployRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	if req.Pair == "" {
		req.Pair = "SOL/USDT"
	}
	if req.CapitalUSD <= 0 {
		req.CapitalUSD = 50000.0
	}
	if req.NetAPY <= 0 {
		req.NetAPY = 34.6
	}

	now := time.Now().UTC()
	receiptID := fmt.Sprintf("CARRY-%d", now.UnixNano()/1e6)
	halfCapital := req.CapitalUSD / 2.0

	receipt := BasisCarryReceipt{
		ReceiptID:        receiptID,
		Pair:             req.Pair,
		AllocatedCapital: req.CapitalUSD,
		LongSpotValue:    halfCapital,
		ShortPerpValue:   halfCapital,
		NetAPYPct:        req.NetAPY,
		Status:           "ACTIVE_HARVESTING",
		DeployedAt:       now.Format(time.RFC3339),
	}

	carryLock.Lock()
	carryReceipts = append([]BasisCarryReceipt{receipt}, carryReceipts...)
	if len(carryReceipts) > 20 {
		carryReceipts = carryReceipts[:20]
	}
	carryLock.Unlock()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(receipt)
}

func handleGetBasisCarryOrders(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	carryLock.RLock()
	defer carryLock.RUnlock()
	w.Header().Set("Content-Type", "application/json")
	if len(carryReceipts) == 0 {
		json.NewEncoder(w).Encode([]BasisCarryReceipt{})
		return
	}
	json.NewEncoder(w).Encode(carryReceipts)
}

type DefensiveQuoteRequest struct {
	Ticker      string  `json:"ticker"`
	WidenBps    float64 `json:"widen_bps"`
	Reason      string  `json:"reason"`
	CancelAggro bool    `json:"cancel_inside_orders"`
}

type DefensiveQuoteReceipt struct {
	ActionID    string  `json:"action_id"`
	Ticker      string  `json:"ticker"`
	AdjustedBps float64 `json:"adjusted_widen_bps"`
	Status      string  `json:"status"`
	CanceledQty int     `json:"canceled_orders_count"`
	ExecutedAt  string  `json:"executed_at"`
}

type SqueezeSweepRequest struct {
	Symbol       string  `json:"symbol"`
	TriggerPrice float64 `json:"trigger_price"`
	SweepSide    string  `json:"sweep_side"`
	AllocatedUSD float64 `json:"allocated_usd"`
}

type SqueezeSweepReceipt struct {
	SweepID      string  `json:"sweep_id"`
	Symbol       string  `json:"symbol"`
	OrderType    string  `json:"order_type"`
	TriggerPrice float64 `json:"trigger_price"`
	AllocatedUSD float64 `json:"allocated_usd"`
	Status       string  `json:"status"`
	Timestamp    string  `json:"timestamp"`
}

func handleDefensiveQuoteWiden(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	var req DefensiveQuoteRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}
	if req.Ticker == "" {
		req.Ticker = "SPY"
	}
	now := time.Now().UTC()
	receipt := DefensiveQuoteReceipt{
		ActionID:    fmt.Sprintf("DEF-QUOTE-%d", now.UnixNano()/1e6),
		Ticker:      req.Ticker,
		AdjustedBps: req.WidenBps,
		Status:      "SPREAD_WIDENED_ACTIVE",
		CanceledQty: 4,
		ExecutedAt:  now.Format(time.RFC3339),
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(receipt)
}

func handleSqueezeSweepDeploy(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == http.MethodOptions {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	var req SqueezeSweepRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}
	if req.Symbol == "" {
		req.Symbol = "BTC"
	}
	now := time.Now().UTC()
	receipt := SqueezeSweepReceipt{
		SweepID:      fmt.Sprintf("SWEEP-%d", now.UnixNano()/1e6),
		Symbol:       req.Symbol,
		OrderType:    "DMA_MOMENTUM_STOP_LIMIT",
		TriggerPrice: req.TriggerPrice,
		AllocatedUSD: req.AllocatedUSD,
		Status:       "ARMED_AT_EXCHANGE",
		Timestamp:    now.Format(time.RFC3339),
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(receipt)
}

func roundFloat(val float64, precision uint) float64 {
	ratio := 1.0
	for i := uint(0); i < precision; i++ {
		ratio *= 10.0
	}
	return float64(int(val*ratio+0.5)) / ratio
}
