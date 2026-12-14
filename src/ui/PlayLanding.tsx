import { BUILD_DATE, GAME_VERSION, VERSION_NAME } from '../game/data';

// ----------------------------------------------------------------------------
// PLAY LANDING — the dedicated /play page before the game engine mounts.
// Cinematic, full-screen, focused: one action (ENTER WORLD) and one way back.
// The game is NOT loaded here; it initializes only when the player enters.
// ----------------------------------------------------------------------------
export function PlayLanding({ onEnter, onExit }: { onEnter: () => void; onExit: () => void }) {
  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-[#07060a] flex flex-col">
      {/* Original key art backdrop + atmosphere */}
      <img
        src="art/vista.jpg"
        alt="Original Aetherfall key art: floating isles beneath a broken sky"
        className="absolute inset-0 w-full h-full object-cover opacity-55"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#07060a]/70 via-[#07060a]/35 to-[#07060a]" />
      <div className="cine-vignette" />
      <div className="cine-grain" />

      {/* Minimal chrome: return to the website */}
      <div className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-4">
        <button
          onClick={onExit}
          className="px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium text-[#b7a888] hover:text-[#f6dc8a] bg-[#0b0810]/60 border border-[#e3b94f]/25 hover:border-[#e3b94f]/60 backdrop-blur-md transition-all cursor-pointer flex items-center gap-1.5"
        >
          <span>←</span> Back to Website
        </button>
        <div className="text-[10px] uppercase tracking-[0.35em] text-[#c9b27a] hidden sm:block">
          v{GAME_VERSION} · {VERSION_NAME}
        </div>
      </div>

      {/* Center stage */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-4">
        <div className="eyebrow-cine mb-5 anim-fade">You stand at the edge of the broken sky</div>
        <h1 className="logo-cine text-[clamp(2.6rem,9vw,6rem)] mb-4">AETHERFALL</h1>
        <div className="divider-orn2 w-64 sm:w-80 mb-6"><span className="text-[#c9b27a]">✦</span></div>
        <p className="max-w-xl text-[#d4c7a8] text-sm sm:text-lg leading-relaxed mb-10 italic">
          One World. One Realm. One Living Universe.
        </p>

        <button
          onClick={onEnter}
          autoFocus
          className="btn-gold px-12 py-5 text-lg sm:text-2xl inline-flex items-center gap-3"
        >
          <span>⚔️</span> Enter World
        </button>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.25em] text-[#b7a888]">
          <span>Free in Browser</span>
          <span className="text-[#e3b94f]/60">✦</span>
          <span>Offline Campaign</span>
          <span className="text-[#e3b94f]/60">✦</span>
          <span>Global Realm</span>
          <span className="text-[#e3b94f]/60">✦</span>
          <span>Cloud Saves</span>
        </div>
      </div>

      {/* Bottom strip: control hint + build */}
      <div className="relative z-10 px-4 pb-5 text-center">
        <div className="text-[11px] text-[#8a7f63]">
          WASD move · Left Click attack · Right Click block · Space jump / glide · <kbd className="kbd text-[10px]">Esc</kbd> pause
        </div>
        <div className="text-[10px] text-[#8a7f63]/70 mt-1">
          Aetherfall {GAME_VERSION} ({VERSION_NAME}) · {BUILD_DATE} · Original key art — the world renders live in-engine
        </div>
      </div>
    </div>
  );
}
