package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"sync"
	"time"
)

// FIXMessage represents an institutional FIX 4.2 message frame
type FIXMessage struct {
	Timestamp      string  `json:"timestamp"`
	MsgType        string  `json:"msg_type"`        // Tag 35 (D=NewOrderSingle, 8=ExecutionReport)
	MsgTypeName    string  `json:"msg_type_name"`
	ClOrdID        string  `json:"cl_ord_id"`       // Tag 11
	Symbol         string  `json:"symbol"`          // Tag 55
	Side           string  `json:"side"`            // Tag 54 (1=Buy, 2=Sell)
	OrderQty       int     `json:"order_qty"`       // Tag 38
	OrdType        string  `json:"ord_type"`        // Tag 40 (1=Market, 2=Limit)
	Price          float64 `json:"price"`           // Tag 44
	TimeInForce    string  `json:"time_in_force"`   // Tag 59 (0=Day, 1=GTC)
	TargetCompID   string  `json:"target_comp_id"`  // Tag 56 (e.g., ARCA, INET, DARK)
	RawFIXString   string  `json:"raw_fix_string"`  // Raw SOH-delimited stream representation
}

// VenueAllocation represents Smart Order Router slice per execution venue
type VenueAllocation struct {
	Venue             string  `json:"venue"`
	VenueType         string  `json:"venue_type"` // LIT or DARK
	AllocatedQty      int     `json:"allocated_qty"`
	FillPrice         float64 `json:"fill_price"`
	PriceImprovement  float64 `json:"price_improvement_dollars"`
	RebateFeeBps      float64 `json:"rebate_fee_bps"`
	LatencyMs         float64 `json:"latency_ms"`
}

// FIXRouteResponse represents the response from the Smart Order Router
type FIXRouteResponse struct {
	RouteID                 string            `json:"route_id"`
	Symbol                  string            `json:"symbol"`
	TotalQty                int               `json:"total_qty"`
	Side                    string            `json:"side"`
	LimitPrice              float64           `json:"limit_price"`
	AvgExecutionPrice       float64           `json:"avg_execution_price"`
	TotalNetRebateDollars   float64           `json:"total_net_rebate_dollars"`
	TotalPriceImprovement   float64           `json:"total_price_improvement_dollars"`
	Venues                  []VenueAllocation `json:"venues"`
	InboundFIX              FIXMessage        `json:"inbound_fix"`
	ExecutionReports        []FIXMessage      `json:"execution_reports"`
}

var (
	fixLogsLock sync.RWMutex
	fixLogsHistory []FIXRouteResponse
)

