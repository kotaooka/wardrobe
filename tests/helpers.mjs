import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGES = path.join(ROOT, 'test-results', 'pages');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.css': 'text/css' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');

export async function startServer() {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT) || /[\\/](data|\.git)[\\/]|wardrobe\.html$/.test(file)) { res.writeHead(403); res.end(); return; }
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(buf);
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  return { url: `http://127.0.0.1:${port}`, close: () => new Promise(r => server.close(r)) };
}

export function buildPage(name, seed = []) {
  const tpl = fs.readFileSync(path.join(ROOT, 'template.html'), 'utf8');
  if (!tpl.includes('const SEED = /*__DATA__*/[];')) throw new Error('SEED placeholder missing in template.html');
  const data = JSON.stringify(seed).replaceAll('</', '<\\/');
  fs.mkdirSync(PAGES, { recursive: true });
  fs.writeFileSync(path.join(PAGES, name + '.html'), tpl.replace('/*__DATA__*/[]', () => data));
  fs.writeFileSync(path.join(PAGES, 'blank.html'), '<!doctype html><meta charset="utf-8"><title>blank</title>');
  return `/test-results/pages/${name}.html`;
}

export async function launch() {
  return chromium.launch();
}

export async function newContext(browser, opts = {}) {
  const { width = 1280, height = 800, colorScheme = 'light', reducedMotion = 'reduce', ...rest } = opts;
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, reducedMotion, locale: 'ja-JP', timezoneId: 'Asia/Tokyo', ...rest });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.route(/image\.uniqlo\.com/, r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  return ctx;
}

export async function openApp(ctx, url) {
  const page = await ctx.newPage();
  page.on('pageerror', e => { page.__errors = (page.__errors || []).concat(String(e)); });
  page.on('dialog', d => d.accept());
  await page.goto(url);
  await page.waitForSelector('html[data-ready]', { state: 'attached' });
  return page;
}

export async function reload(page) {
  await page.reload();
  await page.waitForSelector('html[data-ready]', { state: 'attached' });
}

export function dbItems(page) {
  return page.evaluate(() => new Promise((res, rej) => {
    const r = indexedDB.open('wardrobe', 1);
    r.onerror = () => rej(r.error);
    r.onsuccess = () => {
      const q = r.result.transaction('items').objectStore('items').getAll();
      q.onsuccess = () => { res(q.result); r.result.close(); };
    };
  }));
}

export function dbMeta(page, key) {
  return page.evaluate(k => new Promise((res, rej) => {
    const r = indexedDB.open('wardrobe', 1);
    r.onerror = () => rej(r.error);
    r.onsuccess = () => {
      const q = r.result.transaction('meta').objectStore('meta').get(k);
      q.onsuccess = () => { res(q.result); r.result.close(); };
    };
  }), key);
}

export const count = async page => Number(await page.textContent('#count'));
export const cols = page => page.$eval('#grid', g => getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length);
