import { useEffect, useRef, useState } from 'react';
import { S, emitUI, exportSaveJSON, importSaveJSON, loadSettings, toast, useUI } from './game/store';
import { startGame, api } from './game/game';
import { net } from './game/net';
import { audio } from './game/audio';
import { Codex } from './ui/Codex';
import { Confirm, DeadScreen, Hud, PauseMenu } from './ui/Hud';
import { Creator, Ending, Intro, MainMenu, Settings } from './ui/Menus';
import { Dialogue, HouseEdit, HouseSale, InspectModal, Multiplayer, Shop, Stable, Storage, TradeWindow } from './ui/Panels';
import { TipHost } from './ui/ui';
import { Website } from './ui/Website';
import { PlayLanding } from './ui/PlayLanding';
import { getRoute, navigate, useRoute } from './ui/router';

const TIPS = ['Press Space again in mid-air to glide. Aether updrafts carry you to the floating isles.', 'Crouch to sneak. Rogues are nearly invisible in shadow.', 'Reputation changes prices, dialogue and who will even speak to you.', 'Beds save your game. Own a home to craft at your own forge.', 'Companions never die — they retreat. Treat them well and they grow loyal.', 'The sky changes with the seasons. Moonpetals only bloom at night.'];

// The two top-level experiences:
//   site  — the cinematic promotional website (no game engine mounted)
//   play  — the dedicated game page (landing → ENTER WORLD → the real game)
export default function App() {
  useUI();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const booting = useRef(false);
  const joined = useRef(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const route = useRoute();
  // The game engine + DOM only ever mount AFTER the player chooses to enter
  // the world. Session-restored so a /play refresh returns to the main menu.
  const [entered, setEntered] = useState<boolean>(() => {
    try {
      return getRoute() === 'play' && sessionStorage.getItem('af-entered') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => { loadSettings(); emitUI(); const unlock = () => audio.init(); window.addEventListener('pointerdown', unlock, { once: true }); window.addEventListener('keydown', unlock, { once: true }); }, []);

  // Normalize trailing slashes so relative asset URLs resolve identically.
  useEffect(() => {
    const p = window.location.pathname;
    if (p.length > 1 && p.endsWith('/')) window.history.replaceState({}, '', p.replace(/\/+$/, ''));
  }, []);

  useEffect(() => {
    if (S.screen === 'boot' && !booting.current && canvasRef.current) { booting.current = true; startGame(canvasRef.current).catch((e) => { console.error(e); S.ui.loading = { pct: 0, text: 'Failed to start: ' + (e?.message || e) }; emitUI(); }).finally(() => { booting.current = false; }); }
    if (S.screen === 'game' && !joined.current) { joined.current = true; const code = new URLSearchParams(location.search).get('join'); if (code && net.status === 'offline') setTimeout(() => net.join(code), 800); }
  });

  const toggleFullscreen = () => {
    setIsFullscreen((f) => {
      const next = !f;
      setTimeout(() => api.resize?.(), 50);
      return next;
    });
  };

  const enterWorld = () => {
    setEntered(true);
    try { sessionStorage.setItem('af-entered', '1'); } catch { /* private mode */ }
    audio.init();
  };

  // Website PLAY entry points. autoEnter skips the cinematic landing (used by
  // realm sign-in, which has already collected credentials and started the
  // authoritative connection).
  const playRequest = (autoEnter?: boolean) => {
    navigate('/play');
    if (autoEnter) enterWorld();
  };

  const handleExportSave = () => {
    const data = exportSaveJSON('auto') || exportSaveJSON('1');
    if (!data) { toast('No save file found. Start or save a character first!', 'error'); return; }
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aetherfall_save.json';
    a.click();
    URL.revokeObjectURL(url);
    toast('Save exported to aetherfall_save.json!', 'unlock');
  };

  const handleImportSave = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      if (importSaveJSON(text, 'auto')) toast('Save imported successfully!', 'unlock');
    };
    reader.readAsText(file);
  };

  const sc = S.screen; const ui = S.ui; const inGame = sc === 'game' || sc === 'ending';

  // The complete game DOM. Mounted only after the player enters the world and
  // kept alive (hidden) if they browse back to the website mid-session, so
  // the WebGL context and network session are never torn down by navigation.
  const gameDOM = (
    <div id="af-root" className={`${S.settings.contrast ? 'hc' : ''} ${S.settings.reduceMotion ? 'reduce' : ''}`} style={{ ['--scale' as any]: S.settings.uiScale }}>
      <canvas id="af-canvas" ref={canvasRef} tabIndex={-1} style={{ visibility: sc === 'game' || sc === 'boot' || sc === 'ending' ? 'visible' : 'hidden' }} />
      {inGame && <div id="af-grade" />}
      {sc === 'menu' && <MainMenu />}
      {sc === 'creator' && <Creator />}
      {sc === 'intro' && <Intro onDone={() => { S.screen = 'boot'; emitUI(); }} />}
      {sc === 'game' && <Hud />}
      {sc === 'game' && ui.codex && <Codex />}
      {sc === 'game' && ui.dialogue && <Dialogue />}
      {sc === 'game' && ui.shop && <Shop />}
      {sc === 'game' && ui.stable && <Stable />}
      {sc === 'game' && ui.houseSale && <HouseSale />}
      {sc === 'game' && ui.houseEdit && <HouseEdit />}
      {sc === 'game' && ui.storage && <Storage />}
      {sc === 'game' && ui.pause && <PauseMenu />}
      {sc === 'game' && ui.dead && <DeadScreen />}
      {ui.mp && <Multiplayer />}
      {sc === 'game' && ui.trade && <TradeWindow />}
      {sc === 'game' && ui.inspect && <InspectModal />}
      {sc === 'ending' && <Ending />}
      {ui.settings && <Settings />}
      <Confirm />
      {ui.loading && <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 anim-fade" style={{ zIndex: 80, background: 'radial-gradient(ellipse at center, #1a1030, #04030a)' }}><div className="logo" style={{ fontSize: '3em' }}>AETHERFALL</div><div className="eyebrow" style={{ fontSize: '0.8em' }}>{ui.loading.text}</div><div className="bar" style={{ width: 380, height: 10, borderRadius: 999 }}><i style={{ width: ui.loading.pct + '%', background: 'linear-gradient(90deg,#b8902a,#ffe27a)' }} /></div><div className="divider-orn" style={{ width: 380 }}><span>✦ ✦ ✦</span></div><div className="dim" style={{ maxWidth: 480, textAlign: 'center', fontSize: '0.9em', fontStyle: 'italic' }}>{TIPS[Math.floor(ui.loading.pct / 17) % TIPS.length]}</div></div>}
      <TipHost />
    </div>
  );

  return (
    <>
      {/* 1 — The promotional website (game never mounts here) */}
      {route === 'site' && <Website onPlayRequest={playRequest} />}

      {/* 2 — The dedicated PLAY page: cinematic landing until ENTER WORLD */}
      {route === 'play' && !entered && (
        <PlayLanding onEnter={enterWorld} onExit={() => navigate('/')} />
      )}

      {/* 3 — The game itself, on its own distraction-free stage */}
      {entered && (
        <div className="fixed inset-0 z-40 flex-col bg-[#07060a]" style={{ display: route === 'play' ? 'flex' : 'none' }}>
          <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b border-[#e3b94f]/20 bg-[#0b0810]/95 backdrop-blur-md">
            <button
              onClick={() => navigate('/')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#b7a888] hover:text-[#f6dc8a] hover:bg-white/5 transition-all cursor-pointer flex items-center gap-1.5"
              title="Return to the Aetherfall website (your session keeps running)"
            >
              <span>←</span> Website
            </button>
            <div className="display-serif text-sm sm:text-base font-bold tracking-[0.25em] bg-gradient-to-r from-[#fff6d6] via-[#e3b94f] to-[#a8741f] bg-clip-text text-transparent select-none">
              AETHERFALL
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => { const m = !audio.muted; audio.setMuted(m); toast(m ? 'Audio Muted' : 'Audio Enabled', 'info'); emitUI(); }}
                className="px-2.5 py-1.5 rounded-lg bg-[#241c14] border border-[#e3b94f]/40 hover:border-[#f6dc8a] text-xs text-[#f6dc8a] transition-all cursor-pointer"
                title={audio.muted ? 'Unmute' : 'Mute'}
              >
                {audio.muted ? '🔇' : '🔊'}
              </button>
              <button onClick={handleExportSave} className="hidden sm:block px-2.5 py-1.5 rounded-lg bg-[#241c14] border border-[#e3b94f]/40 hover:border-[#f6dc8a] text-xs text-[#f6dc8a] transition-all cursor-pointer" title="Export offline save as JSON">💾</button>
              <label className="hidden sm:block px-2.5 py-1.5 rounded-lg bg-[#241c14] border border-[#e3b94f]/40 hover:border-[#f6dc8a] text-xs text-[#f6dc8a] transition-all cursor-pointer" title="Import offline save">
                📥
                <input type="file" accept=".json" style={{ display: 'none' }} onChange={(e) => handleImportSave(e.target.files?.[0])} />
              </label>
              <button onClick={() => { S.ui.settings = true; emitUI(); }} className="px-2.5 py-1.5 rounded-lg bg-[#241c14] border border-[#e3b94f]/40 hover:border-[#f6dc8a] text-xs text-[#f6dc8a] transition-all cursor-pointer" title="Settings">⚙️</button>
              <button
                onClick={toggleFullscreen}
                className="px-2.5 py-1.5 rounded-lg bg-[#241c14] border border-[#e3b94f]/40 hover:border-[#f6dc8a] text-xs font-medium text-[#f6dc8a] transition-all cursor-pointer"
                title="Toggle Fullscreen"
              >
                {isFullscreen ? '🗗' : '⛶'}
              </button>
            </div>
          </div>

          <div
            id="web-game-stage"
            className={`relative flex-1 bg-black overflow-hidden ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}
          >
            {gameDOM}
            {isFullscreen && (
              <button
                onClick={toggleFullscreen}
                className="absolute top-4 right-4 z-40 px-3.5 py-2 rounded-lg bg-[#14100c]/90 border border-[#e3b94f]/50 hover:border-[#f6dc8a] text-xs font-bold text-[#f6dc8a] shadow-xl hover:scale-105 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>🗗</span> Exit Fullscreen
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quick return chip while a session is alive on the website */}
      {entered && route === 'site' && (
        <button
          onClick={() => navigate('/play')}
          className="fixed bottom-5 right-5 z-50 btn-gold px-4 py-2.5 text-xs flex items-center gap-2 shadow-2xl"
        >
          <span>↩</span> Return to your adventure
        </button>
      )}
    </>
  );
}
