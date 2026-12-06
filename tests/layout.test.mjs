import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, buildPage, launch, newContext, openApp } from './helpers.mjs';
import { SEED } from './fixtures.mjs';

let server, browser, url;
before(async () => { server = await startServer(); browser = await launch(); url = server.url + buildPage('layout', SEED); });
after(async () => { await browser.close(); await server.close(); });

const noHScroll = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

describe('スマホ幅 375px', () => {
  for (const colorScheme of ['light', 'dark']) {
    test(`横スクロールが出ない（端末が ${colorScheme}）`, async () => {
      const ctx = await newContext(browser, { width: 375, height: 812, colorScheme });
      const page = await openApp(ctx, url);
      assert.ok(await noHScroll(page), 'ワードローブ');
      assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(255, 255, 255)', 'ダーク設定でもライトの見た目');
      for (const v of ['large', 'small', 'list']) { await page.click(`.views button[data-view="${v}"]`); assert.ok(await noHScroll(page), v); }
      await page.click('.tabbar [data-tab="size"]');
      assert.ok(await page.isVisible('#tab-size'));
      assert.ok(await noHScroll(page), '適正サイズ');
      await page.click('.tabbar [data-tab="history"]');
      assert.ok(await page.isVisible('#tab-history'));
      assert.ok(await noHScroll(page), '購入履歴');
      await page.click('.tabbar [data-tab="wardrobe"]');
      await page.click('#grid .card a');
      await page.waitForSelector('#detail[open]');
      assert.ok(await noHScroll(page), '詳細');
      assert.deepEqual(page.__errors || [], []);
      await ctx.close();
    });
  }

  test('下にタブバーと「＋ 服を追加」、上に絞り込みと並び順が出る', async () => {
    const ctx = await newContext(browser, { width: 375, height: 812 });
    const page = await openApp(ctx, url);
    assert.ok(await page.isVisible('.tabbar'));
    assert.ok(await page.isVisible('.fab'));
    assert.ok(await page.isVisible('#mFilter'));
    assert.ok(await page.isVisible('#mSort'));
    assert.ok(!(await page.isVisible('.top .tabs')));
    assert.ok(!(await page.isVisible('.side')));
    await page.click('#mFilter');
    await page.waitForSelector('#filterSheet[open]');
    await page.click('#sheetFacets .opt[data-f="cat"][data-v="ボトムス"]');
    assert.equal(await page.textContent('#mBadge'), '1');
    await page.click('#filterSheet [data-close].primary');
    await page.waitForSelector('#filterSheet:not([open])', { state: 'attached' });
    assert.equal(await page.textContent('#count'), '4');
    await page.click('#mSort');
    await page.waitForSelector('#sortSheet[open]');
    await page.click('#sortList [data-sort="old"]');
    await page.waitForSelector('#sortSheet:not([open])', { state: 'attached' });
    assert.match(await page.textContent('#grid .card .nm'), /スラックス/);
    await ctx.close();
  });
});

describe('PC 幅 1280px', () => {
  test('上のタブと左の絞り込みが出て、下のタブバーは出ない', async () => {
    const ctx = await newContext(browser, { width: 1280, height: 800 });
    const page = await openApp(ctx, url);
    assert.ok(await page.isVisible('.top .tabs'));
    assert.ok(await page.isVisible('.side'));
    assert.ok(!(await page.isVisible('.tabbar')));
    assert.ok(!(await page.isVisible('.fab')));
    assert.ok(await page.isVisible('.top .addbtn'));
    await page.click('.top [data-tab="size"]');
    assert.ok(await page.isVisible('#tab-size'));
    assert.ok(!(await page.isVisible('#tab-wardrobe')));
    await page.reload(); await page.waitForSelector('html[data-ready]');
    assert.ok(await page.isVisible('#tab-size'), 'タブは再読み込みしても同じ');
    await ctx.close();
  });

  test('ユニクロと同じ端末の書体を使い、Web フォントは読み込まない。SEED の行が残っている', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync(new URL('../template.html', import.meta.url), 'utf8');
    assert.ok(src.includes('const SEED = /*__DATA__*/[];'));
    assert.match(src, /--jp:"Hiragino Kaku Gothic Pro", "Hiragino Sans", Meiryo,/);
    assert.doesNotMatch(src, /fonts\.googleapis|@font-face/);
    assert.doesNotMatch(src.replace('accept="image/*"', ''), /\/\*(?!__DATA__\*\/)[\s\S]*?\*\//, 'コメントを書かない');
    assert.doesNotMatch(src, /<!--/, 'コメントを書かない');
  });
});
