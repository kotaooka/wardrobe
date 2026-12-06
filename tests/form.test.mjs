import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, buildPage, launch, newContext, openApp, reload, dbItems, count } from './helpers.mjs';

let server, browser, url;
before(async () => { server = await startServer(); browser = await launch(); url = server.url + buildPage('form', []); });
after(async () => { await browser.close(); await server.close(); });

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEklEQVR4nGP4z8DwHwyRWAwMAEevB/m0J9IIAAAAAElFTkSuQmCC', 'base64');

test('空のワードローブに服を写真つきで手で追加でき、再読み込みしても残る', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  assert.equal(await count(page), 0);
  assert.match(await page.textContent('#grid'), /購入履歴を取り込む/);
  await page.click('.top .addbtn');
  await page.waitForSelector('#formDlg[open]');
  await page.fill('#itemForm [name="name"]', '試しのオックスフォードシャツ');
  assert.equal(await page.inputValue('#itemForm [name="category"]'), 'シャツ');
  await page.fill('#itemForm [name="brand"]', 'GU');
  await page.fill('#itemForm [name="colorName"]', 'WHITE');
  await page.fill('#itemForm [name="size"]', 'L');
  await page.fill('#itemForm [name="date"]', '2026-11-01');
  await page.setInputFiles('#photoInput', { name: 'p.png', mimeType: 'image/png', buffer: PNG });
  await page.waitForSelector('#formPh img');
  await page.click('#saveForm');
  await page.waitForSelector('#formDlg:not([open])', { state: 'attached' });
  assert.equal(await count(page), 1);
  await reload(page);
  assert.equal(await count(page), 1);
  const [it] = await dbItems(page);
  assert.equal(it.source, 'manual');
  assert.equal(it.category, 'シャツ');
  assert.equal(it.size, 'L');
  assert.match(it.image, /^data:image\/jpeg/);
  assert.match(await page.textContent('#grid .card .when'), /手動/);
  await ctx.close();
});

test('名前が空なら保存しない', async () => {
  const ctx = await newContext(browser, { width: 375, height: 812 });
  const page = await openApp(ctx, url);
  await page.click('.fab');
  await page.waitForSelector('#formDlg[open]');
  await page.click('#saveForm');
  assert.ok(await page.isVisible('#formDlg'));
  assert.equal(await count(page), 0);
  await ctx.close();
});
