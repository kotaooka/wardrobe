import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, buildPage, launch, newContext, openApp, reload, count } from './helpers.mjs';
import { SEED } from './fixtures.mjs';

let server, browser, url;
before(async () => { server = await startServer(); browser = await launch(); url = server.url + buildPage('filters', SEED); });
after(async () => { await browser.close(); await server.close(); });

const opt = (f, v) => `#sideFacets .opt[data-f="${f}"][data-v="${v}"]`;
const n = async (page, f, v) => Number(await page.textContent(opt(f, v) + ' .n'));
const chips = page => page.$$eval('#chips .chip', cs => cs.map(c => c.dataset.f + ':' + c.dataset.v));

test('カテゴリ・色・ブランドの掛け合わせ（欄の中は「どれか」、欄どうしは「かつ」）と件数', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  assert.equal(await count(page), 13);
  assert.equal(await page.locator('#grid .card').count(), 12, '同じ物は ×N で 1 枚');
  assert.match(await page.textContent('#grid'), /×2/);

  await page.click(opt('cat', 'ボトムス'));
  assert.equal(await count(page), 4);
  assert.equal(await n(page, 'color', 'ブラック'), 1);
  assert.equal(await n(page, 'color', 'ネイビー'), 1);
  assert.equal(await n(page, 'color', 'ダークグレー'), 2);
  assert.equal(await n(page, 'cat', 'Tシャツ・カットソー'), 3, '同じ欄の件数はその欄以外の条件で数える');

  await page.click(opt('cat', 'シャツ'));
  assert.equal(await count(page), 5, '同じ欄の中は「どれか」');
  await page.click(opt('color', 'ブラック'));
  assert.equal(await count(page), 1);
  assert.equal(await n(page, 'cat', 'Tシャツ・カットソー'), 2);
  assert.equal(await n(page, 'cat', 'ボトムス'), 1);
  assert.equal(await n(page, 'cat', 'シャツ'), 0);
  assert.ok(await page.isDisabled(opt('cat', 'ニット')), '0 件の候補は押せない');
  assert.deepEqual(await chips(page), ['cat:ボトムス', 'cat:シャツ', 'color:ブラック']);

  await page.click('#chips .chip[data-f="color"][data-v="ブラック"]');
  assert.equal(await count(page), 5);
  assert.deepEqual(await chips(page), ['cat:ボトムス', 'cat:シャツ']);

  await page.click(opt('brand', 'GU'));
  assert.equal(await count(page), 2);
  await page.click(opt('size', 'M'));
  assert.equal(await count(page), 1);
  const names = await page.$$eval('#grid .card .nm', e => e.map(x => x.textContent));
  assert.deepEqual(names, ['イージーワイドパンツ']);

  await page.click('#chips [data-clear]');
  assert.equal(await count(page), 13);
  assert.deepEqual(await chips(page), []);
  await ctx.close();
});

test('絞り込みの状態が URL に入り、再読み込みで同じ一覧になる', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  await page.click(opt('cat', 'ボトムス'));
  await page.click(opt('brand', 'ユニクロ'));
  await page.selectOption('#sortSel', 'old');
  await page.fill('#q', 'ワイド');
  assert.equal(await count(page), 2);
  const u = new URL(page.url());
  assert.deepEqual(u.searchParams.getAll('cat'), ['ボトムス']);
  assert.deepEqual(u.searchParams.getAll('brand'), ['ユニクロ']);
  assert.equal(u.searchParams.get('sort'), 'old');
  assert.equal(u.searchParams.get('q'), 'ワイド');
  await reload(page);
  assert.equal(await count(page), 2);
  assert.deepEqual(await chips(page), ['cat:ボトムス', 'brand:ユニクロ']);
  assert.equal(await page.inputValue('#q'), 'ワイド');
  assert.equal(await page.inputValue('#sortSel'), 'old');
  const names = await page.$$eval('#grid .card .nm', e => e.map(x => x.textContent));
  assert.deepEqual(names, ['ワイドストレートパンツ', 'ワイドストレートパンツ']);
  const first = await page.$eval('#grid .card a', a => a.getAttribute('aria-label'));
  assert.match(first, /NAVY/);
  await ctx.close();
});

test('状態（持っている／手放した／すべて）', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url + '?status=gone');
  assert.equal(await count(page), 0);
  assert.match(await page.textContent('#grid'), /条件に合う服がありません/);
  await page.click('#sideFacets [data-status="all"]');
  assert.equal(await count(page), 13);
  assert.equal(new URL(page.url()).searchParams.get('status'), 'all');
  await ctx.close();
});
