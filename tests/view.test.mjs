import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, buildPage, launch, newContext, openApp, reload, cols } from './helpers.mjs';
import { SEED } from './fixtures.mjs';

let server, browser, url;
before(async () => { server = await startServer(); browser = await launch(); url = server.url + buildPage('view', SEED); });
after(async () => { await browser.close(); await server.close(); });

test('PC：大 3 列・小 6 列・リスト 1 列。再読み込みしても覚えている', async () => {
  const ctx = await newContext(browser, { width: 1280, height: 800, reducedMotion: 'no-preference' });
  const page = await openApp(ctx, url);
  assert.equal(await cols(page), 3);
  await page.click('.views button[data-view="small"]');
  assert.equal(await cols(page), 6);
  await page.click('.views button[data-view="list"]');
  assert.equal(await cols(page), 1);
  assert.equal(await page.getAttribute('.views button[data-view="list"]', 'aria-pressed'), 'true');
  await reload(page);
  assert.equal(await cols(page), 1);
  assert.equal(await page.getAttribute('.views button[data-view="list"]', 'aria-pressed'), 'true');
  await page.click('.views button[data-view="small"]');
  await reload(page);
  assert.equal(await cols(page), 6);
  await ctx.close();
});

test('スマホ：大 1 列・小 3 列', async () => {
  const ctx = await newContext(browser, { width: 375, height: 812 });
  const page = await openApp(ctx, url);
  await page.click('.views button[data-view="large"]');
  assert.equal(await cols(page), 1);
  await page.click('.views button[data-view="small"]');
  assert.equal(await cols(page), 3);
  await ctx.close();
});
