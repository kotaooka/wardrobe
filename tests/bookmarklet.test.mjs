import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, buildPage, launch, newContext, openApp, count } from './helpers.mjs';

let server, browser, appUrl;
before(async () => { server = await startServer(); browser = await launch(); appUrl = server.url + buildPage('bookmarklet', []); });
after(async () => { await browser.close(); await server.close(); });

const api = (items, total, next) => ({ status: 'ok', result: { items, pagination: { total, count: items.length, nextPageToken: next } } });
const p = (o) => ({ ecName: '試しの商品', l1Id: '900301', color: { displayCode: '09', name: 'BLACK' }, size: { name: 'M' }, sizeGender: 'MEN',
  pld: { name: '-' }, orderedAt: 1764500400, storeName: 'オンラインストア', quantity: 1, image: 'https://image.uniqlo.com/test/900301.jpg',
  price: { currency: { code: 'JPY', symbol: '¥' }, value: 1990 }, ...o });
const PAGE1 = [
  p({}),
  p({ ecName: '試しのパンツ', l1Id: '900302', color: { displayCode: '69', name: 'NAVY' }, size: { name: '79' }, pld: { name: '73' }, orderedAt: 1735657200 }),
];
const PAGE2 = [p({ price: undefined, ecName: '試しのソックス', l1Id: '900303', size: { name: '25-27' }, sizeGender: 'NO_GENDER', orderedAt: 1735650000, quantity: 3, storeName: '架空の町店' })];

async function bookmarkletCode(ctx) {
  const page = await openApp(ctx, appUrl);
  await page.click('#menuBtn');
  await page.click('#menu [data-menu="import"]');
  await page.waitForSelector('#importDlg[open]');
  const href = await page.getAttribute('#bmLink', 'href');
  assert.equal(await page.getAttribute('#bmLink', 'draggable'), 'true');
  await page.close();
  return decodeURIComponent(href.slice('javascript:'.length));
}

async function fakeSite(ctx, origin, pages, status = 200) {
  const requests = [];
  await ctx.route(origin + '/**', route => {
    const u = new URL(route.request().url());
    if (u.pathname === '/jp/api/commerce/v5/ja/purchases') {
      requests.push(u);
      if (status !== 200) return route.fulfill({ status, contentType: 'application/json', body: '{"status":"nok"}' });
      const off = u.searchParams.get('offset');
      const body = !off ? pages[0] : pages[off];
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    }
    return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><html lang="ja"><body><h1>購入履歴（試験用の偽ページ）</h1></body></html>' });
  });
  return requests;
}

test('ユニクロの購入履歴 API をたどって取り込みの JSON を作り、コピーしてアプリを開く', async () => {
  const ctx = await newContext(browser);
  const code = await bookmarkletCode(ctx);
  const origin = 'https://www.uniqlo.com';
  const requests = await fakeSite(ctx, origin, { 0: api(PAGE1, 3, '25'), 25: api(PAGE2, 3, null) });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: server.url });
  const site = await ctx.newPage();
  await site.goto(origin + '/jp/ja/member/purchase/history');
  await site.evaluate(code);
  await site.waitForFunction(() => /3件を集めました/.test(document.body.innerText));
  assert.equal(requests.length, 2);
  for (const u of requests) assert.equal(u.searchParams.get('limit'), '25');
  assert.equal(requests[0].searchParams.get('offset'), null);
  assert.equal(requests[1].searchParams.get('offset'), '25');

  const [popup] = await Promise.all([ctx.waitForEvent('page'), site.getByRole('button', { name: 'コピーしてアプリを開く' }).click()]);
  await popup.waitForLoadState();
  const json = JSON.parse(await popup.evaluate(() => navigator.clipboard.readText()));
  assert.equal(json.app, 'wardrobe-import');
  assert.equal(json.version, 1);
  assert.equal(json.brand, 'UNIQLO');
  assert.deepEqual(json.items[0], { brand: 'UNIQLO', name: '試しの商品', code: '900301', colorCode: '09', colorName: 'BLACK', size: 'MEN M', gender: 'MEN', sizeLabel: 'M',
    length: '', date: '2025-11-30', store: 'オンラインストア', quantity: 1, image: 'https://image.uniqlo.com/test/900301.jpg?width=600', price: 1990 });
  assert.equal(json.items[1].length, '73');
  assert.equal(json.items[1].size, 'MEN 79');
  assert.equal(json.items[1].date, '2025-01-01', '秒の時刻を日本時間の日付にする');
  assert.equal(json.items[2].size, '25-27', 'NO_GENDER はサイズの前に付けない');
  assert.equal(json.items[2].gender, '');
  assert.equal(json.items[2].date, '2024-12-31');
  assert.equal(json.items[2].quantity, 3);
  assert.equal(json.items[2].price, null, '金額が無ければ null');

  await popup.waitForLoadState();
  assert.equal(new URL(popup.url()).pathname, new URL(appUrl).pathname);
  await popup.waitForSelector('#importDlg[open]');
  await popup.click('#impPaste');
  await popup.waitForFunction(() => /新しく追加\s*3\s*件/.test(document.querySelector('#impInfo').textContent));
  await popup.click('#impGo');
  await popup.waitForSelector('#importDlg:not([open])', { state: 'attached' });
  assert.equal(await count(popup), 3);
  await ctx.close();
});

