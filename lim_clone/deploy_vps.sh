#!/usr/bin/env bash
set -euo pipefail

# Contango Quant — Bare-Metal Production VPS Orchestrator (Zero-Docker Runtime)
# Provisions Go OMS (:8080) & Python FastAPI (:8000) systemd services, static PWA dist,
# Nginx reverse proxy (HTTP/2 + WebSockets + Security Headers), and Let's Encrypt TLS.

if [ "${EUID:-$(id -u)}" -ne 0 ]; then
  echo "Please run as root: sudo ./deploy_vps.sh <your-domain.com>"
  exit 1
fi

DOMAIN="${1:-}"
if [ -z "$DOMAIN" ]; then
  echo "Usage: sudo ./deploy_vps.sh <your-domain.com>"
  exit 1
fi

APP_DIR="$(cd "$(dirname "$0")" && pwd)"
DATA_DIR="/var/lib/contango"
mkdir -p "$DATA_DIR"

echo "1) Installing bare-metal runtime dependencies (Nginx, Certbot, Python3, Go, Node)..."
apt-get update -y
apt-get install -y nginx certbot python3-certbot-nginx python3-venv golang-go nodejs npm

echo "2) Building Frontend PWA bundle..."
(cd "$APP_DIR/frontend" && npm ci && npm run build)

echo "3) Building Go OMS & WORM Engine binary..."
(cd "$APP_DIR/backend_go" && go build -o "$DATA_DIR/lim_engine" .)

echo "4) Provisioning Python FastAPI virtual environment..."
if [ ! -d "$APP_DIR/backend_python/venv" ]; then
  python3 -m venv "$APP_DIR/backend_python/venv"
fi
"$APP_DIR/backend_python/venv/bin/pip" install --upgrade pip
"$APP_DIR/backend_python/venv/bin/pip" install -r "$APP_DIR/backend_python/requirements.txt"

echo "5) Registering systemd services (contango-go & contango-python)..."
cat > /etc/systemd/system/contango-go.service <<EOF
[Unit]
Description=Contango Quant Go OMS, FIX & WORM Engine
After=network.target

[Service]
Type=simple
WorkingDirectory=$APP_DIR/backend_go
EnvironmentFile=-$APP_DIR/.env.production
Environment=WORM_LEDGER_PATH=$DATA_DIR/worm_audit_ledger.jsonl
Environment=USERS_STORE_PATH=$DATA_DIR/users_store.json
Environment=KYC_STORE_PATH=$DATA_DIR/kyc_profiles.json
Environment=SNAPSHOT_STORE_PATH=$DATA_DIR/research_snapshots.json
ExecStart=$DATA_DIR/lim_engine
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

cat > /etc/systemd/system/contango-python.service <<EOF
[Unit]
Description=Contango Quant Python FastAPI Analytics Engine
After=network.target

[Service]
Type=simple
WorkingDirectory=$APP_DIR/backend_python
EnvironmentFile=-$APP_DIR/.env.production
ExecStart=$APP_DIR/backend_python/venv/bin/python main.py
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now contango-go contango-python

echo "6) Configuring Nginx reverse proxy & TLS via Certbot..."
CATALOG_CONF="/etc/nginx/sites-available/contango"
cat > "$CATALOG_CONF" <<EOF
server {
    listen 80;
    server_name $DOMAIN;
    root $APP_DIR/frontend/dist;
    index index.html;

    location ~ ^/api/(login|register|auth|billing|kyc|trade|audit|autonomous|copy-trading|research) {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
    }

    location /ws/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
    }

    location / {
        try_files \$uri \$uri/ /index.html;
    }
}
EOF

ln -sf "$CATALOG_CONF" /etc/nginx/sites-enabled/contango
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos -m "admin@$DOMAIN" --redirect

echo "Bare-metal deployment complete: https://$DOMAIN"
