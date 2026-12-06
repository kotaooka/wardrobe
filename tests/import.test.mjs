import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, buildPage, launch, newContext, openApp, reload, dbItems, count } from './helpers.mjs';
import { SEED, SEED_ROWS, withIds, importItem } from './fixtures.mjs';

let server, browser, url, emptyUrl;
before(async () => { server = await startServer(); browser = await launch(); url = server.url + buildPage('import', SEED); emptyUrl = server.url + buildPage('import-empty', []); });
after(async () => { await browser.close(); await server.close(); });

const IMG = 'https://image.uniqlo.com/test/goods_09_900101.jpg?width=600';
const ITEMS = [
  importItem('UNIQLO', 'スフレヤーンクルーネックセーター', '900101', '09', 'BLACK', 'MEN', 'M', '', '2026-11-07', IMG),
  importItem('UNIQLO', 'スフレヤーンクルーネックセーター', '900101', '09', 'BLACK', 'MEN', 'M', '', '2026-11-07', IMG),
  importItem('UNIQLO', 'スマートアンクルパンツ', '900102', '69', 'NAVY', 'MEN', '79', '70', '2025-02-14', null),
  { ...importItem('UNIQLO', 'エアリズムコットンT', '900103', '00', 'WHITE', '', 'L', '', '2026-12-01', IMG), quantity: 2 },
];
const payload = items => JSON.stringify({ app: 'wardrobe-import', version: 1, brand: 'UNIQLO', items });

async function openImport(page) {
  await page.click('#menuBtn');
  await page.click('#menu [data-menu="import"]');
  await page.waitForSelector('#importDlg[open]');
}

test('貼り付けた内容から wardrobe.py と同じ ID で服を追加する', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, emptyUrl);
  await openImport(page);
  const href = await page.getAttribute('#bmLink', 'href');
  assert.match(href, /^javascript:/);
  assert.match(await page.textContent('#importDlg'), /ブックマークバー/);
  assert.match(await page.textContent('#importDlg'), /wardrobe\.py/);
  assert.ok(await page.isDisabled('#impGo'));
  await page.fill('#impText', payload([...ITEMS].reverse()));
  await page.waitForFunction(() => /新しく追加\s*4\s*件/.test(document.querySelector('#impInfo').textContent));
  assert.match(await page.textContent('#impInfo'), /取り込み済み\s*0\s*件/);
  await page.click('#impGo');
  await page.waitForSelector('#importDlg:not([open])', { state: 'attached' });
  assert.equal(await count(page), 4);
  await reload(page);
  const got = await dbItems(page);
  const expected = withIds(ITEMS).map(i => i.id).sort();
  assert.deepEqual(got.map(i => i.id).sort(), expected);
  assert.ok(expected.includes('UNIQLO|900101|09|MEN M||2026-11-07|1'));
  assert.ok(expected.includes('UNIQLO|900101|09|MEN M||2026-11-07|2'));
  assert.ok(expected.includes('UNIQLO|900103|00|L||2026-12-01|1'));
  const pants = got.find(i => i.code === '900102');
  assert.equal(pants.brand, 'ユニクロ');
  assert.equal(pants.size, '79');
  assert.equal(pants.length, '70');
  assert.equal(pants.category, 'ボトムス');
  assert.equal(pants.source, 'purchase');
  assert.equal(pants.status, 'own');
  const sweater = got.find(i => i.code === '900101');
  assert.equal(sweater.image, IMG);
  assert.equal(got.find(i => i.code === '900103').image, IMG);
  assert.equal(await page.locator('#grid .card img[src^="https://image.uniqlo.com/"]').count(), 2);
  assert.equal(await page.locator('#grid .card img.shop').count(), 2, 'ユニクロ・GU の商品写真は枠いっぱいに出す');
  const fill = await page.locator('#grid .card img.shop').first().evaluate(img => { const a = img.getBoundingClientRect(), b = img.parentElement.getBoundingClientRect(); return Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1; });
  assert.ok(fill);

  await openImport(page);
  await page.fill('#impText', payload(ITEMS));
  await page.waitForFunction(() => /取り込み済み\s*4\s*件/.test(document.querySelector('#impInfo').textContent));
  assert.match(await page.textContent('#impInfo'), /新しく追加\s*0\s*件/);
  assert.ok(await page.isDisabled('#impGo'));
  await page.keyboard.press('Escape');

  await page.click('#grid .card a[data-id="UNIQLO|900102|69|MEN 79|70|2025-02-14|1"]');
  await page.click('#detail [data-act="delete"]');
  await page.waitForSelector('#detail:not([open])', { state: 'attached' });
  assert.equal(await count(page), 3);
  await openImport(page);
  await page.fill('#impText', payload(ITEMS));
  await page.waitForFunction(() => /取り込み済み\s*4\s*件/.test(document.querySelector('#impInfo').textContent));
  assert.ok(await page.isDisabled('#impGo'));
  await reload(page);
  assert.equal(await count(page), 3, '削除した服は戻さない');
  await ctx.close();
});

