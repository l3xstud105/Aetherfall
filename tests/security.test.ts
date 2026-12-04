// Security — cross-connection (per-IP) auth rate limiting.
// Proves that opening many fresh sockets cannot bypass the per-connection auth cap to
// brute-force passwords: after the per-IP budget is exhausted, new connections are rejected.
// Run: npx esbuild tests/security.test.ts --bundle --platform=node --format=esm --outfile=tests/.sec.mjs --external:ws --external:node:* && node tests/.sec.mjs
import WebSocket from 'ws';
import * as path from 'path';
import * as fs from 'fs';
import { AetherfallServer } from '../server/server';

let passed = 0, failed = 0;
const ok = (cond: any, label: string) => {
  if (cond) { passed++; console.log('  PASS', label); }
  else { failed++; console.log('  FAIL', label); }
};

const PORT = 7797;
const DBP = path.join(process.cwd(), 'tests', '.security_test.db');

function tryAuth(password = 'wrong'): Promise<{ closed: number | null; gotAuthErr: boolean; lastError: string }> {
  return new Promise((res) => {
    let settled = false;
    const finish = (o: { closed: number | null; gotAuthErr: boolean; lastError: string }) => { if (!settled) { settled = true; try { ws.close(); } catch {} res(o); } };
    const ws = new WebSocket(`ws://127.0.0.1:${PORT}`);
    let gotAuthErr = false;
    let lastError = '';
    let closed: number | null = null;
    ws.on('open', () => ws.send(JSON.stringify({ t: 'auth', username: 'victim_acct', password })));
    ws.on('message', (d: any) => {
      const m = JSON.parse(d.toString());
      if (m.t === 'auth_err') { gotAuthErr = true; lastError = m.error || ''; finish({ closed, gotAuthErr, lastError }); }
      if (m.t === 'auth_ok') finish({ closed, gotAuthErr: false, lastError: 'AUTH_OK_UNEXPECTED' });
    });
    ws.on('close', (code: number) => { closed = code; finish({ closed, gotAuthErr, lastError }); });
    ws.on('error', () => finish({ closed, gotAuthErr, lastError }));
    setTimeout(() => finish({ closed, gotAuthErr, lastError }), 1500);
  });
}

async function main() {
  for (const f of ['', '-wal', '-shm']) try { fs.unlinkSync(DBP + f); } catch {}
  const server = new AetherfallServer(PORT, DBP);
  await server.start();

  console.log('\n=== SECURITY: CROSS-CONNECTION AUTH RATE LIMITING ===\n');

  // Register the victim account first (first auth with a password creates the account),
  // so subsequent wrong-password attempts are genuine auth failures against an existing account.
  const reg = await tryAuth('correct-horse-battery');
  ok(reg.lastError === 'AUTH_OK_UNEXPECTED', 'victim account registered (auth_ok on first password set)');

  // A single wrong-password attempt on the existing account should be a credential error,
  // not a rate-limit (budget is 30/min; loopback shares one IP).
  const early = await tryAuth('wrong');
  ok(early.gotAuthErr && early.lastError !== 'Too many attempts. Try again shortly.', `early wrong-password attempt gets credential error, not rate limit (got: "${early.lastError}")`);

  // Exhaust the per-IP budget with many rapid fresh connections (concurrent, time-boxed).
  console.log('  -- exhausting per-IP budget with 40 fresh connections --');
  const results = await Promise.all(Array.from({ length: 40 }, () => tryAuth()));
  const rateLimited = results.filter((r) => r.lastError === 'Too many attempts. Try again shortly.').length;
  const credentialErr = results.filter((r) => r.gotAuthErr && r.lastError !== 'Too many attempts. Try again shortly.').length;
  ok(rateLimited > 0, `after budget exhausted, further connections are rate-limited (${rateLimited}/40 rejected)`);
  ok(credentialErr <= 30, `at most ~30 attempts processed before limiting kicked in (${credentialErr} got credential errors)`);

  // The server must still be alive and responsive to a legitimate (non-auth) request.
  console.log('  -- server still healthy after flood --');
  const health = await fetch(`http://127.0.0.1:${PORT}/health`).then((r) => r.json()).catch(() => null);
  ok(health && health.status === 'online', 'server remains online and /health responds after auth flood');

  await server.stop();
  for (const f of ['', '-wal', '-shm']) try { fs.unlinkSync(DBP + f); } catch {}
  console.log(`\n=== SECURITY RATE-LIMIT: ${passed} passed, ${failed} failed ===`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error('FATAL', e); process.exit(1); });