test('GU のページでは brand を GU にする', async () => {
  const ctx = await newContext(browser);
  const code = await bookmarkletCode(ctx);
  const origin = 'https://www.gu-global.com';
  await fakeSite(ctx, origin, { 0: api([p({})], 1, null) });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: server.url });
  const site = await ctx.newPage();
  await site.goto(origin + '/jp/ja/member/purchase/history');
  await site.evaluate(code);
  await site.waitForFunction(() => /1件を集めました/.test(document.body.innerText));
  const [popup] = await Promise.all([ctx.waitForEvent('page'), site.getByRole('button', { name: 'コピーしてアプリを開く' }).click()]);
  await popup.waitForLoadState();
  const json = JSON.parse(await popup.evaluate(() => navigator.clipboard.readText()));
  assert.equal(json.brand, 'GU');
  assert.equal(json.items[0].brand, 'GU');
  await popup.close();
  await ctx.close();
});

test('ほかのサイトやログインしていないときは、理由を出す', async () => {
  const ctx = await newContext(browser);
  const code = await bookmarkletCode(ctx);
  await fakeSite(ctx, 'https://example.com', {});
  const other = await ctx.newPage();
  await other.goto('https://example.com/');
  await other.evaluate(code);
  await other.waitForFunction(() => /ユニクロ・GU の購入履歴のページで/.test(document.body.innerText));

  const reqs = await fakeSite(ctx, 'https://www.uniqlo.com', {}, 401);
  const site = await ctx.newPage();
  await site.goto('https://www.uniqlo.com/jp/ja/member/purchase/history');
  await site.evaluate(code);
  await site.waitForFunction(() => /ログイン/.test(document.body.innerText));
  assert.equal(reqs.length, 1);
  assert.equal(await site.getByRole('button', { name: 'コピーしてアプリを開く' }).count(), 0);
  await ctx.close();
});

test('クリップボードに書けないときは、選択した文字の欄を出す', async () => {
  const ctx = await newContext(browser);
  const code = await bookmarkletCode(ctx);
  const origin = 'https://www.uniqlo.com';
  await fakeSite(ctx, origin, { 0: api([p({})], 1, null) });
  const site = await ctx.newPage();
  await site.goto(origin + '/jp/ja/member/purchase/history');
  await site.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) } }); document.execCommand = () => false; });
  await site.evaluate(code);
  await site.waitForFunction(() => /1件を集めました/.test(document.body.innerText));
  await site.getByRole('button', { name: 'コピーしてアプリを開く' }).click();
  const ta = site.locator('#wardrobe-import-overlay textarea');
  await ta.waitFor();
  const v = JSON.parse(await ta.inputValue());
  assert.equal(v.items.length, 1);
  assert.equal(await site.evaluate(() => { const t = document.querySelector('#wardrobe-import-overlay textarea'); return t.selectionEnd - t.selectionStart === t.value.length; }), true);
  await ctx.close();
});
