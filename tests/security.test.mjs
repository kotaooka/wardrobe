import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, buildPage, launch, newContext, openApp, reload, dbItems } from './helpers.mjs';
import { importItem } from './fixtures.mjs';

let server, browser, emptyUrl;
before(async () => { server = await startServer(); browser = await launch(); emptyUrl = server.url + buildPage('security-empty', []); });
after(async () => { await browser.close(); await server.close(); });

const XSS = '<img src=x onerror="window.__xss=1">';
const payload = items => JSON.stringify({ app: 'wardrobe-import', version: 1, brand: 'UNIQLO', items });

async function importText(page, text) {
  await page.click('#menuBtn');
  await page.click('#menu [data-menu="import"]');
  await page.waitForSelector('#importDlg[open]');
  await page.fill('#impText', text);
  await page.waitForFunction(() => !document.querySelector('#impGo').disabled);
  await page.click('#impGo');
  await page.waitForSelector('#importDlg:not([open])', { state: 'attached' });
}

test('取り込んだサイズに HTML が入っていても、適正サイズの画面で実行されず文字として出る', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, emptyUrl);
  await importText(page, payload([
    importItem('UNIQLO', '試しのテーラードジャケット', '900201', '09', 'BLACK', '', XSS, '', '2026-11-10', null),
    importItem('UNIQLO', '試しのテーラードジャケット', '900201', '09', 'BLACK', 'MEN', 'L', '', '2026-11-01', null),
  ]));
  await page.click('.top [data-tab="size"]');
  await page.waitForSelector('#tab-size:not([hidden])');
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.__xss), undefined);
  assert.match(await page.textContent('#tab-size'), /<img src=x/);
  await ctx.close();
});

test('バックアップの購入日に HTML が入っていても、どの画面でも実行されない', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, emptyUrl);
  const item = { id: 'm-1', source: 'manual', brand: 'GU', name: '試しのシャツ', category: 'シャツ', colorName: 'WHITE', size: 'M', length: '',
    date: XSS, store: '', code: '', image: null, imageApprox: false, status: 'own', fit: '', note: '' };
  const backup = { version: 1, exportedAt: '2026-12-06T00:00:00Z', items: [item, { ...item, id: 'm-2', size: 'L' }] };
  await page.click('#menuBtn');
  await page.setInputFiles('#restoreInput', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await page.waitForFunction(() => document.querySelector('#count').textContent === '2');
  for (const tab of ['history', 'size']) {
    await page.click(`.top [data-tab="${tab}"]`);
    await page.waitForSelector(`#tab-${tab}:not([hidden])`);
  }
  await page.click('.top [data-tab="wardrobe"]');
  await page.click('#grid .card a');
  await page.waitForSelector('#detail[open]');
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.__xss), undefined);
  await ctx.close();
});

test('同じ服をまとめて編集しても、1 着ずつの写真は変わらない', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, emptyUrl);
  const A = 'https://image.uniqlo.com/test/a.jpg?width=600', B = 'https://image.uniqlo.com/test/b.jpg?width=600';
  await importText(page, payload([
    importItem('UNIQLO', '試しのスウェット', '900301', '09', 'BLACK', 'MEN', 'M', '', '2026-11-10', A),
    importItem('UNIQLO', '試しのスウェット', '900301', '09', 'BLACK', 'MEN', 'M', '', '2025-11-10', B),
  ]));
  await page.click('#grid .card a');
  await page.waitForSelector('#detail[open]');
  await page.click('#detail [data-act="edit"]');
  await page.waitForSelector('#formDlg[open]');
  await page.fill('#itemForm [name="note"]', 'メモを足した');
  await page.click('#saveForm');
  await page.waitForSelector('#formDlg:not([open])', { state: 'attached' });
  await reload(page);
  const got = (await dbItems(page)).sort((a, b) => b.date.localeCompare(a.date));
  assert.deepEqual(got.map(i => i.note), ['メモを足した', 'メモを足した']);
  assert.deepEqual(got.map(i => i.image), [A, B]);
  await ctx.close();
});
