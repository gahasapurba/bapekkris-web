// Pulse survey (admin tab, public card on the home page) and the "Dampak program" tab.
// Every Supabase request is answered here with synthetic data, nothing reaches the database.
//   npm i --no-save playwright-core@1.65.2 axe-core
//   BROWSER=chrome|webkit|android node e2e/pulse-impact.mjs [screenshot-folder]
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright-core';

let REPO = dirname(fileURLToPath(import.meta.url));
while (!existsSync(resolve(REPO, 'package.json'))) REPO = dirname(REPO);
const THEME_KEY = /CHOICE_KEY = '([^']+)'/.exec(readFileSync(`${REPO}/src/lib/theme.ts`, 'utf8'))[1];
const AXE = readFileSync(createRequire(REPO + '/').resolve('axe-core/axe.min.js'), 'utf8');
const REF = new URL(/^VITE_SUPABASE_URL=(.+)$/m.exec(readFileSync(`${REPO}/.env`, 'utf8'))[1].trim().replace(/["']/g, '')).hostname.split('.')[0];
const BROWSER = (process.env.BROWSER || 'chrome').toLowerCase();
const out = process.argv[2];
const PORT = Number(process.env.PORT) || 5188 + ['chrome', 'webkit', 'android'].indexOf(BROWSER); // browsers may run at the same time
const BASE = `http://localhost:${PORT}`;
const UA = {
  webkit: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36'
};
const MATRICES = [['web-light', 1366], ['web-dark', 1366], ['mobile-light', 390], ['mobile-dark', 390]].filter(([k]) => !process.env.MATRIX || k.startsWith(process.env.MATRIX)); // MATRIX=web|mobile runs half

const results = [];
let tag = '';
const check = (name, ok, info = '') => { results.push(Boolean(ok)); console.log(`${ok ? 'PASS' : 'FAIL'}  [${tag}] ${name}${ok ? '' : ` ${info}`}`); };

const now = Date.now();
const wibDay = (d) => new Date(now + 7 * 3600_000 + d * 86400_000).toISOString().slice(0, 10);
const USER = { id: '00000000-0000-4000-8000-0000000000aa', aud: 'authenticated', role: 'authenticated', email: 'admin.uji@example.invalid', app_metadata: {}, user_metadata: {} };
const EVENT = { id: 'evt-uji', title: 'Acara Uji', start_date: `${wibDay(0)}T09:00`, end_date: `${wibDay(0)}T17:00`, date: wibDay(0), location: 'Auditorium Uji', status: 'Upcoming', category: 'Acara', description: 'Acara uji', total_rab: 0, division_id: 'div-uji', tenure_id: 'ten-uji', form_id: 'form-uji', is_public: true, attendance_target: 150, peserta: 'Pegawai uji', sort_order: 0 };
const FORM = { id: 'form-uji', title: 'Formulir Uji', description: '', category: 'Kegiatan', tenure_id: 'ten-uji', deadline: `${wibDay(20)}T23:59:00`, event_id: 'evt-uji', is_event_connected: true, auto_check_in: false, auto_check_in_anytime: false, requires_tracking: true, is_open: true, is_active: true, is_lucky_draw: true, sort_order: 0,
  fields: [{ id: 'nama', label: 'Nama Lengkap', type: 'text', required: true }, { id: 'nip', label: 'NIP', type: 'text', required: true }] };
async function mockSupabase(ctx, state) {
  await ctx.route(/supabase\.co\//, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { ...headers, 'content-range': Array.isArray(body) ? `0-${Math.max(0, body.length - 1)}/${body.length}` : '*/*' }, body: JSON.stringify(body) });
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname.startsWith('/auth/')) return json(url.pathname.endsWith('/user') ? USER : {});
    const rpc = url.pathname.split('/rpc/')[1];
    if (rpc) {
      const body = req.postDataJSON() || {};
      state.calls.push({ rpc, body });
      const r = state.rpc[rpc]?.(body);
      if (r?.abort) return route.abort('failed');
      if (r?.error) return json({ code: 'P0001', message: r.error, details: null, hint: null }, 400);
      return json(r?.data ?? null);
    }
    if (url.pathname.startsWith('/storage/')) {
      if (req.method() === 'POST') { state.calls.push({ upload: url.pathname }); return json({ Key: 'ok', Id: 'ok' }); }
      if (req.method() === 'DELETE') { state.calls.push({ removed: req.postDataJSON() }); return json([]); }
      return state.signature ? route.fulfill({ status: 200, contentType: 'image/png', headers, body: state.signature }) : route.fulfill({ status: 404, headers, body: '' });
    }
    const table = url.pathname.split('/rest/v1/')[1];
    if (req.method() !== 'GET' && req.method() !== 'HEAD') {
      state.calls.push({ write: table, method: req.method(), search: decodeURIComponent(url.search), body: req.postDataJSON() });
      return json([].concat(req.postDataJSON() || []));
    }
    let rows = state.tables[table] || [];
    const id = (url.searchParams.get('id') || '').match(/^eq\.(.+)/)?.[1];
    if (id) rows = rows.filter((x) => x.id === id);
    if ((req.headers().accept || '').includes('vnd.pgrst.object')) return json(rows[0] || null);
    return json(rows);
  });
}

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
await new Promise((r, j) => { vite.stdout.on('data', (d) => { if (String(d).includes('Local')) r(); }); setTimeout(() => j(new Error('vite did not start')), 30000); });
const browser = BROWSER === 'webkit' ? await webkit.launch() : await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
console.log(`browser: ${BROWSER}`);

try {
  for (const [key, width] of MATRICES) {
    tag = key;
    const mobile = width < 768;
    const theme = key.endsWith('dark') ? 'dark' : 'light';
    const open = async (admin, state) => {
      const ctx = await browser.newContext({ viewport: { width, height: mobile ? 844 : 900 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta', colorScheme: theme, serviceWorkers: 'block',
        ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: UA[BROWSER] || UA.android } : {}) });
      await ctx.addInitScript(([k, t, ref, session]) => {
        try { localStorage.setItem(k, t); if (session) localStorage.setItem(`sb-${ref}-auth-token`, session); } catch { /* */ }
      }, [THEME_KEY, theme, REF, admin ? JSON.stringify({ access_token: 'fake', token_type: 'bearer', expires_in: 86400, expires_at: Math.floor(now / 1000) + 86400, refresh_token: 'fake', user: USER }) : '']);
      await mockSupabase(ctx, state);
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      page.errors = [];
      page.on('pageerror', (e) => page.errors.push(e.message));
      return [ctx, page];
    };
    const quality = async (page, name) => {
      await page.waitForTimeout(400);
      const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(`${name}: no horizontal scroll`, o <= 1, `${o}px`);
      await page.evaluate(AXE);
      const v = await page.evaluate(async () => (await window.axe.run(document.querySelector('main') || document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target).join(' | ')}`));
      check(`${name}: axe WCAG 2.1 AA`, v.length === 0, v.join('; '));
      if (out) await page.screenshot({ path: `${out}/${BROWSER}-${key}-${name}.png`, fullPage: true });
    };

    const TENURE = { id: 'ten-uji', code: '2026', title: 'Periode Uji', is_active: true, sort_order: 0 };
    const DIVISIONS = ['Ibadah', 'Pelayanan Kasih dan Bakti Sosial', 'Musik'].map((name, i) => ({ id: `div-${i}`, tenure_id: 'ten-uji', name, sort_order: i }));
    const survey = (id, title, open, days) => ({ id, title, question: 'Seberapa besar kemungkinan Anda mengajak rekan?', comment_prompt: 'Apa alasannya?', is_open: open, closes_at: null, created_at: new Date(now - days * 86400_000).toISOString(), updated_at: new Date(now).toISOString() });
    const answersFor = (sid, scores, div, from) => scores.map((score, i) => ({ id: from + i, survey_id: sid, score, comment: i % 3 === 0 ? `Komentar uji ${score}` : '', division_id: div(i), created_at: new Date(now - (200 - from - i) * 60_000).toISOString() }));

    // ---------------------------------------------------------------- public card on the home page
    let reply = () => ({ data: 'ok' });
    const pub = { calls: [], rpc: { submit_pulse: () => reply() }, tables: { tenures: [TENURE], divisions: DIVISIONS, pulse_surveys: [survey('p-buka', 'Survei Uji Desember', true, 1)] } };
    const [ctx, page] = await open(false, pub);
    const card = page.locator('section[aria-labelledby="pulse-title"]');
    const home = async () => { await page.goto('about:blank'); await page.goto(`${BASE}/#home`); };
    const sentPulse = () => pub.calls.filter((c) => c.rpc === 'submit_pulse');
    await home();
    await card.waitFor();
    check('open survey shows on the home page, anonymity explained', /Survei Uji Desember/.test(await card.innerText()) && /Tanpa nama, email, atau alamat IP/.test(await card.innerText()));
    check('11 scores, each at least 44px high', (await card.locator('input[type=radio]').count()) === 11 && (await card.locator('label:has(input[value="0"])').boundingBox()).height >= 44);
    await card.scrollIntoViewIfNeeded();
    await quality(page, 'survei-beranda');
    if (out) await card.screenshot({ path: `${out}/${BROWSER}-${key}-kartu-survei.png` });
    const send = card.getByRole('button', { name: 'Kirim jawaban' });
    await send.click();
    check('sending without a score asks for one', /Pilih skor 0–10/.test(await card.innerText()) && sentPulse().length === 0);
    await card.locator('input[value="7"]').focus();
    await page.keyboard.press('Space'); await page.keyboard.press('ArrowRight');
    check('scores work with the keyboard', await card.locator('input[value="8"]').isChecked());
    await card.locator('label:has(input[value="9"])').click();
    await card.getByLabel(/Apa alasannya/).fill('UJI OTOMATIS komentar');
    await card.getByLabel(/Divisi pelayanan/).selectOption('div-1');
    reply = () => ({ abort: true });
    await send.click();
    await card.getByRole('alert').waitFor();
    check('lost connection keeps the answer', (await card.getByLabel(/Apa alasannya/).inputValue()) === 'UJI OTOMATIS komentar');
    reply = () => ({ error: 'SURVEY_CLOSED' });
    await send.click();
    await card.getByText('Survei ini sudah ditutup').waitFor().catch(() => {});
    check('a survey closed meanwhile is explained', /Survei ini sudah ditutup/.test(await card.innerText()));
    reply = () => ({ data: 'ok' });
    await send.click();
    await card.getByText('Terima kasih, jawaban Anda').waitFor().catch(() => {});
    const body = sentPulse().pop()?.body || {};
    check('answer is sent once, with score, comment, division and a random device id', body.p_survey_id === 'p-buka' && body.p_score === 9 && body.p_comment === 'UJI OTOMATIS komentar' && body.p_division_id === 'div-1' && String(body.p_device_id).length >= 8, JSON.stringify(body));
    await quality(page, 'survei-terima-kasih');
    await home(); await card.waitFor();
    check('after reload this device still sees the thank-you', /Terima kasih/.test(await card.innerText()) && (await send.count()) === 0);
    await page.evaluate(() => localStorage.removeItem('bapekkris_pulse_answered'));
    await home(); await card.waitFor();
    reply = () => ({ error: 'ALREADY_RESPONDED' });
    await card.locator('label:has(input[value="5"])').click(); await send.click();
    await card.getByText('Terima kasih, jawaban Anda').waitFor().catch(() => {});
    check('"already answered" from the server counts as done', /Terima kasih/.test(await card.innerText()));
    pub.tables.pulse_surveys = [{ ...survey('p-lewat', 'Lewat', true, 1), closes_at: new Date(now - 1000).toISOString() }];
    await home(); await page.locator('main h1').first().waitFor(); await page.waitForTimeout(600);
    check('no open survey: the home page shows nothing extra', (await card.count()) === 0);
    check('public: no script errors', page.errors.length === 0, page.errors.join(' | '));
    await ctx.close();

    // ---------------------------------------------------------------- admin
    const event = (id, title, div, rab, status) => ({ ...EVENT, id, title, division_id: div, total_rab: rab, status });
    const sub = (i, status, present) => ({ id: `sub-${i}`, form_id: 'form-uji', data: { nama: `Peserta Uji ${i}` }, files: {}, status, admin_notes: '', created_at: new Date(now - i * 1000).toISOString(), updated_at: null, checked_in_at: present ? new Date(now).toISOString() : null });
    const profile = (role) => ({ user_id: USER.id, email: USER.email, display_name: 'Admin Uji', role, division_id: role === 'super_admin' ? null : 'div-0', is_owner: false, created_at: new Date(now).toISOString() });
    const adm = { calls: [], rpc: {}, tables: {
      tenures: [TENURE], divisions: DIVISIONS, admin_profiles: [profile('super_admin')], lucky_draws: [],
      events: [event('evt-uji', 'Ibadah Natal Uji', 'div-0', 1500000, 'Completed'), event('evt-2', 'Bakti Sosial Uji', 'div-1', 600000, 'Upcoming'), event('evt-3', 'Latihan Uji', 'div-0', 900000, 'Upcoming')],
      forms: [FORM], submissions: [sub(1, 'Submitted', true), sub(2, 'Accepted', true), sub(3, 'Submitted', false), sub(4, 'Ditolak', true)],
      event_rsvps: [{ id: 'rsvp-1', event_id: 'evt-2', attendee_name: 'Tamu Uji 1', attendance_mode: 'Hadir Onsite', notes: '', checked_in_at: null, created_at: new Date(now).toISOString() }, { id: 'rsvp-2', event_id: 'evt-2', attendee_name: 'Tamu Uji 2', attendance_mode: 'Hadir Onsite', notes: '', checked_in_at: null, created_at: new Date(now).toISOString() }],
      pulse_surveys: [survey('p-buka', 'Survei Uji Desember', true, 1), survey('p-lama', 'Survei Uji November', false, 30)],
      pulse_responses: [...answersFor('p-buka', [10, 9, 9, 10, 9, 10, 8, 8, 7, 6, 3, 2], (i) => (i < 6 ? 'div-0' : i < 9 ? 'div-1' : null), 1), ...answersFor('p-lama', [5, 8, 9], () => null, 50)]
    } };
    const [actx, a] = await open(true, adm);
    const tab = async (id) => {
      if (mobile) { await a.getByRole('button', { name: 'Ganti menu' }).click(); await a.getByRole('dialog').locator(`[data-admin-tab="${id}"]`).click(); }
      else await a.locator(`aside [data-admin-tab="${id}"]`).click();
    };
    const writes = (t) => adm.calls.filter((c) => c.write === t);
    const rowsOf = (c) => [].concat(c.body || []);
    await a.goto(`${BASE}/admin`);
    await a.getByRole('heading', { name: 'Portal pengurus' }).waitFor();
    await tab('impact');
    const impact = a.locator('#admin-impact');
    await impact.waitFor();
    const it = (await impact.innerText()).replace(/\s+/g, ' ');
    // 3 registrants (the rejected one is left out) + 2 RSVPs; budget of the event without participants is left out
    check('impact: totals without rejected registrants', /ACARA SELESAI 1 \/ 3/i.test(it) && /TOTAL PESERTA 5 /i.test(it) && /2 tercatat hadir/.test(it) && /DIVISI DENGAN ACARA 2 \/ 3/i.test(it), it.slice(0, 500));
    check('impact: budget per participant', /Rp 420\.000/.test(it) && /Dari RAB Rp 2\.100\.000/.test(it), it.slice(0, 700));
    const bars = await impact.locator('ul li').evaluateAll((l) => l.map((x) => x.title));
    check('impact: participants per organising division, empty ones listed', JSON.stringify(bars) === JSON.stringify(['Ibadah: 3 peserta dari 2 acara', 'Pelayanan Kasih dan Bakti Sosial: 2 peserta dari 1 acara', 'Musik: 0 peserta dari 0 acara']), JSON.stringify(bars));
    await quality(a, 'dampak');
    const [csv] = await Promise.all([a.waitForEvent('download').catch(() => null), impact.getByRole('button', { name: 'Unduh CSV' }).click()]);
    const csvText = csv ? readFileSync(await csv.path(), 'utf8') : '';
    check('impact: CSV has one line per event', /dampak-periode-2026\.csv/.test(csv?.suggestedFilename() || '') && csvText.trim().split('\n').length === 4 && /"Ibadah Natal Uji".*"3","2","1500000","500000"/.test(csvText), csvText.slice(0, 300));

    await tab('pulse');
    const pulse = a.locator('#admin-pulse');
    await pulse.locator('#admin-pulse-nps').waitFor();
    const flat = async (l) => (await l.innerText()).replace(/\s+/g, ' ');
    check('pulse: NPS of 6 / 3 / 3 out of 12 is +25', /\+25/.test(await flat(pulse.locator('#admin-pulse-nps'))) && /Baik/.test(await flat(pulse.locator('#admin-pulse-nps'))));
    const list = pulse.locator('section[aria-labelledby="admin-pulse-surveys"]');
    check('pulse: list shows status and answer counts', /Survei Uji Desember Dibuka 12 jawaban/.test(await flat(list)) && /Survei Uji November Ditutup 3 jawaban/.test(await flat(list)), await flat(list));
    const div = await flat(pulse.locator('section[aria-labelledby="admin-pulse-division"]'));
    check('pulse: a division needs 5 answers before its score shows', /Ibadah 6 \+100/.test(div) && /Pelayanan Kasih dan Bakti Sosial 3 disamarkan/.test(div) && /Tidak disebutkan 3 disamarkan/.test(div), div);
    check('pulse: surveys with answers cannot be deleted', (await list.getByRole('button', { name: /^Hapus survei/ }).count()) === 0);
    check('pulse: the device hash is never requested', !JSON.stringify(adm.calls).includes('respondent_key'));
    await quality(a, 'pulse');
    const [pcsv] = await Promise.all([a.waitForEvent('download').catch(() => null), pulse.getByRole('button', { name: 'Ekspor CSV' }).click()]);
    const pText = pcsv ? readFileSync(await pcsv.path(), 'utf8') : '';
    check('pulse: CSV masks small divisions', pText.trim().split('\n').length === 13 && /Disamarkan/.test(pText) && !/Pelayanan Kasih/.test(pText), pText.slice(0, 300));

    await pulse.getByRole('button', { name: 'Survei baru' }).click();
    const save = pulse.getByRole('button', { name: 'Simpan survei' });
    await save.click();
    check('pulse: an empty title is refused', /minimal 3 karakter/.test(await flat(pulse)) && writes('pulse_surveys').length === 0);
    await pulse.getByLabel(/Judul survei/).fill('UJI OTOMATIS survei');
    check('pulse: the suggested question is about Bapekkris', /kegiatan Bapekkris/.test(await pulse.getByLabel(/^Pertanyaan \(skor/).inputValue()));
    await pulse.getByRole('checkbox').check();
    await quality(a, 'pulse-baru');
    await save.click();
    await list.getByText('UJI OTOMATIS survei').waitFor().catch(() => {});
    const w = writes('pulse_surveys').flatMap(rowsOf);
    check('pulse: opening a new survey closes the other one', w.length === 2 && w[0].title === 'UJI OTOMATIS survei' && w[0].is_open === true && w[1].id === 'p-buka' && w[1].is_open === false, JSON.stringify(w));
    await list.getByRole('button', { name: 'Hapus survei UJI OTOMATIS survei' }).click();
    const ask = a.getByRole('dialog');
    check('pulse: delete names the survey first', /UJI OTOMATIS survei/.test(await ask.innerText()));
    await ask.getByRole('button', { name: 'Ya, hapus' }).click();
    await list.getByText('UJI OTOMATIS survei').waitFor({ state: 'detached' }).catch(() => {});
    const del = writes('pulse_surveys').pop();
    check('pulse: only that survey is deleted', del.method === 'DELETE' && del.search === `?id=eq.${w[0].id}`, JSON.stringify(del));
    check('admin: no script errors', a.errors.length === 0, a.errors.join(' | '));

    adm.tables.admin_profiles = [profile('division_admin')];
    await a.goto('about:blank'); await a.goto(`${BASE}/admin`);
    await a.getByRole('heading', { name: 'Portal pengurus' }).waitFor();
    if (mobile) await a.getByRole('button', { name: 'Ganti menu' }).click();
    await a.locator('[data-admin-tab="events"]:visible').first().waitFor();
    check('division admins do not see Pulse survey or Dampak program', (await a.locator('[data-admin-tab="pulse"], [data-admin-tab="impact"]').count()) === 0);
    await actx.close();
  }
} catch (err) {
  check('test ran to the end', false, err.stack?.slice(0, 900));
} finally {
  await browser.close().catch(() => {});
  try { process.kill(-vite.pid); } catch { /* already stopped */ }
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
