#!/bin/sh
# Builds the frontend for production and publishes it to the web server folder.
# Stops at the first command that fails. Run it from anywhere: it works from the repository root.
set -eux

cd "$(dirname "$0")/.."

npm ci
npm run build --workspace=shared
VITE_SERVER_URL=https://volleyioapi.pedrovidaldev.com.br npm run build --workspace=frontend
sudo rsync -a --delete frontend/dist/ /var/www/volleyio/
