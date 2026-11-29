# Contango Quant — Institutional Algorithmic Trading, Futures Curve & Quant Suite

Contango Quant is a bare-metal, edge-first quantitative trading and market-microstructure platform combining Bloomberg/Koyfin-grade macro & futures curves, TradingView charting, Composer-style AI Natural-Language-to-Strategy AST compilation, and Aladdin-grade Parametric & Monte-Carlo Value-at-Risk (VaR) with automated kill-switch circuit breakers.

## Architecture (Zero-Docker Bare-Metal Runtime)
- **`frontend/`**: React 18 + Vite + Capacitor 8 (iOS & Android native wrappers), PWA offline Service Worker, multi-locale i18n/RTL (`en`, `es`, `ar`, `he`, `ja`, `zh`), and `React.lazy` code splitting.
- **`backend_python/`**: FastAPI quantitative analytics engine (50+ institutional engines: SVI 3D Vol Surface, GEX, VPIN Toxicity, L3 Replay, Earnings & FOMC Transcript Tone Divergence, Multi-Provider AI Router with Static Prefix Prompt Caching & Guardrails).
- **`backend_go/`**: Low-latency OMS, FIX 4.4 Router, Alpaca broker execution, SHA-256 WORM Audit Ledger, Verified Copy-Trading, Research Snapshots, Sign in with Apple, GDPR Export, and Account Deletion.
- **`supabase/migrations/`**: PostgreSQL relational schema, B-tree indexes, foreign keys, and strict Row-Level Security (RLS) tenant isolation.

## Quick Start (Bare-Metal)
```bash
./start_all.sh
```

## Verification & Compliance Gates
```bash
cd frontend && npm run test:unit && npm run build
cd backend_go && go vet ./... && go test -race ./...
python3 -m py_compile backend_python/*.py
node scripts/adversarial-review-rig.mjs
node scripts/policy-radar.mjs
```
