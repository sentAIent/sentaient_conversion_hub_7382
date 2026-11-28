# Pyramid OS: Apex Operations Brain & App Mesh Router

**Pyramid** is the executive layer and cross-portfolio operations router of the SentAient ecosystem, located at:
`sentaient_conversion_hub_7382-Website/pyramid/`

Instead of building services from scratch, Pyramid orchestrates, funds, and delegates commercial workloads directly to SentAient's 9 portfolio applications.

---

## 1. Directory Structure

```
pyramid/
├── README.md                          # Documentation & operations guide
├── package.json                       # Subfolder package metadata
├── telemetry.json                     # Real-time P&L, treasury & mesh status
├── backend/                           # Python core, daemons & test suites
│   ├── pyramid/                       # Primary Python package
│   │   ├── allocator.py               # Dynamic capital allocator
│   │   ├── app_mesh.py                # 9-app ecosystem router & discovery
│   │   ├── coordinator.py             # Apex master orchestrator
│   │   ├── daemon.py                  # 24/7 background self-healing daemon
│   │   ├── dispute_defense.py         # Cryptographic SHA-256 manifests
│   │   ├── finance_bridge.py          # GAAP double-entry general ledger
│   │   ├── flywheel.py                # Multi-app cross-sell bundles ($0 CAC)
│   │   ├── orchestrator.py            # Process lifecycle supervisor
│   │   ├── server.py                  # Cloud-ready REST API router
│   │   ├── stripe_bridge.py           # Checkout sessions & webhook intake
│   │   ├── vertical_registry.py       # 10 built-ins + prompt auto-spawner
│   │   └── ...
│   ├── solvent/                       # Core library support
│   ├── tests/                         # Full regression test suites (71 tests)
│   ├── start_server.py                # REST server launcher (default :8085)
│   ├── run_first_dollar_rehearsal.py  # End-to-end commercial transaction test
│   ├── run_pyramid_apex.py            # Master CLI executive demo
│   └── requirements.txt               # Python dependencies
└── frontend/                          # React, Three.js & Mobile bridge
    └── src/
        ├── components/
        │   └── MayaExecutiveAvatar.jsx # Voice-activated concierge (Web Speech)
        ├── pages/
        │   ├── PyramidOrderPortal.jsx  # Multi-vertical client order portal
        │   └── WorldPyramid.jsx        # 3D Cyber-Pyramid with 9 mesh orbitals
        └── services/
            └── mobileBridge.js         # Capacitor biometrics & StoreKit 2
```

---

## 2. Connected Portfolio Applications

Pyramid delegates tasks across the following 9 workspace applications:

1. **Legal App** (`legaleagle/`): Contract redlining, NDA drafting, SOC2/GDPR auditing.
2. **Marketing App** (`autopilot/`): Remotion video rendering, SEO topic clusters, multi-channel syndication.
3. **Finance App** (`finance_app/`): Double-entry ledgers, expense categorization, 13-week cash-flow forecast.
4. **Quant App** (`lim_clone/` & `fantasy-quant/`): Contango ETF roll yield, tax-loss harvesting, factor risk.
5. **Sales Avatar & Concierge** (`public/maya/` & `icebreaker/`): Maya 3D conversational avatar & B2B concierge.
6. **Coding App** (`Agent Studio` & `solvent-agent`): AST syntax patches, isolated test harnesses.
7. **Analytics App** (`Analytics Hub` & `lightspeed/`): Attribution telemetry, customer LTV, real-time margins.
8. **Health & Wellness App** (`mindwave/` & `binaural-beats/`): Neuroacoustics, cymatics, wellness protocols.
9. **Cybersecurity App** (`sphinx/` & `firewall.py`): Zero-day vulnerability auditing, firewall sentry.

---

## 3. Quickstart Commands

### Run Full Test Suite
```bash
cd pyramid/backend
python3 -m unittest discover tests
```

### Run "First Dollar" Live Rehearsal
```bash
cd pyramid/backend
python3 run_first_dollar_rehearsal.py
```

### Start the REST API Daemon
```bash
cd pyramid/backend
python3 start_server.py --port 8085
```

### Access in Web Browser
* **Order Portal**: `http://localhost:5173/pyramid/order`
* **3D War Room Orbit**: `http://localhost:5173/` (select World Pyramid in 3D menu)
