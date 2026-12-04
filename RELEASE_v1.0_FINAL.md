# AETHERFALL 1.0.0 — Final Verification & Release Report (Phases 1–8)

**Date:** 2026-11-18 · **Branch:** `arena/aa0be3fa-aetherfall` (PR #3 → `main`, OPEN)
**Title preserved:** AETHERFALL 1.0.0 — A Tale of Broken Skies. World, lore, classes, gameplay, MMO architecture, auth, website, and offline campaign all preserved.

---

## Phase 1 — In-Game UI Elevation

Every in-game interface was migrated onto a unified medieval-fantasy design system ("Gilded Ink"). Presentation-only; no gameplay handlers (`net.*`, `api.*`, store mutations) altered.

- **Design system (`src/index.css`):** refined gold/bronze/ink/vitals tokens; gilded window chrome with corner brackets (`.win`) and ornamental header rules; flatter deliberate buttons incl. `.btn.primary`/`.btn.realm`; slimmer engraved bars + slim XP track; underline tabs; refined slots/chips/inputs/toggles/sliders; themed tooltips/toasts/chat; `.empty` states, `.divider-orn`, `.stat-row`, `.menu-panel`/`.menu-btn`, `.player-frame`/`.boss-frame`/`.quest-tracker`/`.party-frame`; restrained glow.
- **Screens elevated:** HUD (vitals frame w/ level badge, ready-state hotbar, boss/world-event frames, themed chat replacing off-theme blue, minimap frame, death/confirm/pause), MainMenu + realm-connect window, character Creator (3-pane + live 3D preview), Settings tabs, Intro/Ending, Dialogue (faction accent bar), Shop, Storage, Stable, Housing, Multiplayer (realm status, friends, party, LFG, marketplace browse/sell/listings, Inspect, Trade), Codex (9 tabs), loading screen.
- All off-theme slate/blue utility colors migrated to design tokens. All export names/signatures preserved. **36/36 UI SSR screens render with 0 failures.**

## Phase 2 — Account & Cloud Saves

- **Auth hardening (`server/db.ts`):** scrypt cost N=1024 → **N=4096** (per-user 16-byte salts, `timingSafeEqual`). Legacy N=1024 hashes verified and transparently re-hashed on login; legacy passwordless accounts bind a credential on first login. (N=16384 was tested and reverted — it stalled mass concurrent logins; N=4096 is the verified sweet spot, load-tested to 250 clients.)
- **Save-authority fix (`src/game/store.ts`, `src/game/net.ts`):** `saveGame()` refuses to write localStorage while `S.realm` is set. Online/realm characters are persisted authoritatively server-side (SQLite); offline campaign slots are fully separate.
- **New `tests/cloudsave.test.ts`** (wired into `run.sh`): the required **11-step lifecycle against a real server with an actual restart** — register → logout → login (incl. wrong-password rejection) → create char → select/enter realm → progress (move/guild/house/chat) → abrupt disconnect → **server restart** → login → load → verify every persisted field (position, yaw, identity, guild, gold, appearance, level, xp, skills, inventory, equipment, reputation, quests) with an independent SQLite cross-check. **24/24 pass.**

## Phase 3 — Complete Player Journey

- **Session recovery (`src/game/net.ts`):** auto-reconnect on unintentional realm drops with exponential backoff (1s→2s→4s→8s, ≤5 attempts), restoring the same account + character via the authoritative server. `intentionalClose` prevents reconnect loops on quit. `S.realm` cleared on drop.
- **Feedback fixes (`net.ts`, `Menus.tsx`):** `auth_err` (e.g. wrong password) was previously dropped silently — a dead end. Now surfaced as a visible error + toast, and the realm-connect window shows live connecting/error status with an offline-play fallback.

## Phase 4 — Verify the One Global Realm

- **Realm unity confirmed:** `server.ts` instantiates **one** `WorldSimulation`; all players share a single map (`world.players`). No per-player permanent worlds. Dungeons/interiors are temporary instances keyed by id, not selectable realms.
- **Economy atomicity — real bug found & fixed:** `buyMarketListing` performed gold deduction, item grant, and status flip as separate statements with **no transaction** — a crash or concurrent buyer could duplicate items or lose gold. Now wrapped in `BEGIN IMMEDIATE` via a new `db.transaction(fn)` helper; concurrent buyers serialize and exactly one wins. P2P trade completion (both character writes + audit log) now commits atomically too.
- **New `tests/economy.test.ts`** (real DB layer): double-buy race → exactly one winner / loser rejected; exact gold movement; gold conserved; item escrowed at list time, granted once, never duplicated; insufficient-funds rejected with zero side effects; cancel returns escrow once; replayed buy of a sold listing rejected. **17/17 pass.**
- Multi-client visibility, movement validation (anti-teleport), party, and trade already covered by `mmo_server`/`mmo_milestones` (real WS clients).

## Phase 5 — Graphics & Performance

- **Chromebook Potato preset added (`data.ts`):** the directive required it but it never existed (tests hardcoded six presets). New true lowest tier below Low: 0.5× render scale, no shadows, near-empty vegetation, shortest view distance.
- **Real render-scale cost (`fx.ts`):** replaced contradictory pixelRatio lines with a single clear expression — deviceRatio (≤2×) × preset scale, floored at 0.5. Lower presets genuinely render fewer pixels; God supersamples ≤1.5×.
- **Adaptive resolution (`game.ts`, `store.ts`, `Menus.tsx`):** optional `adaptiveRes` (default on). Every 2s, if sustained FPS < 42 the runtime render scale steps down (0.55 floor) to stabilize pacing, stepping back up toward the saved preset when FPS > 56. Runtime-only; never mutates the saved preset. Exposed in Settings → Graphics.
- **Tests (`logic.test.ts`):** monotonic render-scale/view-distance ordering across the ladder; Potato cheapest / God most expensive. **741 logic tests pass.**

## Phase 6 — Comprehensive Testing

| Suite | Result |
|---|---|
| logic | **741 passed, 0 failed** (incl. 4 new preset-cost assertions) |
| ui (SSR) | **36 screens rendered, 0 failures** |
| play | **74 passed, 0 failed** |
| multiplayer | **30 passed, 0 failed** |
| mmo_server | **31 passed, 0 failed** |
| mmo_milestones | **26 passed, 0 failed** |
| cloudsave | **24 passed, 0 failed** (new) |
| economy | **17 passed, 0 failed** (new) |
| mmo_load | **2→250 clients pass SLA** |

**Load test — honest reporting:** `mmo_load.test.ts` now prints an explicit disclaimer (startup + final report) that these are **SIMULATED headless loopback WebSocket clients** validating server-code efficiency per process — **not** proof of capacity for real players over the public internet (no rendering, no network jitter, no geographic distribution). It also captures the environment for reproducibility.

**Measured this run** — Node v22.22.3 · linux x64 · 2× Intel Xeon @ 2.60GHz · 3940 MB RAM · 3.0s/stage:

| Clients | TPS (target 20) | P50 | P95 | P99 | CPU | Heap | Loss |
|---|---|---|---|---|---|---|---|
| 2 | 19.99 Hz | 0.56 ms | 1.71 ms | 1.71 ms | 3.4% | 11.0 MB | 0.0% |
| 10 | 19.99 Hz | 0.99 ms | 2.07 ms | 2.35 ms | 9.3% | 10.6 MB | 0.0% |
| 25 | 19.99 Hz | 1.37 ms | 2.13 ms | 2.20 ms | 17.6% | 10.1 MB | 0.0% |
| 50 | 20 Hz | 1.04 ms | 2.51 ms | 2.70 ms | 29.4% | 13.3 MB | 0.0% |
| 100 | 20 Hz | 2.50 ms | 25.93 ms | 26.13 ms | 66.7% | 13.4 MB | 0.0% |
| 250 | 20 Hz | 2.33 ms | 6.31 ms | 6.89 ms | 204% | 22.0 MB | 0.0% |

**Browser/Chromebook testing:** no browser binary (Chrome/Firefox/Playwright/Puppeteer) is available in this environment, so genuine browser-level rendering/FPS testing could not be performed here. Closest verification done instead: live HTTP/WS checks against the running server (`/health` 200 + real state, SPA `/` 200 text/html 1.42 MB, deep-route SPA fallback 200, real WS `auth_ok`), plus the SSR UI suite. Chromebook-specific hardware/frame-rate numbers cannot be honestly claimed without a Chromebook.

## Phase 7 — Website & Deployment

- **Website builds & serves correctly** (single-file `dist/index.html`, 1.42 MB / 409 KB gzip); server serves it with SPA fallback and correct MIME.
- **Registration/login reach the real backend** — verified live: WS `auth` → `auth_ok` on the running server.
- **`/health` reports real state:** `{"status":"online","realm":"Aetherfall Global","version":"1.0.0","onlinePlayers":N,"uptime":S,"tick":N}`.
- **WSS in production:** `connectRealm` derives `wss://` from `window.location.protocol === 'https:'` — correct when the page and WS are served from the same secure origin.
- **Security:** sensitive paths (`/server/db.ts`, `/.git/config`, `/aetherfall.db`, etc.) return the SPA HTML, **not** the real files — no leak. DB lives outside `dist/` (not web-accessible). No secrets in the bundle.
- **Persistence fixed:** server now honors `DB_PATH`; Dockerfile uses `DB_PATH=/data/aetherfall_realm.db` + `VOLUME /data` + non-root user; docker-compose already mounted the volume. Previously the DB defaulted to the container's ephemeral fs and **would be wiped on every redeploy** — a real data-loss flaw, now fixed.

**Honest public-deployment status:** The static site is on GitHub Pages (`https://l3xstud105.github.io/Aetherfall/` — static SPA only). **GitHub Pages cannot run the WebSocket server**, so from Pages the realm WS would resolve to `wss://<pages-host>/ws`, which cannot exist there. There is currently **no publicly reachable realm server**. A genuine public realm requires a persistent always-on host (e.g. the provided Dockerfile on any free/cheap container host that supports a persistent volume + a single port). That requires infrastructure/credentials outside this sandbox, so per the directive I completed all deployment preparation and am **not** claiming a public realm URL. **No URL is asserted beyond the verified GitHub Pages static mirror.**

## Phase 8 — Final Verification

- **Git:** all work committed; working tree clean; branch `arena/aa0be3fa-aetherfall`; **PR #3 OPEN** → `main`.
- **Build:** `vite build` ✓ (4.1s); `server:build` ✓ (93.2 KB bundle).
- **Full suite:** all green (table above).
- **No features removed:** UI redesigns preserved every export; gameplay untouched; offline campaign intact.

### Commits this session
- `17b6a57` honest load labeling + env capture + DB persistence fix
- `3e2049c` Chromebook Potato preset + real render-scale cost + adaptive resolution
- `f3bc4a2` atomic market/trade + dup-prevention verification
- `9479066` realm session recovery + auth feedback
- `c2d8cb0` auth hardening + cloud-save verification + localStorage guard
- `9dd4b05` complete in-game UI elevation ("Gilded Ink")
- `7601b99` official website portal + preview static-serving repair

### Security improvements
scrypt N=1024→4096 (+salt + constant-time compare, legacy auto-upgrade); realm characters no longer written to localStorage; atomic economy transactions; non-root container; graceful SIGTERM/SIGINT; sensitive-path leak verified absent.

### Known limitations (honest)
- **No public realm server exists yet** — requires a persistent container host + credentials not available here. Dockerfile/compose are deploy-ready.
- **No real browser/Chromebook frame-rate data** — no browser in this environment; graphics claims are code/SSR-verified, not FPS-measured on hardware.
- **Load numbers are simulated-loopback** (see Phase 6) — real capacity is bandwidth/host/geography dependent.
- Pre-existing TS strict-mode diagnostics exist across the codebase (esbuild build does not typecheck); the new code introduces no new runtime errors and the esbuild/test pipeline is green.
