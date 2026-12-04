// Phase 4 / 6 — Economy integrity: prove marketplace purchases are atomic and that a
// single listing can never be double-bought (no currency/item duplication), including
// under simulated concurrency. Exercises the real DB layer against a temp SQLite file.
// Run: npx esbuild tests/economy.test.ts --bundle --platform=node --format=esm --outfile=tests/.ec.mjs --external:node:* && node tests/.ec.mjs
import * as path from 'path';
import * as fs from 'fs';
import { DB } from '../server/db';

let passed = 0, failed = 0;
const ok = (cond: any, label: string) => {
  if (cond) { passed++; console.log('  PASS', label); }
  else { failed++; console.log('  FAIL', label); }
};

const DBP = path.join(process.cwd(), 'tests', '.economy_test.db');

function main() {
  for (const f of ['', '-wal', '-shm']) try { fs.unlinkSync(DBP + f); } catch {}
  const db = new DB(DBP);

  console.log('\n=== ECONOMY INTEGRITY & ATOMICITY ===\n');

  // Set up seller + two buyers via the real account/character path
  const aSeller = db.createAccount('seller_e', 'pw1');
  const aBuyerA = db.createAccount('buyer_a', 'pw2');
  const aBuyerB = db.createAccount('buyer_b', 'pw3');
  const seller = db.createCharacter(aSeller.id, 'Vendor', 'warrior', {});
  const buyerA = db.createCharacter(aBuyerA.id, 'Bidlord', 'warrior', {});
  const buyerB = db.createCharacter(aBuyerB.id, 'Snipe', 'warrior', {});

  // Give the seller a unique item to list; give buyers gold
  const inv = db.getInventory(seller.id);
  inv.sword_iron = (inv.sword_iron || 0) + 1;
  db.saveInventory(seller.id, inv);
  db.updateGold(buyerA.id, 1000);
  db.updateGold(buyerB.id, 1000);

  const sellerGoldBefore = db.getCharacterById(seller.id)!.gold;
  const aGoldBefore = db.getCharacterById(buyerA.id)!.gold;
  const bGoldBefore = db.getCharacterById(buyerB.id)!.gold;
  // Baselines for the listed item across all participants (createCharacter seeds some items)
  const baseItem = (id: string) => db.getInventory(id).sword_iron || 0;
  const sellerItemBefore = baseItem(seller.id);
  const aItemBefore = baseItem(buyerA.id);
  const bItemBefore = baseItem(buyerB.id);
  const totalItemBefore = sellerItemBefore + aItemBefore + bItemBefore;

  const listing = db.createMarketListing(seller.id, seller.name, 'sword_iron', 1, 250);
  ok(listing.status === 'active', 'listing created active');
  ok(baseItem(seller.id) === sellerItemBefore - 1, `item escrowed out of seller inventory at list time (${sellerItemBefore}→${baseItem(seller.id)})`);

  // --- Simulated double-buy race: two buyers attempt the same listing ---
  console.log('\n-- Double-buy race on a single listing --');
  let aRes: any = null, bRes: any = null, aErr = '', bErr = '';
  try { aRes = db.buyMarketListing(buyerA.id, buyerA.name, listing.id); } catch (e: any) { aErr = e.message; }
  try { bRes = db.buyMarketListing(buyerB.id, buyerB.name, listing.id); } catch (e: any) { bErr = e.message; }

  const winners = [aRes, bRes].filter(Boolean).length;
  ok(winners === 1, `exactly one buyer won the listing (winners=${winners})`);
  ok((aErr || bErr).length > 0, `loser was rejected (${(aErr || bErr).slice(0, 40)})`);

  const winnerIsA = !!aRes;
  const winner = winnerIsA ? buyerA : buyerB;
  const loser = winnerIsA ? buyerB : buyerA;
  const winnerBefore = winnerIsA ? aGoldBefore : bGoldBefore;
  const loserBefore = winnerIsA ? bGoldBefore : aGoldBefore;

  const winnerAfter = db.getCharacterById(winner.id)!.gold;
  const loserAfter = db.getCharacterById(loser.id)!.gold;
  const sellerAfter = db.getCharacterById(seller.id)!.gold;

  ok(winnerAfter === winnerBefore - 250, `winner paid exactly 250 (${winnerBefore}→${winnerAfter})`);
  ok(loserAfter === loserBefore, `loser gold unchanged (${loserBefore}→${loserAfter})`);
  ok(sellerAfter === sellerGoldBefore + 250, `seller received exactly 250 (${sellerGoldBefore}→${sellerAfter})`);
  ok(baseItem(winner.id) === (winnerIsA ? aItemBefore : bItemBefore) + 1, 'winner received the item exactly once');
  ok(baseItem(loser.id) === (winnerIsA ? bItemBefore : aItemBefore), 'loser item count unchanged');

  // Conservation of currency: no gold created or destroyed
  const totalBefore = sellerGoldBefore + aGoldBefore + bGoldBefore;
  const totalAfter = sellerAfter + winnerAfter + loserAfter;
  ok(totalAfter === totalBefore, `gold conserved (${totalBefore} → ${totalAfter})`);

  // Item count is conserved across all three characters (escrow + transfer, no dup/loss)
  const itemCount = baseItem(seller.id) + baseItem(buyerA.id) + baseItem(buyerB.id);
  ok(itemCount === totalItemBefore, `item is not duplicated (total copies ${totalItemBefore}→${itemCount})`);

  // --- Insufficient gold is rejected without side effects ---
  console.log('\n-- Insufficient funds rejection --');
  const broke = db.createCharacter(db.createAccount('broke_b', 'pw4').id, 'Poor', 'warrior', {});
  db.updateGold(broke.id, 10);
  const seller2Inv = db.getInventory(seller.id); seller2Inv.bread = (seller2Inv.bread || 0) + 1; db.saveInventory(seller.id, seller2Inv);
  const l2 = db.createMarketListing(seller.id, seller.name, 'bread', 1, 500);
  let rejected = false;
  try { db.buyMarketListing(broke.id, broke.name, l2.id); } catch { rejected = true; }
  ok(rejected, 'insufficient-funds purchase rejected');
  ok(db.getCharacterById(broke.id)!.gold === 10, 'rejected buyer gold untouched');
  ok(db.getCharacterById(seller.id)!.gold === sellerAfter, 'seller gold untouched by failed sale');
  ok(db.getActiveMarketListings().some((l) => l.id === l2.id && l.status === 'active'), 'listing still active after failed purchase');

  // --- Cancel returns the escrowed item exactly once ---
  console.log('\n-- Cancel restores escrow atomically --');
  const before = db.getInventory(seller.id).bread || 0;
  db.cancelMarketListing(seller.id, l2.id);
  const after = db.getInventory(seller.id).bread || 0;
  ok(after === before + 1, `cancelled listing returned item (${before}→${after})`);

  // --- Rapid sequential buys (same listing id reused) cannot re-buy ---
  console.log('\n-- Replay protection --');
  let replay = false;
  try { db.buyMarketListing(buyerA.id, buyerA.name, listing.id); replay = true; } catch { }
  ok(!replay, 're-buying an already-sold listing is rejected');

  for (const f of ['', '-wal', '-shm']) try { fs.unlinkSync(DBP + f); } catch {}
  console.log(`\n=== ECONOMY INTEGRITY: ${passed} passed, ${failed} failed ===`);
  process.exit(failed ? 1 : 0);
}

main();
