// Headless Chrome (ANGLE/Metal) self-verification for dist-wall/index.html
// usage: node scripts/verify.mjs [all|quick|<scenarioName,...>]
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'dist-wall', 'index.html');
const outDir = path.join(root, 'shots');
fs.mkdirSync(outDir, { recursive: true });
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const mode = process.argv[2] || 'all';

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--use-gl=angle', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=1440,810',
    '--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader=false', '--hide-scrollbars'],
  defaultViewport: { width: 1440, height: 810, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
const consoleMsgs = [];
const external = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning' || m.type() === 'warn') consoleMsgs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => consoleMsgs.push(`[pageerror] ${e.message}`));
page.on('request', (r) => { const u = r.url(); if (!/^(file|data|blob|about):/.test(u)) external.push(u); });

const t0 = Date.now();
await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
await page.waitForFunction('window.__dioramaReady === true', { timeout: 120000 });
const loadMs = Date.now() - t0;
const gl = await page.evaluate(() => {
  const c = document.createElement('canvas').getContext('webgl2');
  const ext = c && c.getExtension('WEBGL_debug_renderer_info');
  return ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
});

async function stats(buf) {
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let white = 0, sum = 0, n = 0, nan = 0;
    for (let i = 0; i < d.length; i += 16) {
      const r = d[i], gg = d[i + 1], bb = d[i + 2];
      if (r > 248 && gg > 248 && bb > 248) white++;
      if (r === 0 && gg === 0 && bb === 0) nan++;
      sum += 0.2126 * r + 0.7152 * gg + 0.0722 * bb; n++;
    }
    return { whiteFrac: +(white / n).toFixed(5), meanLum: +(sum / n).toFixed(1), blackFrac: +(nan / n).toFixed(4) };
  }, buf.toString('base64'));
}

const S = (o) => page.evaluate((o) => window.__setDioramaState(o), o);
const A = (dt) => page.evaluate((dt) => window.__advanceSimulation(dt), dt);
const results = [];
async function shot(name, setup, settle = 3) {
  await S({ time: 12 });
  await setup();
  await A(settle);
  await new Promise((r) => setTimeout(r, 350));
  const m = await page.evaluate(() => window.__getDioramaMetrics());
  const buf = await page.screenshot({ type: 'png' });
  fs.writeFileSync(path.join(outDir, name + '.png'), buf);
  const st = await stats(buf);
  results.push({ name, ...st, m });
  console.log(name.padEnd(30), JSON.stringify({ ...st, tris: m.triangles, calls: m.drawCalls, era: m.era, eraP: m.eraProgress, view: m.view, zone: m.activeZone, w: m.weather, ex: m.explodeProgress, callouts: m.calloutCount, ov: m.calloutOverlaps, oob: m.calloutOutOfBounds, hud: m.calloutHudOverlaps }));
}

const base = { exploded: false, explodeProgress: 0, ceremony: false, hoveredZone: null, autoOrbit: false };
const zones = ['cotco', 'doanmon', 'sanchau', 'kinhthien', 'haulau', 'khaoco'];
const scen = [];
for (const w of ['autumn', 'night', 'drizzle']) {
  scen.push([`overview_present_${w}`, () => S({ ...base, weather: w, view: 'overview', era: 'present', eraProgress: 0 })]);
  scen.push([`overview_past_${w}`, () => S({ ...base, weather: w, view: 'overview', era: 'past', eraProgress: 1 })]);
}
scen.push(['overview_resurrect_35', () => S({ ...base, weather: 'autumn', view: 'overview', eraProgress: 0.35 })]);
scen.push(['overview_resurrect_65', () => S({ ...base, weather: 'autumn', view: 'overview', eraProgress: 0.65 })]);
scen.push(['overview_hover_kinhthien', () => S({ ...base, weather: 'autumn', view: 'overview', eraProgress: 0, hoveredZone: 'kinhthien' })]);
for (const z of zones) {
  scen.push([`detail_${z}_present`, () => S({ ...base, weather: 'autumn', activeZone: z, view: 'detail', eraProgress: 0 })]);
  scen.push([`detail_${z}_past`, () => S({ ...base, weather: 'autumn', activeZone: z, view: 'detail', era: 'past', eraProgress: 1 })]);
}
scen.push(['detail_kinhthien_night_past', () => S({ ...base, weather: 'night', activeZone: 'kinhthien', view: 'detail', eraProgress: 1 })]);
scen.push(['detail_khaoco_drizzle', () => S({ ...base, weather: 'drizzle', activeZone: 'khaoco', view: 'detail', eraProgress: 0 })]);
scen.push(['explode_overview_past', () => S({ ...base, weather: 'autumn', activeZone: null, view: 'explode', exploded: true, eraProgress: 1 })]);
scen.push(['explode_overview_present', () => S({ ...base, weather: 'autumn', activeZone: null, view: 'explode', exploded: true, eraProgress: 0 })]);
for (const z of zones) scen.push([`explode_${z}_past`, () => S({ ...base, weather: 'autumn', activeZone: z, view: 'explode', exploded: true, eraProgress: 1 })]);
scen.push(['explode_khaoco_night', () => S({ ...base, weather: 'night', activeZone: 'khaoco', view: 'explode', exploded: true, eraProgress: 0 })]);
scen.push(['ceremony_night_past', () => S({ ...base, weather: 'night', activeZone: 'sanchau', view: 'detail', eraProgress: 1, ceremony: true })]);

let list = scen;
if (mode === 'quick') list = scen.filter(([n]) => /^overview_(present|past)_autumn$|detail_kinhthien_past|explode_overview_past/.test(n));
else if (mode !== 'all') { const names = mode.split(','); list = scen.filter(([n]) => names.some((k) => n.includes(k))); }

for (const [n, f] of list) await shot(n, f, 3.2);

// audio level check
let audioM = null;
if (mode === 'all' || mode.includes('audio')) {
  await page.evaluate(() => window.__releaseManual());
  await page.keyboard.press('KeyM');
  await new Promise((r) => setTimeout(r, 9000));
  audioM = await page.evaluate(() => window.__getDioramaMetrics().audio);
  console.log('audio', JSON.stringify(audioM));
}
// real-time fps sample
await page.evaluate(() => { window.__releaseManual(); window.__setDioramaState({ view: 'overview', eraProgress: 1, weather: 'autumn', exploded: false, explodeProgress: 0 }); });
await new Promise((r) => setTimeout(r, 3000));
const live = await page.evaluate(() => window.__getDioramaMetrics());

const report = { gl, loadMs, consoleMsgs, externalRequests: external, audio: audioM, liveFps: live.fps, assemblies: live.assemblies, leafCards: live.leafCards, results };
fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
console.log('\nGL:', gl, '| load', loadMs, 'ms | live fps', live.fps, '| assemblies', live.assemblies, '| leaves', live.leafCards);
console.log('console errors/warnings:', consoleMsgs.length ? consoleMsgs : 'none');
console.log('external requests:', external.length ? external : 'none');
await browser.close();
