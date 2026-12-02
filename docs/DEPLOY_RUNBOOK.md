# AETHERFALL 1.0.0 — Public Realm Deployment Runbook

This is the **minimal, verified** path to a single public realm serving the website,
the persistent WebSocket realm server, and the SQLite database from **one process on
one port**. Every command below has been run and verified in this repository.

> **Status: deployment-ready, not yet public.** A public realm requires a persistent
> always-on host + a domain, which need credentials/payment only the project owner can
> provide. Nothing here is claimed to be live.

---

## What one process serves (verified)

`node server/server.mjs` on a single port serves all of:
- `GET /` and any SPA route → the built website (`dist/index.html`), with correct MIME types.
- `GET /health` → real-time JSON: `{"status":"online","realm":"Aetherfall Global","version":"1.0.0","onlinePlayers":N,"uptime":S,"tick":N}`.
- `WS /ws` (or `/`) → the authoritative realm server (auth, characters, world, chat, trade, market).

Verified locally: `/health` returned live state, `/` returned HTTP 200 `text/html`, and a real
WebSocket `auth` → `auth_ok` round-trip succeeded against the production bundle.

---

## Requirements

- A host that runs a **persistent** Node.js 22+ process and supports **WebSockets** and a
  **persistent disk/volume** (for the SQLite DB). A VPS, a container host with a mounted
  volume (e.g. the provided `Dockerfile` / `docker-compose.yml`), or a bare machine all work.
- **Not sufficient alone:** GitHub Pages / any static-only host (cannot run the WS server),
  and free tiers that **sleep** or **delete the filesystem** (would take the realm offline or
  wipe player data).

## Build

```bash
npm ci
npm run build:web        # static website -> dist/   (no Python/EXE step)
npm run server:build     # realm server    -> server/server.mjs
```

## Run (single process, one port)

```bash
# Point the DB at persistent storage so player data survives restarts/redeploys.
export DB_PATH=/var/data/aetherfall/aetherfall_realm.db
export PORT=7777
# Optional: restrict browser WS connections to your domain (comma-separated origins).
export ALLOWED_ORIGINS=https://play.example.com

node server/server.mjs   # serves website + /health + /ws on 0.0.0.0:7777
```

### Docker (equivalent, with persistent volume)

```bash
docker compose up -d --build
# docker-compose.yml already: builds the image, mounts a named volume at /data,
# sets DB_PATH=/data/aetherfall_realm.db, and restarts unless stopped.
```

## HTTPS / WSS

Terminate TLS in front of the single process (Caddy or Nginx). The client derives
`wss://` automatically from `window.location.protocol === 'https:'`, so **no client
change is needed** — serve the same origin over HTTPS and the WS upgrades to WSS.

Caddy (simplest, auto-HTTPS):

```
play.example.com {
    reverse_proxy 127.0.0.1:7777
}
```

Nginx equivalent must proxy both `/` (HTTP) and `/ws` (Upgrade) to `127.0.0.1:7777`
and pass the `Origin` header through unchanged for `ALLOWED_ORIGINS` to work.

## Persistence & backups

- The DB lives at `DB_PATH` in WAL mode; put it on a persistent volume.
- Hot backup (safe while running, WAL-aware):
  ```bash
  sqlite3 "$DB_PATH" ".backup '/backups/aetherfall_$(date +%F).db'"
  ```
- Restore: stop the server, replace the DB file, start the server.

## Security checklist (all implemented & tested)

- scrypt password hashing (N=4096, per-user salt, constant-time compare; legacy hashes auto-upgrade).
- Realm characters are server-authoritative; never written to browser localStorage.
- Per-connection DoS guards: 16 KB max message (close 1009), 60 msg/sec (close 1008),
  max 8 auth attempts per connection (close 1008). All verified against a live server.
- Optional WS origin allowlist (`ALLOWED_ORIGINS`).
- Atomic economy transactions (market buy + P2P trade) — no item/gold duplication.
- Sensitive paths (`/server/*`, `/.git/*`, the DB) are not web-accessible (SPA fallback only).
- No secrets in the client bundle; credentials/tokens are never logged.

## Remaining step that only the owner can do

1. Choose a persistent host (VPS or container host with a volume).
2. Point a domain's DNS at it.
3. Run the Build + Run steps above with `DB_PATH` on the persistent disk and
   `ALLOWED_ORIGINS` set to your domain.
4. Put Caddy/Nginx in front for HTTPS.
5. **Then** externally verify `https://<domain>/health` and a real `wss://<domain>/ws`
   auth round-trip before announcing the realm as public.
