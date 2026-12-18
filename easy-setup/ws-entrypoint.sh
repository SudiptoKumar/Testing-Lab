#!/bin/sh
# Keep ADB connected to the redroid container (internal network only).
set -eu
TARGET="${ADB_TARGET:-redroid:5555}"
(
  while true; do
    adb connect "$TARGET" >/dev/null 2>&1 || true
    sleep 10
  done
) &
cd /app
exec node index.js
