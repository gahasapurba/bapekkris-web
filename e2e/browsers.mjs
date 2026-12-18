// Uji lintas browser (aturan pemilik 9 Des 2026: setiap perubahan diuji di Chrome dan Safari,
// web + ponsel, tema terang + gelap). Hanya MEMBACA: tidak login, tidak mengirim formulir.
//
//   npm i --no-save playwright-core@1.65.2 axe-core
//   BROWSER=chromium|webkit|android node e2e/browsers.mjs [URL]   (default produksi)
//
//   chromium = Chrome Mac/Windows (web) + Chromium ponsel
//   webkit   = Safari Mac (web) + iPhone (iOS Safari UA, WebKit)
//   android  = Chrome desktop (web) + Android (Chrome Android UA)
// Real Safari: e2e/safari.mjs (safaridriver).
//
// Hemat egress Supabase: foto storage diganti placeholder abu-abu di browser.
// Statistik pengunjung tidak tercatat: analytics.ts melewati navigator.webdriver, dan RPC
// track_page_view tetap diblokir di sini untuk jaga-jaga.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { chromium, webkit } from 'playwright-core';

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = (process.argv[2] || 'https://bapekkris-mandiri.netlify.app').replace(/\/$/, '');
const BROWSER = (process.env.BROWSER || 'chromium').toLowerCase();
if (!['chromium', 'webkit', 'android'].includes(BROWSER)) throw new Error(`BROWSER=${BROWSER}: pakai chromium, webkit, atau android`);
const CHROME = process.env.CHROME_PATH || undefined;
const MOBILE_UA = {
  webkit: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  chromium: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36',
  android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36'
};
const PAGES = ['home', 'organisasi', 'event', 'renungan', 'alkitab', 'lagu', 'doa', 'easyworship', 'galeri', 'assets', 'form'];
const MATRICES = [
  { key: 'web-light', theme: 'light', viewport: { width: 1366, height: 900 } },
  { key: 'web-dark', theme: 'dark', viewport: { width: 1366, height: 900 } },
  { key: 'mobile-light', theme: 'light', viewport: { width: 390, height: 844 }, mobile: true },
  { key: 'mobile-dark', theme: 'dark', viewport: { width: 390, height: 844 }, mobile: true }
];
// 16×16 JPEG abu-abu
const PLACEHOLDER = Buffer.from('/9j/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAAQABADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAv/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AKIBi//Z', 'base64');

let pass = 0, fail = 0;
const failures = [];
const check = (name, cond, detail = '') => {
  if (cond) pass++; else { fail++; failures.push(`${name} ${detail}`); }
  console.log(`${cond ? '  ✓' : '  ✗'} ${name}${cond || !detail ? '' : ` — ${detail}`}`);
};

const engine = BROWSER === 'webkit' ? webkit : chromium;
const label = { chromium: 'Chromium (Chrome)', webkit: 'WebKit (Safari)', android: 'Chromium (Android)' }[BROWSER];
console.log(`browser: ${label} · ${BASE}`);
const browser = await engine.launch(BROWSER === 'webkit' ? {} : { executablePath: CHROME });

