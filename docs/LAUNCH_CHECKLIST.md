# AETHERFALL 1.0.0 — Launch Checklist (Owner Steps, In Order)

This is the exact sequence to take Aetherfall from "deployment-ready" to "publicly live."
Each step says **where to go**, **what you need**, **what success looks like**, and
**what to do if it fails**. You will not be asked to paste any password, token, or secret
into chat — enter those only into your hosting provider's own dashboard or your server's
environment settings.

Current verified state: branch `arena/aa0be3fa-aetherfall`, **PR #3 OPEN → `main`,
mergeable**, all tests green, build green. The game is **not yet deployed or public.**

---

## Step 1 — Resolve the failing Cloudflare check (if still relevant)

- **Where:** Log in to the Cloudflare dashboard → Workers & Pages → the `aetherfall`
  service → the latest failed build.
- **What you need:** Just to look at the build log (you'll need your Cloudflare login).
- **What's happening:** A Cloudflare "Workers Builds" integration is connected to this repo
  and its build is failing. **Important:** Aetherfall's realm server is a stateful 20 Hz
  game loop holding a SQLite file — it **cannot** run as a Cloudflare Worker (serverless).
  So this check is almost certainly **not needed** for launch.
- **Success looks like:** Either (a) you disconnect/remove the Cloudflare Workers Builds
  integration (recommended, since CF Workers isn't the host), and the red ✖ disappears from
  PR #3; or (b) if you intentionally want Cloudflare to host only the **static website**,
  set its build command to `npm run build:web` and output dir to `dist`, and the build passes.
- **If it fails / you're unsure:** It's safe to ignore this check for launch — it does not
  block merging PR #3 and it isn't the realm host. Move on to Step 2.

## Step 2 — Review and merge PR #3

- **Where:** GitHub → the Aetherfall repository → Pull requests → **PR #3**.
- **What you need:** Your GitHub login. Read the change summary (`RELEASE_READINESS_FINAL.md`
  describes everything in it).
- **Success looks like:** PR #3 shows "Merged" and `main` now contains all the work
  (UI redesign, security hardening, atomic economy, cloud-save verification, tests, docs).
- **If it fails:** If GitHub reports a merge conflict, stop and tell me — I'll resolve it.
  Do not force anything.

## Step 3 — Choose and configure a persistent host

- **Where:** Pick a host (see "Honest hosting decision" below). Simplest viable:
  **Fly.io** (free-with-card tier) or a small **VPS** (Hetzner/DigitalOcean).
- **What you need:** An account with that provider. For Fly.io, a card on file (free tier
  is usage-capped at $5/mo). For a VPS, a small monthly fee.
- **The host must provide:** a persistent (always-on) process, WebSocket support, a durable
  disk/volume for the database, and the ability to set environment variables.
- **Success looks like:** You have a running server/container you can deploy to.
- **If it fails:** If the host sleeps when idle or offers no persistent disk (e.g. Render's
  free web service), it is **not** suitable for a permanent realm — choose a different option.

## Step 4 — Configure domain, HTTPS/WSS, environment, and durable storage

- **Where:** Your DNS provider (for the domain) and your host's config.
- **What you need:** A domain name (e.g. `play.yourdomain.com`). Point its DNS at the host.
  Put **Caddy** (easiest — automatic HTTPS) or Nginx in front of the app for TLS.
- **Set these environment variables** (in your host's settings, not in chat):
  - `DB_PATH` → a path on the **persistent volume** (e.g. `/data/aetherfall_realm.db`)
  - `PORT` → `7777`
  - `ALLOWED_ORIGINS` → your `https://` domain
  - `TRUST_PROXY` → `1` (because Caddy/Nginx is in front)
- **HTTPS/WSS:** The game automatically uses secure `wss://` when the page is served over
  `https://` — no code change needed. Caddy handles the certificate automatically.
- **Success looks like:** `https://yourdomain.com` loads the site over HTTPS with a valid
  certificate, and the database file persists across a restart.
- **If it fails:** Certificate errors usually mean DNS hasn't finished pointing at the host —
  wait a few minutes and retry. See `docs/DEPLOY_RUNBOOK.md` for the exact Caddy config.

## Step 5 — Deploy and verify externally

- **Where:** From your machine or CI, deploy to the host (the runbook has copy-paste commands,
  including a one-command `docker compose up -d --build` path).
- **Verify in this order:**
  1. Open `https://yourdomain.com/health` → you should see JSON with `"status":"online"`.
  2. Open `https://yourdomain.com` → the website loads.
  3. Register a new account in the browser → it succeeds.
  4. Enter the Global Realm → you connect over secure WSS and spawn into the world.
  5. **Restart the server**, log back in → your character's position, gold, and progress are
     still there (this proves durable storage works).
- **Success looks like:** All five checks pass from a device that is **not** the server.
- **If it fails:** Check the server logs for the failing step. If `/health` fails, the app
  isn't running; if the site loads but the realm won't connect, WSS/TLS or `ALLOWED_ORIGINS`
  is misconfigured (Step 4).

## Step 6 — Complete the Chrome / Chromebook test

- **Where:** Follow **`docs/BROWSER_TEST_CHECKLIST.md`** in Chrome and ideally on a Chromebook.
- **What you need:** A Chrome browser; a Chromebook for the low-end check.
- **Success looks like:** The checklist's sections A–G pass, and you've recorded FPS/memory
  for the **Potato** and **Cinematic** presets (with adaptive resolution on).
- **If it fails:** Note the failing step, any console errors, and the device — report them
  back and I'll fix them.

## Step 7 — Confirm backups and a tested restore before inviting players

- **Where:** On the host (the runbook's backup section has the exact command).
- **What you need:** A backup location (the runbook shows a safe SQLite `.backup` command).
- **Success looks like:** You've taken a backup **and actually restored it once** on a test
  copy to confirm it works — a backup you haven't restored isn't a backup.
- **If it fails:** Don't invite players until a restore has been verified.

---

### After all 7 steps pass
Then — and only then — Aetherfall is genuinely live and you can share the URL. Until Step 5
passes externally, do not announce it as public.
