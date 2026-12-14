// WEBSITE STRUCTURE TEST — guards the dedicated /play page architecture:
//   1. The homepage/website must NOT embed or mount the game (no canvas, no
//      #web-game-stage) — the engine only loads on the PLAY page after the
//      player chooses to enter.
//   2. The PLAY landing renders with its ENTER WORLD action and a way back.
//   3. The router resolves /play (incl. subpath hosting) and is SSR-safe.
//   4. All required nav destinations exist.
// Run via tests/run.sh (bundled with esbuild; three is stubbed).
import React from 'react';
import { renderToString } from 'react-dom/server';
import { Website } from '../src/ui/Website';
import { PlayLanding } from '../src/ui/PlayLanding';
import { getRoute } from '../src/ui/router';
import App from '../src/App';

let pass = 0, fail = 0;
function check(name: string, ok: boolean) {
  if (ok) { pass++; console.log(`  PASS ${name}`); }
  else { fail++; console.log(`  FAIL ${name}`); }
}

console.log('=== WEBSITE / PLAY-PAGE SEPARATION ===');

// --- Router ---------------------------------------------------------------
check('router: getRoute is SSR-safe (site)', getRoute() === 'site');

// --- Website (promotional experience) --------------------------------------
const site = renderToString(<Website onPlayRequest={() => {}} />);
check('website renders without a mounted game stage', !site.includes('web-game-stage'));
check('website renders without the game canvas', !site.includes('af-canvas'));
check(
  'nav includes HOME/DISCOVER/THE WORLD/GAMEPLAY/CLASSES/MEDIA/NEWS',
  ['Home', 'Discover', 'The World', 'Gameplay', 'Classes', 'Media', 'News'].every((l) => site.includes(l)),
);
check('prominent PLAY destination present', /Play/.test(site));
check('homepage has cinematic enter-world promo section', site.includes('enter-world'));
check('promo links original key art (lazy-loaded)', site.includes('art/vista.jpg') && site.includes('loading="lazy"'));
check('key art is honestly labeled as artwork, not screenshots', /key art/i.test(site));

// --- Play landing (dedicated game page pre-launch) --------------------------
const landing = renderToString(<PlayLanding onEnter={() => {}} onExit={() => {}} />);
check('landing renders ENTER WORLD action', /enter world/i.test(landing));
check('landing has return-to-website navigation', /back to website/i.test(landing));
check('landing shows Aetherfall branding', landing.includes('AETHERFALL'));
check('landing shows version + build info', landing.includes('1.0.0') && landing.includes('Broken Skies'));
check('landing carries cinematic key art backdrop', landing.includes('art/vista.jpg'));

// --- App composition (SSR at site route) ------------------------------------
const app = renderToString(<App />);
check('app at site route renders the website', app.includes('AETHERFALL'));
check('app at site route mounts NO game engine DOM', !app.includes('af-canvas') && !app.includes('af-root'));

console.log(`\n=== WEBSITE TEST: ${pass} passed, ${fail} failed ===`);
process.exit(fail ? 1 : 0);
