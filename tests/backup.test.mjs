import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, startServer, buildPage, launch, newContext, openApp, reload, dbItems, count } from './helpers.mjs';
import { SEED } from './fixtures.mjs';

let server, browser, url, emptyUrl;
before(async () => { server = await startServer(); browser = await launch(); url = server.url + buildPage('backup', SEED); emptyUrl = server.url + buildPage('backup-empty', []); });
after(async () => { await browser.close(); await server.close(); });

test('バックアップを書き出して、別のブラウザで読み込むと同じになる', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  const id = SEED[0].id;
  await page.click(`#grid .card a[data-id="${id}"]`);
  await page.click(`#dBody .unit[data-id="${id}"] [data-fit="small"]`);
  await page.waitForSelector(`#dBody .unit[data-id="${id}"] [data-fit="small"][aria-pressed="true"]`);
  await page.click(`#dBody .unit[data-id="${id}"] [data-gone]`);
  await page.waitForSelector(`#dBody .unit[data-id="${id}"] [data-gone][aria-pressed="true"]`);
  await page.keyboard.press('Escape');
  await page.click('#menuBtn');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#menu [data-menu="export"]')]);
  assert.match(dl.suggestedFilename(), /^wardrobe-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const file = path.join(ROOT, 'test-results', 'backup-roundtrip.json');
  await dl.saveAs(file);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(data.version, 1);
  assert.ok(data.exportedAt);
  assert.equal(data.items.length, 13);
  await ctx.close();

  const ctx2 = await newContext(browser);
  const p2 = await openApp(ctx2, emptyUrl);
  assert.equal(await count(p2), 0);
  await p2.click('#menuBtn');
  assert.ok(await p2.isVisible('#menu [data-menu="restore"]'));
  await p2.setInputFiles('#restoreInput', file);
  await p2.waitForFunction(() => document.querySelector('#count').textContent === '12');
  await reload(p2);
  await p2.click('#sideFacets [data-status="all"]');
  assert.equal(await count(p2), 13);
  const it = (await dbItems(p2)).find(i => i.id === id);
  assert.equal(it.fit, 'small');
  assert.equal(it.status, 'gone');
  await ctx2.close();
});

test('バックアップでないファイルは読み込まない', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, emptyUrl);
  await page.setInputFiles('#restoreInput', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
  await page.waitForFunction(() => /読めませんでした/.test(document.querySelector('#toast').textContent));
  assert.equal(await count(page), 0);
  await ctx.close();
});
