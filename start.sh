#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js is not installed. Download it from https://nodejs.org/"
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "[1/2] Installing dependencies..."
  npm install
else
  echo "[1/2] Dependencies already installed."
fi

echo "[2/2] Starting CAESAR FURNITURE..."
( sleep 4; if command -v xdg-open >/dev/null 2>&1; then xdg-open "http://localhost:3000"; fi ) &
npm run dev -- --hostname 0.0.0.0 --port 3000
