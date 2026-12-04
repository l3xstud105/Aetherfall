# AETHERFALL 1.0.0 — Manual Browser & Chromebook Test Checklist

This environment has **no browser**, so automated browser testing could not be run here.
This is a **manual checklist** for you (the owner) to run in Chrome or on a Chromebook.
It is the authoritative record for real-device validation before public release.

> Do not mark a step Pass unless you actually observed it working. Note anything confusing,
> broken, or slow — those are the bugs to fix.

---

## Setup

1. Serve the game. Either:
   - **Local:** `npm ci && npm run build:web && npm run server:build && node server/server.mjs` then open `http://localhost:7777`.
   - **Deployed:** open `https://<your-domain>` once the realm is hosted (see `docs/DEPLOY_RUNBOOK.md`).
2. Open DevTools (F12) → **Console** tab (to catch errors) and **Performance monitor** / **Task manager** (for FPS & memory on Chromebook: `Shift+Esc` or the `chrome://process-internals` page).

---

## A. Website & account

| # | Step | Expected | Pass? | Notes |
|---|------|----------|-------|-------|
| A1 | Load the home page | Site loads, AETHERFALL 1.0.0 branding, no console errors | ☐ | |
| A2 | Open account/register | Form renders, accepts username + password | ☐ | |
| A3 | Register a new account | Success feedback; no error toast | ☐ | |
| A4 | Log out, then log in with **wrong** password | Clear "Invalid credentials" error, **not** a silent hang | ☐ | |
| A5 | Log in with the **correct** password | Authenticated; proceeds | ☐ | |

## B. Character & realm entry

| # | Step | Expected | Pass? | Notes |
|---|------|----------|-------|-------|
| B1 | Create a character (name, class, appearance) | Creator renders; live 3D preview updates | ☐ | |
| B2 | Enter the Global Realm | Loading screen → world loads, no infinite spinner | ☐ | |
| B3 | Confirm realm indicator | HUD shows 🌐 online + player count | ☐ | |

## C. Tutorial, controls & core gameplay

| # | Step | Expected | Pass? | Notes |
|---|------|----------|-------|-------|
| C1 | Tutorial hints appear | Contextual hints show on first actions | ☐ | |
| C2 | Move (WASD), jump, sprint, camera | Responsive, no stuck keys | ☐ | |
| C3 | Interact with an NPC (E) | Dialogue opens, text types out, choices work | ☐ | |
| C4 | Accept a quest | Appears in journal + quest tracker | ☐ | |
| C5 | Combat an enemy | Attacks land, HP bar updates, hit feedback | ☐ | |
| C6 | Loot/equip an item | Inventory updates; equip changes stats | ☐ | |

## D. Graphics presets & performance

Record FPS using Settings → Graphics → **Show FPS**. On Chromebook also note Task Manager memory.

| # | Preset | Expected behavior | FPS | Stutter? | Memory | Notes |
|---|--------|-------------------|-----|----------|--------|-------|
| D1 | **Potato** (Chromebook) | Lowest render scale, no shadows, playable on weak HW | | | | |
| D2 | **Low** | Reduced scale, sparse world | | | | |
| D3 | **Medium** | Balanced | | | | |
| D4 | **High** | Tone mapping, shadows, denser world | | | | |
| D5 | **Cinematic** (default) | Vignette + letterbox grading, reflective water | | | | |
| D6 | **God** | Highest cost (4K shadows, 1.5× scale) — expect lowest FPS | | | | |
| D7 | Adaptive resolution **ON**, set a high preset on weak HW | Render scale auto-lowers when FPS drops; recovers when smooth | | | | Confirm the world stays smooth, preset setting is not permanently changed |

**Frame pacing note:** watch for hitching/stutter separate from average FPS (e.g. when entering a
new area, during combat, or when many entities appear). Note where it happens.

## E. Disconnect / reconnect & session recovery

| # | Step | Expected | Pass? | Notes |
|---|------|----------|-------|-------|
| E1 | While in realm, disable network ~10s, re-enable | Game shows "reconnecting" then resumes same character/location | ☐ | |
| E2 | Confirm no duplicate character or lost progress after reconnect | Same state as before drop | ☐ | |

## F. Two clients in the shared realm

Use two browsers/devices (or two Chrome profiles) with **two different accounts**.

| # | Step | Expected | Pass? | Notes |
|---|------|----------|-------|-------|
| F1 | Both clients enter the realm | Each sees the other's avatar appear | ☐ | |
| F2 | Client 2 moves/emotes | Client 1 sees it in real time | ☐ | |
| F3 | Send a chat message | Received on the other client | ☐ | |
| F4 | Form a party; open a trade; exchange an item + gold | Both inventories/gold update correctly; no duplication | ☐ | |
| F5 | Inspect the other player | Correct stats/equipment shown | ☐ | |

## G. Save persistence across server restart

| # | Step | Expected | Pass? | Notes |
|---|------|----------|-------|-------|
| G1 | Make progress (move somewhere notable, gain gold/level) | State changes | ☐ | |
| G2 | Log out / close tab | — | ☐ | |
| G3 | **Restart the server process** (or redeploy) | Server comes back up | ☐ | |
| G4 | Log back in, select the character | **Position, gold, level, inventory, quests all preserved** | ☐ | |

---

## Results template (copy per device)

```
DEVICE / OS:            e.g. "Lenovo Chromebook Duet, ChromeOS 131" or "Windows 11 desktop"
BROWSER & VERSION:      e.g. "Chrome 131.0.6778.85"
CPU / RAM:              e.g. "MediaTek Kompanio, 4 GB"  (chrome://system or Task Manager)
SCREEN RESOLUTION:      e.g. "1920×1080"
NETWORK:                e.g. "Wi-Fi, ~30 Mbps"

PRESET RESULTS (FPS avg / stutter / memory):
  Potato:     ___ fps | stutter: ___ | mem: ___
  Low:        ___ fps | stutter: ___ | mem: ___
  Medium:     ___ fps | stutter: ___ | mem: ___
  High:       ___ fps | stutter: ___ | mem: ___
  Cinematic:  ___ fps | stutter: ___ | mem: ___
  God:        ___ fps | stutter: ___ | mem: ___
  Adaptive res behaved correctly?  YES / NO — describe

CHECKLIST SUMMARY:
  A (account):        __/5 passed
  B (char/realm):     __/3
  C (gameplay):       __/6
  D (graphics):       __/7
  E (reconnect):      __/2
  F (two clients):    __/5
  G (persistence):    __/4

FAILURES / BUGS FOUND (step #, what happened, console errors):
  -

SCREENSHOTS / CONSOLE LOGS:  (attach or paste)
```

**When done, report the completed template(s) back** — especially any failed steps, console
errors, and the Chromebook FPS numbers for Potato / Cinematic with adaptive resolution on.
