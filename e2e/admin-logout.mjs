// The admin "Keluar" button must be visible at the top of the portal without scrolling anything, and sign out.
// Synthetic session; every Supabase request is answered here.  BROWSER=chrome|webkit|android node e2e/admin-logout.mjs [folder]
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit, devices } from 'playwright-core';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REF = new URL(/^VITE_SUPABASE_URL=(.+)$/m.exec(readFileSync(`${REPO}/.env`, 'utf8'))[1].trim().replace(/["']/g, '')).hostname.split('.')[0];
const THEME_KEY = /CHOICE_KEY = '([^']+)'/.exec(readFileSync(`${REPO}/src/lib/theme.ts`, 'utf8'))[1];
const BROWSER = process.env.BROWSER || 'chrome', out = process.argv[2];
const PORT = 5230 + ['chrome', 'webkit', 'android'].indexOf(BROWSER);
const USER = { id: '00000000-0000-4000-8000-0000000000aa', aud: 'authenticated', role: 'authenticated', email: 'admin.uji@example.invalid', app_metadata: {}, user_metadata: {} };
let failed = 0, passed = 0;
const check = (name, ok, info = '') => { ok ? passed++ : failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${ok ? '' : info}`); };
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
await new Promise((r, j) => { vite.stdout.on('data', (d) => { if (String(d).includes('Local')) r(); }); setTimeout(() => j(new Error('vite did not start')), 30000); });
const browser = BROWSER === 'webkit' ? await webkit.launch() : await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  for (const role of ['super_admin', 'division_admin']) for (const theme of ['light', 'dark']) for (const [w, h] of [[1440, 900], [1366, 700], [1024, 768], [820, 1180], [390, 844]]) {
    const name = `${role} ${theme} ${w}x${h}`;
    const phone = w < 768;
    const ctx = await browser.newContext({ ...(phone ? devices[BROWSER === 'android' ? 'Pixel 7' : 'iPhone 13'] : {}), viewport: { width: w, height: h }, colorScheme: theme, serviceWorkers: 'block' });
    await ctx.addInitScript(([k, t, ref, session]) => { try { localStorage.setItem(k, t); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem(`sb-${ref}-auth-token`, session); } } catch { /* */ } },
      [THEME_KEY, theme, REF, JSON.stringify({ access_token: 'fake', token_type: 'bearer', expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: 'fake', user: USER })]);
    await ctx.route(/supabase\.co\//, (r) => {
      const url = r.request().url(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
      const profile = { user_id: USER.id, email: USER.email, display_name: 'Admin Uji', role, division_id: role === 'super_admin' ? null : 'div-uji', is_owner: false, created_at: '2026-01-01T00:00:00Z' };
      const single = (r.request().headers().accept || '').includes('vnd.pgrst.object');
      const body = url.includes('/auth/') ? (url.includes('/user') ? USER : {}) : url.includes('admin_profiles') ? (single ? profile : [profile]) : single ? null : [];
      return r.fulfill({ status: 200, contentType: 'application/json', headers, body: JSON.stringify(body) });
    });
    const page = await ctx.newPage();
    await page.goto(`http://localhost:${PORT}/admin`);
    const button = page.getByRole('button', { name: 'Keluar', exact: true });
    await button.first().waitFor({ timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(300);
    const box = await button.first().boundingBox().catch(() => null);
    check(`${name}: one button, on screen without scrolling`, (await button.count()) === 1 && box && box.y >= 0 && box.y + box.height <= h && box.x >= 0 && box.x + box.width <= w, JSON.stringify(box));
    check(`${name}: no horizontal scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (out) await page.screenshot({ path: `${out}/logout-${BROWSER}-${role}-${theme}-${w}.png` });
    await button.first().click();
    const confirm = page.getByRole('dialog').getByRole('button', { name: /keluar/i });
    await page.waitForTimeout(400);
    if (await confirm.count()) await confirm.last().click();
    await page.waitForTimeout(900);
    check(`${name}: signs out`, (await page.evaluate((ref) => localStorage.getItem(`sb-${ref}-auth-token`), REF)) === null && (await button.count()) === 0);
    await ctx.close();
  }
} finally { await browser.close(); try { process.kill(-vite.pid); } catch { /* stopped */ } }
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
