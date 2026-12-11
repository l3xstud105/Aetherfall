# AETHERFALL — AAA Website Art Direction (Design Synthesis)

Researched live: Rockstar, Cyberpunk 2077 (CDPR), World of Warcraft (Blizzard), Larian, Apple, Bandai (Elden Ring — age-gated), and award-directory (Recent/Godly). Core patterns distilled into an original Aetherfall identity.

## What the best do (observed, not copied)
- **Rockstar:** single-franchise full-bleed cinematic hero takeover; restrained UI; dated editorial news cards; platform logo row.
- **Cyberpunk / CDPR:** big serif "Welcome to…" manifesto; strong brand color restraint; product tiles with platform badges; newsletter.
- **WoW / Blizzard:** masthead carousel with clear CTA ("Buy Now" / "Go to Game Page"); "Explore an Azeroth Reborn" aspirational copy; Latest Updates cards; platform availability line.
- **Larian:** warm editorial manifesto ("The gods are silent. Rivellon bleeds."); studio story + awards; games grid with platform icons.
- **Apple:** extreme restraint; one idea per screen; huge breathing room; precise type scale; product as hero.
- **Award sites:** scroll-choreographed reveals, generous negative space, refined motion — but never at the cost of clarity.

## Aetherfall identity (original)
- **Palette:** midnight ink `#07060a` → charcoal `#14100c`; antique gold `#e3b94f` / highlight `#f6dc8a`; ivory `#efe6cf`; muted parchment `#b7a888`.
- **Type:** serif display (Cinzel/EB Garamond via system serif stack fallback) for headings; tracking-wide uppercase eyebrows; generous leading for body.
- **Motifs:** floating isles, broken-sky gradients (dusk amber → night indigo), thin gold rules, ornamental dividers (✦), soft fog/parallax, film-grain/vignette.
- **Voice:** mythic but terse. Short manifesto lines. "One World. One Realm."
- **Motion:** scroll reveals (IntersectionObserver), hero entrance, gentle parallax on isles, hover lift on cards. All gated behind `prefers-reduced-motion`.

## Structure (preserves ALL existing routes & the game)
Nav: Home · Discover · The World · Gameplay · Classes · Media · News · **Play Now**.
Pages preserved: home, discover, world, classes, gameplay, community, news, support, account. Play section always mounted (WebGL canvas never torn down). Realm status pill preserved. Account → real realm auth preserved. Downloads (Windows .EXE) preserved.

New cinematic treatments: full-screen hero, scroll-reveal sections, world/regions editorial, classes showcase, magic systems, media/gallery, changelog news, premium footer.