test('PDF から作った服（SEED）と同じ購入は取り込み済みとして数える', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  const tees = SEED_ROWS.filter(r => r.code === '900001').map(r => importItem(r.brand, r.name, r.code, r.colorCode, r.colorName, r.gender, r.sizeLabel, r.length, r.date, null));
  const fresh = importItem('GU', 'スウェットパーカ', '900201', '03', 'GRAY', 'MEN', 'L', '', '2026-11-20', null);
  await openImport(page);
  await page.fill('#impText', JSON.stringify({ app: 'wardrobe-import', version: 1, brand: 'UNIQLO', items: [...tees, fresh] }));
  await page.waitForFunction(() => /新しく追加\s*1\s*件/.test(document.querySelector('#impInfo').textContent));
  assert.match(await page.textContent('#impInfo'), /取り込み済み\s*3\s*件/);
  await page.click('#impGo');
  await page.waitForSelector('#importDlg:not([open])', { state: 'attached' });
  assert.equal(await count(page), 14);
  const ids = (await dbItems(page)).map(i => i.id);
  assert.ok(ids.includes('GU|900201|03|MEN L||2026-11-20|1'));
  await ctx.close();
});

test('違う内容を貼り付けたら、理由を出して取り込まない', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, emptyUrl);
  await openImport(page);
  for (const bad of ['こんにちは', '{"foo":1}', '[1,2,3]', JSON.stringify({ app: 'wardrobe-import', version: 1, items: [{ name: 'x' }] })]) {
    await page.fill('#impText', bad);
    await page.waitForFunction(() => document.querySelector('#impErr').textContent.trim().length > 0 && !document.querySelector('#impErr').hidden);
    assert.ok(await page.isDisabled('#impGo'), bad);
  }
  await page.fill('#impText', payload([]));
  await page.waitForFunction(() => /0 件/.test(document.querySelector('#impErr').textContent));
  assert.ok(await page.isDisabled('#impGo'));
  await page.keyboard.press('Escape');
  assert.equal(await count(page), 0);
  assert.deepEqual(await dbItems(page), []);
  await ctx.close();
});

test('#import で開くと取り込みの画面が開き、クリップボードから貼り付けられる', async () => {
  const ctx = await newContext(browser);
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: server.url });
  const page = await openApp(ctx, emptyUrl + '#import');
  await page.waitForSelector('#importDlg[open]');
  assert.ok(!page.url().includes('#import'));
  await page.evaluate(t => navigator.clipboard.writeText(t), payload(ITEMS));
  await page.click('#impPaste');
  await page.waitForFunction(() => /新しく追加\s*4\s*件/.test(document.querySelector('#impInfo').textContent));
  await page.click('#impGo');
  await page.waitForSelector('#importDlg:not([open])', { state: 'attached' });
  assert.equal(await count(page), 4);
  await ctx.close();
});
