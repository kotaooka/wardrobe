import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, startServer, buildPage, launch, newContext, openApp, reload, dbItems, count } from './helpers.mjs';

let server, browser, url;
before(async () => { server = await startServer(); browser = await launch(); url = server.url + buildPage('demo', []); });
after(async () => { await browser.close(); await server.close(); });

test('docs/screenshot-demo.js をコンソールで実行すると架空のデータを表示し、保存はしない', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  const src = fs.readFileSync(path.join(ROOT, 'docs', 'screenshot-demo.js'), 'utf8');
  assert.equal(await page.evaluate(src), 28);
  assert.equal(await count(page), 27);
  await page.click('#grid .card a');
  await page.waitForSelector('#detail[open]');
  assert.deepEqual(page.__errors || [], []);
  assert.deepEqual(await dbItems(page), []);
  await reload(page);
  assert.equal(await count(page), 0);
  await ctx.close();
});
