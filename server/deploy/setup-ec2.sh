#!/usr/bin/env bash
set -euo pipefail

echo "=== Mingle Backend EC2 Setup (Ubuntu 24.04/26.04) ==="
sudo apt-get update -y
sudo apt-get install -y curl git nginx postgresql postgresql-contrib redis-server certbot python3-certbot-nginx

# Install Node.js 22 LTS
if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

# Install PM2 globally
sudo npm install -g pm2

# Enable PostgreSQL & Redis
sudo systemctl enable --now postgresql redis-server

# Configure Nginx
sudo cp /var/www/mingle-api/deploy/nginx-mingle.conf /etc/nginx/sites-available/mingle-api
sudo ln -sf /etc/nginx/sites-available/mingle-api /etc/nginx/sites-enabled/mingle-api
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx

echo "=== Base services installed. Next: configure /var/www/mingle-api/.env, run prisma db push + seed, and start PM2 ==="
