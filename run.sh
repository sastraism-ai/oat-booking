#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$SCRIPT_DIR"
API_DIR="$ROOT_DIR/apps/api"
WEB_DIR="$ROOT_DIR/apps/web"
API_PORT=$(grep -E '^PORT=' "$API_DIR/.env" 2>/dev/null | tail -n 1 | cut -d'=' -f2 || true)
API_PORT="${API_PORT:-5002}"

cd "$ROOT_DIR"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required but not installed. Please install Docker Desktop."
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "Docker is not running. Please start Docker Desktop."
  exit 1
fi

if docker compose version >/dev/null 2>&1; then
  DOCKER_COMPOSE=(docker compose)
elif command -v docker-compose >/dev/null 2>&1; then
  DOCKER_COMPOSE=(docker-compose)
else
  echo "Docker Compose is required but was not found."
  exit 1
fi

if [ ! -f "$API_DIR/.env" ]; then
  cp "$API_DIR/.env.example" "$API_DIR/.env"
  echo "Created $API_DIR/.env from .env.example"
fi

if [ ! -f "$WEB_DIR/.env" ]; then
  cp "$WEB_DIR/.env.example" "$WEB_DIR/.env"
  echo "Created $WEB_DIR/.env from .env.example"
fi

while IFS= read -r line; do
  PID="$(echo "$line" | awk '{print $1}')"
  CMD="${line#"$PID"}"
  if [[ "$CMD" == *"$ROOT_DIR"* ]] && [[ "$CMD" == *"src/server.ts"* || "$CMD" == *"vite"* ]]; then
    echo "Stopping old project process $PID..."
    kill "$PID" || true
  fi
done < <(ps -ax -o pid=,command=)

sleep 1

echo "Starting infrastructure (Postgres + Redis)..."
"${DOCKER_COMPOSE[@]}" up -d

echo "Installing dependencies..."
npm install

echo "Setting up database..."
cd "$API_DIR"
npm run prisma:generate
npm run prisma:deploy
npm run prisma:seed

cd "$ROOT_DIR"

echo "Starting API and Web servers..."
( cd "$API_DIR" && npm run dev ) &
API_PID=$!
( cd "$WEB_DIR" && npm run dev ) &
WEB_PID=$!

trap "echo 'Stopping...'; kill $API_PID $WEB_PID; exit 0" SIGINT SIGTERM

wait $API_PID $WEB_PID
