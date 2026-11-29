package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"sync"
	"time"
)

// ResearchSnapshot represents an immutable, SHA-256 sealed quant research brief.
type ResearchSnapshot struct {
	SnapshotID    string                 `json:"snapshot_id"`
	SHA256Hash    string                 `json:"sha256_hash"`
	Title         string                 `json:"title"`
	Author        string                 `json:"author"`
	Symbol        string                 `json:"symbol"`
	EngineID      string                 `json:"engine_id"`
	Parameters    map[string]interface{} `json:"parameters"`
	NotesMarkdown string                 `json:"notes_markdown"`
	CreatedAt     string                 `json:"created_at"`
}

var (
	snapshotMu    sync.RWMutex
	snapshotStore = []ResearchSnapshot{}
)

func init() {
	// Seed one initial reproducible institutional brief
	seed := createSealedSnapshot(
		"NVDA Q3 Earnings IV-Crush & Transcript Divergence",
		"Quant Desk PM",
		"NVDA",
		"transcript_tone",
		map[string]interface{}{"prepared_score": 0.84, "qa_score": 0.54, "implied_move_pct": 7.8},
		"Prepared remarks showed strong Blackwell conviction (+0.84), while Q&A supply-timing hedging created -0.30 divergence. Recommended Call Calendar Spread.",
	)
	snapshotStore = append(snapshotStore, seed)
}

func getSnapshotStorePath() string {
	if p := os.Getenv("SNAPSHOT_STORE_PATH"); p != "" {
		return p
	}
	return "research_snapshots.json"
}

func createSealedSnapshot(title, author, symbol, engineID string, params map[string]interface{}, notes string) ResearchSnapshot {
	now := time.Now().UTC().Format(time.RFC3339)
	canonical := fmt.Sprintf("%s|%s|%s|%s|%v|%s|%s", title, author, symbol, engineID, params, notes, now)
	sum := sha256.Sum256([]byte(canonical))
	hashHex := hex.EncodeToString(sum[:])

	return ResearchSnapshot{
		SnapshotID:    "SNAP-" + hashHex[:10],
		SHA256Hash:    hashHex,
		Title:         title,
		Author:        author,
		Symbol:        symbol,
		EngineID:      engineID,
		Parameters:    params,
		NotesMarkdown: notes,
		CreatedAt:     now,
	}
}

func handleResearchSnapshots(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	switch r.Method {
	case http.MethodGet:
		id := r.URL.Query().Get("id")
		snapshotMu.RLock()
		defer snapshotMu.RUnlock()
		if id != "" {
			for _, s := range snapshotStore {
				if s.SnapshotID == id {
					json.NewEncoder(w).Encode(s)
					return
				}
			}
			http.Error(w, `{"error":"snapshot not found"}`, http.StatusNotFound)
			return
		}
		// Return newest first
		reversed := make([]ResearchSnapshot, len(snapshotStore))
		for i, s := range snapshotStore {
			reversed[len(snapshotStore)-1-i] = s
		}
		json.NewEncoder(w).Encode(map[string]interface{}{
			"count":     len(reversed),
			"snapshots": reversed,
		})

	case http.MethodPost:
		var req struct {
			Title         string                 `json:"title"`
			Author        string                 `json:"author"`
			Symbol        string                 `json:"symbol"`
			EngineID      string                 `json:"engine_id"`
			Parameters    map[string]interface{} `json:"parameters"`
			NotesMarkdown string                 `json:"notes_markdown"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"invalid JSON payload"}`, http.StatusBadRequest)
			return
		}
		if req.Title == "" {
			req.Title = "Untitled Quant Snapshot"
		}
		if req.Author == "" {
			req.Author = "Quant Analyst"
		}
		if req.Symbol == "" {
			req.Symbol = "SPY"
		}
		if req.EngineID == "" {
			req.EngineID = "terminal"
		}

		snap := createSealedSnapshot(req.Title, req.Author, req.Symbol, req.EngineID, req.Parameters, req.NotesMarkdown)

		snapshotMu.Lock()
		snapshotStore = append(snapshotStore, snap)
		if data, err := json.MarshalIndent(snapshotStore, "", "  "); err == nil {
			_ = os.WriteFile(getSnapshotStorePath(), data, 0644)
		}
		snapshotMu.Unlock()

		w.WriteHeader(http.StatusCreated)
		json.NewEncoder(w).Encode(snap)

	default:
		http.Error(w, `{"error":"method not allowed"}`, http.StatusMethodNotAllowed)
	}
}
