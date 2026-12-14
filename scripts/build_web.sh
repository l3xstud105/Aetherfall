#!/usr/bin/env bash
# Web production build for Aetherfall.
#
# Builds the static website (dist/index.html, single-file). Then builds the optional
# Windows desktop bundle via scripts/build_exe.py ONLY when Python 3 is available and the
# desktop step hasn't been explicitly disabled (SKIP_DESKTOP_EXE=1).
#
# This lets the SAME `npm run build` command succeed in two environments:
#   - GitHub Actions release (ubuntu + python3): website + .exe/.zip artifacts.
#   - Cloudflare Pages / web hosts (no Python): website only, without failing.
# Use `npm run build:web` to force the website-only build explicitly.
set -e

npx vite build

# SPA fallback for static hosts without _redirects support (GitHub Pages serves
# 404.html for unknown routes; the app reads the path and renders /play etc.).
# build_exe.py also does this when the desktop bundle runs — harmless duplicate.
cp dist/index.html dist/404.html

if [ "$SKIP_DESKTOP_EXE" = "1" ]; then
  echo "[build] SKIP_DESKTOP_EXE=1 — skipping Windows desktop bundle."
  exit 0
fi

if command -v python3 >/dev/null 2>&1; then
  python3 scripts/build_exe.py
else
  echo "[build] python3 not found — skipping Windows desktop bundle (web-only build)."
fi