try {
  for (const m of MATRICES) {
    console.log(`\n[${m.key}]`);
    const ctx = await browser.newContext({
      viewport: m.viewport, locale: 'id-ID', timezoneId: 'Asia/Jakarta', colorScheme: m.theme,
      ...(m.mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 3, userAgent: MOBILE_UA[BROWSER] } : {})
    });
    await ctx.addInitScript((t) => { try { localStorage.setItem('bapekkris_theme_choice', t); } catch { /* */ } }, m.theme);
    let stats = { photos: 0, tracked: 0 };
    await ctx.route('**/storage/v1/object/**', (r) => {
      if (r.request().method() !== 'GET') return r.fallback();
      stats.photos++;
      return r.fulfill({ status: 200, headers: { 'content-type': 'image/jpeg', 'access-control-allow-origin': '*' }, body: PLACEHOLDER });
    });
    await ctx.route('**/storage/v1/render/image/**', (r) => { stats.photos++; return r.fulfill({ status: 200, headers: { 'content-type': 'image/jpeg', 'access-control-allow-origin': '*' }, body: PLACEHOLDER }); });
    await ctx.route('**/rest/v1/rpc/track_page_view', (r) => { stats.tracked++; return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' }, body: '' }); });

    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (msg) => {
      const t = msg.text();
      if (msg.type() === 'error' && !/Failed to load resource.*(favicon|404)/.test(t)) errors.push(`console: ${t.slice(0, 160)}`);
      if (/Content Security Policy|Refused to/.test(t)) errors.push(`csp: ${t.slice(0, 160)}`);
    });
    page.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errors.push(`http ${r.status()} ${r.url().replace(/\?.*/, '').slice(0, 120)}`); });

    for (const id of PAGES) {
      const before = errors.length;
      await page.goto(`${BASE}/#${id}`, { waitUntil: 'networkidle', timeout: 45000 }).catch((e) => errors.push(`goto: ${e.message.split('\n')[0]}`));
      // Halaman dimuat lazy: tunggu sampai konten (bukan "Memuat…") tampil.
      await page.waitForFunction(() => ((document.querySelector('main') || document.querySelector('#root'))?.innerText || '').trim().length > 40, null, { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        const doc = document.documentElement;
        const main = document.querySelector('main') || document.querySelector('#root');
        const bg = getComputedStyle(document.body).backgroundColor.match(/\d+/g)?.map(Number) || [255, 255, 255];
        const lum = (0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2]) / 255;
        return {
          theme: doc.getAttribute('data-theme'),
          lum,
          overflow: doc.scrollWidth - doc.clientWidth,
          text: (main?.innerText || '').trim().length,
          header: Boolean(document.querySelector('header')),
          boundary: /Terjadi kendala|Terjadi kesalahan|Something went wrong/i.test(document.body.innerText)
        };
      });
      check(`${id}: tema ${m.theme} terpasang`, r.theme === m.theme && (m.theme === 'dark' ? r.lum < 0.35 : r.lum > 0.6), JSON.stringify({ theme: r.theme, lum: +r.lum.toFixed(2) }));
      check(`${id}: konten tampil, header ada, tanpa layar error`, r.text > 40 && r.header && !r.boundary, JSON.stringify(r));
      check(`${id}: tidak ada scroll horizontal`, r.overflow <= 1, `lebih ${r.overflow}px`);
      check(`${id}: konsol/CSP/jaringan bersih`, errors.length === before, errors.slice(before).join(' | '));
    }

    // Aksesibilitas (axe, WCAG 2.1 AA) di beranda dan halaman acara
    for (const id of ['home', 'event']) {
      await page.goto(`${BASE}/#${id}`, { waitUntil: 'networkidle', timeout: 45000 });
      await page.waitForTimeout(500);
      await page.evaluate(AXE);
      const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map((x) => `${x.id}(${x.nodes.length})`));
      check(`${id}: axe WCAG 2.1 AA tanpa pelanggaran`, v.length === 0, v.join(', '));
    }

    // Tombol tema berpindah dan tersimpan
    await page.goto(`${BASE}/#home`, { waitUntil: 'networkidle' });
    const toggle = page.getByRole('button', { name: /Gunakan tema (terang|gelap)/ }).first();
    if (m.mobile && !(await toggle.isVisible())) {
      const menuBtn = page.getByRole('button', { name: 'Buka menu navigasi' }).first();
      if (await menuBtn.isVisible()) await menuBtn.click();
    }
    const visible = await toggle.isVisible().catch(() => false);
    if (visible) {
      await toggle.click();
      await page.waitForTimeout(300);
      const after = await page.evaluate(() => [document.documentElement.getAttribute('data-theme'), localStorage.getItem('bapekkris_theme_choice')]);
      const want = m.theme === 'dark' ? 'light' : 'dark';
      check('tombol tema mengganti tema dan menyimpan pilihan', after[0] === want && after[1] === want, JSON.stringify(after));
      await page.evaluate((t) => localStorage.setItem('bapekkris_theme_choice', t), m.theme);
    } else check('tombol tema terlihat', false, 'tidak ditemukan');

    // Navigasi menu ponsel / desktop ke halaman Acara
    await page.goto(`${BASE}/#home`, { waitUntil: 'networkidle' });
    if (m.mobile) {
      const menuBtn = page.getByRole('button', { name: 'Buka menu navigasi' }).first();
      await menuBtn.click();
      await page.waitForTimeout(300);
    }
    const navScope = m.mobile ? page.getByRole('navigation', { name: /seluler/ }) : page.locator('header');
    const navLink = navScope.getByRole('button', { name: /^Ibadah & Acara$/ }).or(navScope.getByRole('link', { name: /^Ibadah & Acara$/ })).first();
    const navOk = await navLink.isVisible().catch(() => false);
    if (navOk) { await navLink.click({ timeout: 10000 }).catch(() => {}); await page.waitForTimeout(600); }
    check('menu navigasi membuka halaman Ibadah & Acara', navOk && /#event|#program/.test(page.url()), page.url().replace(BASE, ''));

    // Admin: hanya layar login (tanpa login)
    await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    check('/admin menampilkan formulir login', await page.locator('input[type=email]').first().isVisible().catch(() => false) && await page.locator('input[type=password]').first().isVisible().catch(() => false));

    check('tidak ada page view yang terkirim', stats.tracked === 0, `${stats.tracked} terkirim`);
    console.log(`  (foto storage diganti placeholder: ${stats.photos})`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(`\n${label}: ${pass} lulus, ${fail} gagal`);
if (failures.length) console.log(failures.map((f) => `  - ${f}`).join('\n'));
process.exit(fail ? 1 : 0);