func handleFixRoute(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req struct {
		Symbol     string  `json:"symbol"`
		Side       string  `json:"side"`
		Qty        int     `json:"qty"`
		LimitPrice float64 `json:"limit_price"`
		Strategy   string  `json:"strategy"` // MAX_REBATE, MIN_LATENCY, DARK_FIRST
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	if req.Symbol == "" {
		req.Symbol = "NVDA"
	}
	if req.Qty <= 0 {
		req.Qty = 1000
	}
	if req.LimitPrice <= 0 {
		req.LimitPrice = 142.50
	}
	if req.Side == "" {
		req.Side = "BUY"
	}
	if req.Strategy == "" {
		req.Strategy = "DARK_FIRST"
	}

	now := time.Now().UTC()
	clOrdID := fmt.Sprintf("FIX-%d", now.UnixNano()/1e6)
	sideTag := "1"
	if req.Side == "SELL" {
		sideTag = "2"
	}

	// Build raw FIX 4.2 string for NewOrderSingle
	rawInbound := fmt.Sprintf("8=FIX.4.2|9=142|35=D|49=CONTANGO_HFT|56=BROKER_ROUTER|34=101|52=%s|11=%s|55=%s|54=%s|38=%d|40=2|44=%.2f|59=0|10=184|",
		now.Format("20060102-15:04:05.000"), clOrdID, req.Symbol, sideTag, req.Qty, req.LimitPrice)

	inboundMsg := FIXMessage{
		Timestamp:    now.Format(time.RFC3339),
		MsgType:      "D",
		MsgTypeName:  "NewOrderSingle",
		ClOrdID:      clOrdID,
		Symbol:       req.Symbol,
		Side:         req.Side,
		OrderQty:     req.Qty,
		OrdType:      "LIMIT",
		Price:        req.LimitPrice,
		TimeInForce:  "DAY",
		TargetCompID: "SOR_ROUTER",
		RawFIXString: rawInbound,
	}

	// Smart Order Routing (SOR) allocation logic
	// Slices between Midpoint Dark Pool, NASDAQ, NYSE Arca, and BATS
	darkQty := int(float64(req.Qty) * 0.45)
	nasdaqQty := int(float64(req.Qty) * 0.25)
	nyseQty := int(float64(req.Qty) * 0.20)
	batsQty := req.Qty - darkQty - nasdaqQty - nyseQty

	priceImprovementPerShare := 0.015
	if req.Side == "BUY" {
		priceImprovementPerShare = 0.015
	} else {
		priceImprovementPerShare = -0.015
	}

	venues := []VenueAllocation{
		{
			Venue:                    "INTERNALIZER_DARK",
			VenueType:                "DARK",
			AllocatedQty:             darkQty,
			FillPrice:                req.LimitPrice - priceImprovementPerShare,
			PriceImprovement:         float64(darkQty) * 0.015,
			RebateFeeBps:             0.0,
			LatencyMs:                0.4,
		},
		{
			Venue:                    "NASDAQ_LIT",
			VenueType:                "LIT",
			AllocatedQty:             nasdaqQty,
			FillPrice:                req.LimitPrice,
			PriceImprovement:         0.0,
			RebateFeeBps:             0.20,
			LatencyMs:                0.8,
		},
		{
			Venue:                    "NYSE_ARCA",
			VenueType:                "LIT",
			AllocatedQty:             nyseQty,
			FillPrice:                req.LimitPrice,
			PriceImprovement:         0.0,
			RebateFeeBps:             0.18,
			LatencyMs:                1.1,
		},
		{
			Venue:                    "BATS_EDGX",
			VenueType:                "LIT",
			AllocatedQty:             batsQty,
			FillPrice:                req.LimitPrice,
			PriceImprovement:         0.0,
			RebateFeeBps:             0.22,
			LatencyMs:                0.9,
		},
	}

	totalPriceImprovement := float64(darkQty) * 0.015
	totalNetRebate := (float64(nasdaqQty)*req.LimitPrice*0.000020) + (float64(nyseQty)*req.LimitPrice*0.000018) + (float64(batsQty)*req.LimitPrice*0.000022)

	// Build execution reports for each venue
	var execReports []FIXMessage
	for idx, v := range venues {
		execID := fmt.Sprintf("EXEC-%d-%d", now.UnixNano()/1e6, idx)
		rawExec := fmt.Sprintf("8=FIX.4.2|9=168|35=8|49=%s|56=CONTANGO_HFT|34=%d|52=%s|11=%s|17=%s|150=2|39=2|55=%s|54=%s|38=%d|32=%d|31=%.2f|151=0|14=%d|6=%.2f|10=210|",
			v.Venue, 102+idx, now.Format("20060102-15:04:05.000"), clOrdID, execID, req.Symbol, sideTag, req.Qty, v.AllocatedQty, v.FillPrice, v.AllocatedQty, v.FillPrice)
		execReports = append(execReports, FIXMessage{
			Timestamp:    now.Format(time.RFC3339),
			MsgType:      "8",
			MsgTypeName:  "ExecutionReport (Fill)",
			ClOrdID:      clOrdID,
			Symbol:       req.Symbol,
			Side:         req.Side,
			OrderQty:     v.AllocatedQty,
			OrdType:      "LIMIT",
			Price:        v.FillPrice,
			TimeInForce:  "DAY",
			TargetCompID: v.Venue,
			RawFIXString: rawExec,
		})
	}

	avgFillPrice := ((float64(darkQty) * (req.LimitPrice - priceImprovementPerShare)) + (float64(req.Qty-darkQty) * req.LimitPrice)) / float64(req.Qty)

	resp := FIXRouteResponse{
		RouteID:               clOrdID,
		Symbol:                req.Symbol,
		TotalQty:              req.Qty,
		Side:                  req.Side,
		LimitPrice:            req.LimitPrice,
		AvgExecutionPrice:     avgFillPrice,
		TotalNetRebateDollars: totalNetRebate,
		TotalPriceImprovement: totalPriceImprovement,
		Venues:                venues,
		InboundFIX:            inboundMsg,
		ExecutionReports:      execReports,
	}

	fixLogsLock.Lock()
	fixLogsHistory = append([]FIXRouteResponse{resp}, fixLogsHistory...)
	if len(fixLogsHistory) > 30 {
		fixLogsHistory = fixLogsHistory[:30]
	}
	fixLogsLock.Unlock()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(resp)
}

func handleFixLogs(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}

	fixLogsLock.RLock()
	defer fixLogsLock.RUnlock()

	w.Header().Set("Content-Type", "application/json")
	if len(fixLogsHistory) == 0 {
		json.NewEncoder(w).Encode([]FIXRouteResponse{})
		return
	}
	json.NewEncoder(w).Encode(fixLogsHistory)
}
