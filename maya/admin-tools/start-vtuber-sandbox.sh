#!/bin/bash
# Install uv if missing
if ! command -v uv &> /dev/null; then
    curl -LsSf https://astral.sh/uv/install.sh | sh
    export PATH="$HOME/.cargo/bin:$PATH"
fi

cd Open-LLM-VTuber

echo "Setting up Virtual Environment..."
uv venv

echo "Installing Dependencies..."
uv pip install -r requirements.txt

echo "Starting Server on port 8000..."
uv run run_server.py --port 8000
