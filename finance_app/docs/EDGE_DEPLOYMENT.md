# Liquid Sovereign Edge-First Deployment Architecture
**Architecture Target:** Bare-Metal & Cloudflare / Vercel Edge Runtime (Zero-Docker Container Dependency)

## 1. Zero-Docker Production Rationale
In accordance with 2026+ cloud cost efficiency and ultra-low cold-start requirements (<15ms), Liquid is engineered to run directly on serverless V8 edge isolates without Docker virtualization overhead:
- **No Heavy Container Footprint:** Zero memory bloat from guest operating system layers.
- **Micro-Cold Starts:** Route handlers boot in <10ms via V8 isolate sandboxes.
- **Static Edge Asset Caching:** All Next.js static pages (`48/48`) are cached globally at Cloudflare/Vercel edge points of presence.

## 2. Serverless Runtime Matrix

| Route | Execution Target | Cold Start |
|---|---|---|
| `/` (Overview) | Static Edge Cache | 0ms |
| `/accounting-pro` | Static Edge Cache | 0ms |
| `/tax-prep` | Static Edge Cache | 0ms |
| `/trust` | Static Edge Cache | 0ms |
| `/api/chat` | V8 Edge Runtime (Streaming SSE) | <15ms |
| `/api/ledger` | Node.js Serverless Function | <50ms |
| `/api/ai-report` | V8 Edge Runtime | <10ms |

## 3. Local Build & Edge Verification
```bash
# Verify zero-container clean production build
npm run build

# Synchronize distribution bundle to bare-metal edge directory
node scripts/sync_liquid_dist.js
```
