#!/usr/bin/env python3
"""
Pyramid OS Server Daemon Launcher
================================
Starts the Pyramid REST API and App Mesh Router on port 8085 (or CLI argument).
"""

import os
import sys
import argparse
from http.server import HTTPServer
from pathlib import Path

CURRENT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(CURRENT_DIR))

from solvent.treasury import Treasury
from solvent.pyramid.coordinator import PyramidApexCoordinator
from solvent.pyramid.server import PyramidApiRouter, create_pyramid_http_handler


def main():
    default_port = int(os.getenv("PORT", "8085"))
    parser = argparse.ArgumentParser(description="Start Pyramid Autonomous Operations Server")
    parser.add_argument("--port", type=int, default=default_port, help="HTTP server port (default: 8085 or $PORT)")
    parser.add_argument("--host", type=str, default="0.0.0.0", help="HTTP server host (default: 0.0.0.0)")
    args = parser.parse_args()

    db_path = CURRENT_DIR / "pyramid_production_treasury.db"
    treasury = Treasury(path=db_path)
    coordinator = PyramidApexCoordinator(treasury=treasury)
    router = PyramidApiRouter(coordinator=coordinator)
    handler_class = create_pyramid_http_handler(router)

    server = HTTPServer((args.host, args.port), handler_class)
    print("=" * 60)
    print(f"  PYRAMID APEX OPERATIONS DAEMON RUNNING")
    print(f"  Address: http://{args.host}:{args.port}")
    print(f"  Health:  http://{args.host}:{args.port}/health")
    print(f"  Mesh:    http://{args.host}:{args.port}/api/mesh/status")
    print(f"  Bundles: http://{args.host}:{args.port}/api/flywheel/bundles")
    print("=" * 60)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nPyramid server terminated gracefully.")


if __name__ == "__main__":
    main()
