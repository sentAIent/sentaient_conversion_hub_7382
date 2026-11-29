# SPHINX Tactical OS — Bare-Metal Edge-First Runtime (Zero-Docker Standard)

SPHINX is engineered for bare-metal, air-gapped, and tactical edge environments with zero containerization overhead. 

## Key Architecture
- **Zero-Docker Requirement**: All engines execute directly via native V8/Node.js or compiled Rust/Go binaries.
- **Microsecond Latency**: Direct hardware access to SDRs (RTL-SDR, HackRF), serial GPS (NMEA-0183), and local WebGL GPU pipelines.
- **Edge Deployment**:
  ```bash
  ./scripts/bare_metal_edge_daemon.sh
  ```
