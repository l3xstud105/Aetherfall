# AETHERFALL 1.0.0 — Public Realm Deployment Runbook

This is the **minimal, verified** path to a single public realm serving the website,
the persistent WebSocket realm server, and the SQLite database from **one process on
one port**. Every command below has been run and verified in this repository.

> **Status: deployment-ready, not yet public.** A public realm requires a persistent
> always-on host + a domain, which need credentials/payment only the project owner can
> provide. Nothing here is claimed to be live.

---

---

## Cloudflare Pages — static website settings (set these in the Cloudflare dashboard)

The repo is configured so the website builds with **no Python and Node 22**. In the Cloudflare
Pages project (**Workers & Pages → your Pages project → Settings → Builds & deployments**), use:

| Setting | Value |
|---|---|
| **Build command** | `npm run build` |
| **Build output directory** | `dist` |
| **Root directory** | *(leave empty — repo root)* |
| **Node version** | `.node-version` in repo pins **22** (or set env `NODE_VERSION=22`) |

Notes:
- `npm run build` now runs `scripts/build_web.sh`: it builds `dist/index.html` with Vite, then
  builds the optional Windows desktop bundle **only if `python3` exists**. On Cloudflare's image
  (no Python) it skips that step and still succeeds. Set env `SKIP_DESKTOP_EXE=1` to force
  web-only explicitly. Use `npm run build:web` if you prefer a guaranteed web-only command.
- This repo's website is a **single-file** build (`dist/index.html` ≈ 1.4 MB inlined). The output
  directory just needs to contain that file — no extra routing config is required for the site
  itself (it's a single-page portal).
- The **realm WebSocket server cannot run on Pages** (static only) — see the rest of this doc for
  the realm host. Pages can host the website; the realm must be hosted separately (Step 3+ in
  `docs/LAUNCH_CHECKLIST.md`).

> I could not see the Cloudflare build log (it lives in your dashboard), so the exact original
> error is unconfirmed. The most likely cause — the old `npm run build` requiring Python and/or an
> old default Node — is addressed by the two changes above. If the build still fails after applying
> these settings, paste the Cloudflare build log error and I'll fix the specific cause.

## Cloudflare Workers — actual website deployment (aetherfall.lexieous.workers.dev)

The live website deploys via **Cloudflare Workers Builds** (`npx wrangler deploy` driven from the
dashboard GitHub integration), NOT Pages. Wrangler auto-detects Vite, builds with
`npm run build:web`, and generates `wrangler.jsonc` with:

```json
"assets": { "not_found_handling": "single-page-application" }
```

That setting is what serves `index.html` for client-side routes like `/play` on refresh/direct
navigation — **no `_redirects` file is needed on Workers, and one must NOT be added**: Workers
rejects a catch-all `/* → /index.html` rule as an infinite loop (API error code 100324) because
`/index.html` is itself a static asset. (That rule is a Pages-only convention; we removed it.)
GitHub Pages SPA fallback is handled separately by `dist/404.html` (emitted by `build_web.sh`).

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

### Hosting options that genuinely fit (researched 2026; verify current terms before committing)

| Provider | Fits? | Why / limits (sourced) |
|---|---|---|
| **Fly.io** | ✅ Recommended | Persistent volumes ($0.15/GB/mo), always-on Machines, WebSockets. **Verified pricing** (fly.io/docs/about/pricing, Nov 2026): smallest always-on `shared-cpu-1x` 256 MB Machine = **$2.19/mo**; 512 MB = $3.69/mo; 1 GB = $6.70/mo. Personal-org Free plan = **$5 of usage credit/month** (card on file), so a 256 MB realm with a small volume can run **within the free credit**. Use `fly deploy --ha=false` (1 Machine). First 10 GB volume snapshots free/mo. |
| **Hetzner / DigitalOcean VPS** | ✅ Simple alternative | ~$5–14/mo always-on VM with real disk — run the Docker compose stack directly. Most predictable; you manage the OS. (paid; approximate, unverified) |
| **Render free web service** | ❌ Not for a persistent realm | Free web services **spin down after ~15 min idle**, and the **ephemeral filesystem loses SQLite data on every redeploy/restart/spin-down**; free tier **cannot attach a persistent disk**. Fine for a demo, **not** a durable realm. [render.com/docs/free] |
| **Render paid** | ✅ | ~$8/mo web service **with a persistent disk** keeps SQLite durable. (approximate) |
| **Railway** | ⚠️ Limited | 30-day trial ($5 credit, no card); after trial ~$1/month credit — too little for always-on. |
| **Cloudflare Workers/Pages** | ❌ for this server | Serverless invocation model (per-request CPU ms) does not run a stateful 20 Hz game loop or hold a SQLite file as designed. (Also: a "Workers Builds" check for this repo is configured on the CF dashboard and currently failing — see §Security/PR notes.) |

> Plan limits and pricing change — **verify the current terms on the provider's site before
> deploying.** Sources: Fly.io pricing docs (fly.io/docs/about/pricing) and Render free-tier
> docs, read Nov 2026. Fly.io Machine/volume figures are quoted directly; VPS and Render paid
> figures are approximate and unverified at time of writing.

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
# Set when running behind a reverse proxy (Caddy/Nginx) so per-IP rate limiting sees the
# real client IP from X-Forwarded-For instead of the proxy's address.
export TRUST_PROXY=1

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
