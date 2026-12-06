import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, buildPage, launch, newContext, openApp } from './helpers.mjs';
import { SEED } from './fixtures.mjs';

let server, browser, url;
before(async () => { server = await startServer(); browser = await launch(); url = server.url + buildPage('size', SEED); });
after(async () => { await browser.close(); await server.close(); });

test('適正サイズ：今と同じ計算でおすすめを出す', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  await page.click('.top [data-tab="size"]');
  const boxes = await page.$$eval('#sizeBoxes .sbox', bs => bs.map(b => ({ h: b.querySelector('h3').textContent, rec: b.querySelector('.rec')?.firstChild?.textContent })));
  const by = h => boxes.find(b => b.h === h);
  assert.equal(by('トップス（ふつうのシルエット）').rec, 'M');
  assert.equal(by('ボトムス（ウエスト）').rec, '82');
  assert.equal(by('股下（丈）').rec, '73');
  assert.equal(by('靴下').rec, '25-27');
  assert.equal(await page.locator('#waistChart svg circle').count(), 3);
  assert.ok((await page.locator('#famTable tbody tr').count()) > 5);
  await ctx.close();
});

test('購入履歴：新しい順にすべての購入を並べる', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  await page.click('.top [data-tab="history"]');
  assert.equal(await page.locator('#histTable tbody tr').count(), 13);
  assert.match(await page.textContent('#histTable tbody tr'), /2026\.10\.30/);
  await ctx.close();
});
