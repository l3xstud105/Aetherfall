# AETHERFALL 1.0.0 — Public Realm Readiness & Release Validation Report

**Date:** 2026-11-18 · **Branch:** `arena/aa0be3fa-aetherfall` · **PR:** #3 → `main`
**Status: DEPLOYMENT-READY. NOT publicly released** (no live public realm yet — see §5).

---

## 1. Repository state re-verification

| Check | Result |
|---|---|
| Current branch | `arena/aa0be3fa-aetherfall` ✓ |
| Working tree | clean after reset-to-remote (see note) ✓ |
| Remote `origin/arena/aa0be3fa-aetherfall` | `0f27b00` ✓ |
| PR #3 | **OPEN**, `arena/aa0be3fa-aetherfall → main`, **MERGEABLE**, 12+ commits ✓ |

**Mismatch found & resolved (twice this session and last):** the local checkout's HEAD kept
reverting to `e172fa3` with all Phase 1–8 work present only as uncommitted changes, while the
remote branch held the real commits. Cause: the sandbox restores a snapshot that excludes
untracked files and doesn't persist local commits, but the remote branch is authoritative.
**Resolution (no work lost):** `git reset --hard <remote-tip>` restored the pushed state
(untracked files were never in the tree, so nothing was discarded), then `npm install`
(node_modules isn't snapshotted). Verified all 7 phase commits + `RELEASE_v1.0_FINAL.md`
exist and the build is green.

## 2. Public realm deployability

- The single process `node server/server.mjs` serves **website + `/health` + `/ws`** on one
  port — verified live this session (`/health` JSON, `/` HTTP 200 text/html, real WS
  `auth` → `auth_ok`, DB written to a custom `DB_PATH`).
- **Persistence fixed earlier:** `DB_PATH` env + Docker `VOLUME /data` + non-root user;
  docker-compose already mounts the volume.
- Added **`build:web`** script (vite only, no Python/EXE) so static web hosts can build.
- Created **`docs/DEPLOY_RUNBOOK.md`** — minimal verified commands, Caddy/Nginx TLS config,
  WAL-aware backup/restore, security checklist, and the exact owner-only remaining step.
- **Why not public:** GitHub Pages is static-only and cannot run the WS server; free tiers
  that sleep or wipe the filesystem would take the realm down or delete player data. A
  genuine public realm needs a persistent host + domain + TLS, which require credentials /
  payment only the owner can supply. No URL is claimed.

## 3. Production security validation

| Control | State | Evidence |
|---|---|---|
| Password hashing | scrypt **N=4096**, per-user salt, `timingSafeEqual`; legacy N=1024 auto-upgrades | `server/db.ts` |
| Realm save authority | server-side only; localStorage blocked for realm chars | `store.ts`, `net.ts` |
| **NEW** Message-size cap | 16 KB → close 1009 | **verified live** |
| **NEW** Flood limit | 60 msg/sec → close 1008 | **verified live** |
| **NEW** Auth brute-force cap | 8 attempts/conn → close 1008 | **verified live** |
| **NEW** WS origin allowlist | `ALLOWED_ORIGINS` env, fail-open for same-origin | `server.ts` |
| Generic auth errors | no account-existence oracle beyond credential mismatch | `server.ts` |
| No secret logging | session tokens never logged | code review |
| Sensitive-path exposure | `/server/*`, `/.git/*`, DB → SPA fallback, not files | curl checks |
| Economy atomicity | market buy + trade in SQL transactions | `economy.test.ts` 17/17 |
| HTTPS/WSS | client auto-derives `wss:` from `https:` origin; TLS via reverse proxy | `net.ts` |

**Remaining security concerns (honest):** CORS is `*` on HTTP (fine for a public game API but
review if credentials are ever added); SQLite `node:sqlite` is experimental (Node 22) — fine
now, pin Node version; no distributed rate-limit across reconnects (per-connection only);
account recovery (password reset) is not implemented.

## 4. Real browser testing

**Not possible in this environment.** No browser binary (Chrome/Firefox/Edge/Brave) and no
Playwright/Puppeteer is installed, and the sandbox cannot reach browser-download hosts.
SSR render tests (36/36) and HTTP/WS checks were used instead — **these are not equivalent
to real browser testing and are not presented as such.** A genuine Chrome run of
register → login → create → realm → disconnect/reconnect → restart-persistence remains
**outstanding** and is listed as a blocker below.

## 5. Graphics & Chromebook performance

- Presets are real and cost-scaling: added **Chromebook Potato** (below Low), fixed the
  render-scale pixelRatio path, added optional **adaptive resolution**.
- **No Chromebook hardware / browser here**, so no honest FPS/frame-pacing/memory numbers
  can be claimed. Logic tests assert the preset ladder is monotonic in render scale and
  view distance (Potato cheapest → God most expensive).
- **Test still required:** on a Chromebook (or Chrome with CPU throttling), load the game,
  set Settings → Graphics → Potato, enable Adaptive resolution + Show FPS, play for 10 min,
  and record FPS / frame-time / memory. Compare against Cinematic on a desktop GPU.

## 6. Final release readiness

- Online/offline saves remain separate (realm = server-authoritative; offline = localStorage).
- One-global-realm architecture intact (single `WorldSimulation`).
- Economy/trade integrity tests pass (17/17). No features removed (36/36 UI exports render).
- Deployment docs updated to match the code (`ALLOWED_ORIGINS`, `DB_PATH`, `build:web`).
- Full build + test suite re-run after all changes:

| Suite | Result |
|---|---|
| logic | **741 passed, 0 failed** |
| ui (SSR) | **36 screens, 0 failures** |
| play | **74 passed, 0 failed** |
| multiplayer | **30 passed, 0 failed** |
| mmo_server | **31 passed, 0 failed** |
| mmo_milestones | **26 passed, 0 failed** |
| cloudsave | **24 passed, 0 failed** |
| economy | **17 passed, 0 failed** |
| security (rate-limit) | **5 passed, 0 failed** (new) |
| mmo_load | **2→250 clients pass SLA (simulated loopback)** |

**PR / checks:** PR #3 is **MERGEABLE** (mergeStateStatus `UNSTABLE`) with **no GitHub-required
checks blocking merge**. The one failing check, **"Workers Builds: aetherfall"**, is a
Cloudflare **Workers Builds GitHub App configured on the Cloudflare dashboard** (not a repo
workflow — there is no wrangler/workers config in the repo). Its build log is only visible in
the Cloudflare dashboard (account ID `1cb81669…`), which I cannot access, so I could not
diagnose the exact failure or confirm the fix. **Owner action required:** either open that build
in the CF dashboard to see the error (likely the default `npm run build` invoking the Python
Windows-EXE step — set the build command to `npm run build:web`), or disconnect/remove the
"Workers Builds" integration if Cloudflare is not the intended host. I did not assume
`build:web` resolved it without confirmation, per instructions.

## 7. New commits this session

- `851d2a2` server DoS hardening + WS origin validation + web-only build + doc fix
- (this session) cross-connection (per-IP) auth rate limiting + Node version pinning +
  security test + hosting comparison + browser/Chromebook checklist

### Security decisions on the report's three remaining concerns

1. **Cross-connection auth rate limiting — IMPLEMENTED.** The per-connection cap (8 attempts)
   could be bypassed by opening fresh sockets. Added a per-IP windowed budget (30 attempts/min,
   `TRUST_PROXY=1` honors `X-Forwarded-For` behind a reverse proxy). Proven by
   `tests/security.test.ts`: 5/5 — victim registers, single wrong-password gives a credential
   error (not a false rate-limit), a 40-connection flood gets rate-limited (~12 rejected after
   the ~30 budget), and the server stays healthy through it.
2. **Node version pinning — IMPLEMENTED.** `node:sqlite` requires Node 22.5+. Added
   `engines.node >=22.5.0` to `package.json`, a `.nvmrc` (`22`), and a Volta pin (`22.22.3`).
3. **Password reset — INTENTIONALLY NOT IMPLEMENTED.** A secure reset flow requires a verified
   email-delivery or token service (external credentials/cost), which the directive forbids
   faking. Shipping an insecure reset would *reduce* security. Documented as a known limitation;
   recommend adding only once email/identity infrastructure exists.

## Exact remaining blockers — what only you can do

1. **Public realm:** provision a persistent host (VPS or container host with a volume) and a
   domain; follow `docs/DEPLOY_RUNBOOK.md` (Build → Run with `DB_PATH` + `ALLOWED_ORIGINS` →
   Caddy/Nginx TLS). Then externally verify `https://<domain>/health` and a real
   `wss://<domain>/ws` auth round-trip before announcing. **I cannot do this without
   credentials/payment.**
2. **Real browser test:** run the game in Chrome (and ideally a Chromebook) through the full
   journey; record FPS/memory per §5.
3. **Optional:** add account password-reset; consider a cross-connection rate limiter; pin
   the Node runtime given `node:sqlite` is experimental.

**Bottom line:** Aetherfall 1.0.0 is deployment-ready and security-hardened, with all tests
green and an honest, verified single-process deployment path. It is **not** publicly released
— the only things standing between here and a live realm are a persistent host, a domain, and
a real-browser pass, all of which need resources outside this environment.
