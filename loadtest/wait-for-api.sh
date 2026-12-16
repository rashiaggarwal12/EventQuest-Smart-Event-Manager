#!/usr/bin/env sh
# Waits until the API answers /health (default: up to 60 seconds).
URL="${1:-http://localhost:8080/health}"
TRIES="${2:-60}"
i=0
until curl -fsS "$URL" > /dev/null 2>&1; do
  i=$((i + 1))
  if [ "$i" -ge "$TRIES" ]; then
    echo "API did not become healthy at $URL"
    exit 1
  fi
  sleep 1
done
echo "API is up at $URL"
