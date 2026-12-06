import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, buildPage, launch, newContext, openApp, reload, dbItems } from './helpers.mjs';
import { withIds, importItem } from './fixtures.mjs';

let server, browser, url, emptyUrl;

const r = (name, code, colorCode, date, price) => ({
  brand: 'UNIQLO', name, code, color: colorCode, size: 'MEN M', length: '', date, store: 'オンラインストア',
  colorCode, colorName: 'BLACK', gender: 'MEN', sizeLabel: 'M', discontinued: false, image: null, imageApprox: false,
  ...(price == null ? {} : { price }),
});
const ROWS = [
  r('クルーネックTシャツ', '910001', '09', '2026-10-12', 1500),
  r('クルーネックTシャツ', '910001', '09', '2026-10-12', 1500),
  r('ワイドストレートパンツ', '910002', '09', '2026-03-05', 3990),
  r('オックスフォードシャツ', '910003', '00', '2026-03-20', 2990),
  r('フリースジャケット', '910004', '57', '2025-11-03', 2990),
  r('スラックス', '910005', '08', '2025-06-21', 3990),
  r('パイルソックス', '910006', '36', '2024-01-10', null),
];

before(async () => {
  server = await startServer(); browser = await launch();
  url = server.url + buildPage('spending', withIds(ROWS));
  emptyUrl = server.url + buildPage('spending-empty', []);
});
after(async () => { await browser.close(); await server.close(); });

const payload = items => JSON.stringify({ app: 'wardrobe-import', version: 1, brand: 'UNIQLO', items });
const A = importItem('UNIQLO', '試しのセーター', '920001', '09', 'BLACK', 'MEN', 'M', '', '2026-11-07', null);
const B = importItem('UNIQLO', '試しのパンツ', '920002', '69', 'NAVY', 'MEN', '79', '70', '2025-02-14', null);
const C = importItem('GU', '試しのシャツ', '920003', '00', 'WHITE', 'MEN', 'L', '', '2026-01-04', null);

async function openImport(page) {
  await page.click('#menuBtn');
  await page.click('#menu [data-menu="import"]');
  await page.waitForSelector('#importDlg[open]');
}
async function importText(page, text) {
  await openImport(page);
  await page.fill('#impText', text);
  await page.waitForFunction(() => !document.querySelector('#impGo').disabled);
  const info = await page.textContent('#impInfo');
  await page.click('#impGo');
  await page.waitForSelector('#importDlg:not([open])', { state: 'attached' });
  return info;
}
const bars = page => page.$$eval('#spendChart [data-bar]', els => els.map(e => [e.dataset.key, Number(e.dataset.value)]));
const cats = page => page.$$eval('#spendCats tbody tr', trs => trs.map(tr => [tr.querySelector('.c').textContent.trim(), tr.querySelector('.p').textContent.trim(), tr.querySelector('.n').textContent.trim()]));

test('取り込みで金額を保存し、再読み込みしても残る', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, emptyUrl);
  await importText(page, payload([{ ...A, price: 1990 }, { ...B, price: null }]));
  assert.match(await page.textContent('#toast'), /このブラウザに保存しました/);
  await reload(page);
  const got = await dbItems(page);
  assert.equal(got.find(i => i.code === '920001').price, 1990);
  assert.equal(got.find(i => i.code === '920002').price, undefined);
  await ctx.close();
});

test('取り込み済みで金額の無い服には、もう一度の取り込みで金額だけを書き足し、手で入れた金額は変えない', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, emptyUrl);
  await importText(page, payload([A, B, C]));
  const before = await dbItems(page);
  const bId = before.find(i => i.code === '920002').id;

  await page.goto(emptyUrl + '?detail=' + encodeURIComponent(bId));
  await page.waitForSelector('#detail[open]');
  await page.click('#detail [data-act="edit"]');
  await page.waitForSelector('#formDlg[open]');
  await page.fill('#itemForm [name="price"]', '¥2,500');
  await page.click('#saveForm');
  await page.waitForSelector('#formDlg:not([open])', { state: 'attached' });
  await page.keyboard.press('Escape');

  const info = await importText(page, payload([{ ...A, price: 1990 }, { ...B, price: 3990 }, C]));
  assert.match(info, /新しく追加\s*0\s*件/);
  assert.match(info, /金額を書き足す\s*1\s*件/);
  await reload(page);
  const got = await dbItems(page);
  assert.equal(got.length, 3);
  const a = got.find(i => i.code === '920001');
  assert.equal(a.price, 1990);
  assert.equal(a.name, '試しのセーター');
  assert.equal(got.find(i => i.code === '920002').price, 2500);
  assert.equal(got.find(i => i.code === '920003').price, undefined);

  await openImport(page);
  await page.fill('#impText', payload([{ ...A, price: 1990 }, { ...B, price: 3990 }, C]));
  await page.waitForFunction(() => /取り込み済み/.test(document.querySelector('#impInfo').textContent));
  assert.ok(await page.isDisabled('#impGo'), '書き足すものが無ければ押せない');
  await ctx.close();
});

test('編集画面で金額を入れ・消しでき、詳細と購入履歴に出る', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, emptyUrl);
  await page.click('.top .addbtn');
  await page.waitForSelector('#formDlg[open]');
  await page.fill('#itemForm [name="name"]', '試しのカーディガン');
  await page.fill('#itemForm [name="price"]', '2,990');
  await page.click('#saveForm');
  await page.waitForSelector('#formDlg:not([open])', { state: 'attached' });
  assert.match(await page.textContent('#toast'), /このブラウザに保存しました/);
  let [it] = await dbItems(page);
  assert.equal(it.price, 2990);
  assert.equal(it.priceManual, true);

  await page.click('#grid .card a');
  await page.waitForSelector('#detail[open]');
  assert.match(await page.textContent('#dBody'), /¥2,990/);
  await page.click('#detail [data-act="edit"]');
  await page.waitForSelector('#formDlg[open]');
  assert.equal(await page.inputValue('#itemForm [name="price"]'), '2990');
  await page.fill('#itemForm [name="price"]', '');
  await page.click('#saveForm');
  await page.waitForSelector('#formDlg:not([open])', { state: 'attached' });
  [it] = await dbItems(page);
  assert.equal(it.price, undefined);
  assert.equal(it.priceManual, true);
  assert.doesNotMatch(await page.textContent('#dBody'), /¥/);
  await ctx.close();
});

test('分析のタブで合計・平均・年ごと・種類ごとの金額と点数が合う', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  await page.click('.top [data-tab="spend"]');
  await page.waitForSelector('#tab-spend:not([hidden])');
  const sum = await page.textContent('#spendSum');
  assert.match(sum, /¥16,960/);
  assert.match(sum, /6\s*点/);
  assert.match(sum, /¥2,827/);
  assert.match(sum, /金額なし\s*1\s*点/);
  assert.deepEqual(await bars(page), [['2024', 0], ['2025', 6980], ['2026', 9980]]);
  assert.deepEqual(await cats(page), [
    ['ボトムス', '¥7,980', '2点'], ['Tシャツ・カットソー', '¥3,000', '2点'], ['アウター', '¥2,990', '1点'], ['シャツ', '¥2,990', '1点'],
  ]);

  await page.click('#spendYears [data-year="2026"]');
  assert.equal(await page.getAttribute('#spendYears [data-year="2026"]', 'aria-pressed'), 'true');
  const months = await bars(page);
  assert.equal(months.length, 12);
  assert.deepEqual(months.filter(m => m[1]), [['2026-03', 6980], ['2026-10', 3000]]);
  const sum26 = await page.textContent('#spendSum');
  assert.match(sum26, /¥9,980/);
  assert.match(sum26, /4\s*点/);
  assert.match(sum26, /¥2,495/);
  assert.doesNotMatch(sum26, /金額なし/);
  assert.deepEqual(await cats(page), [['ボトムス', '¥3,990', '1点'], ['Tシャツ・カットソー', '¥3,000', '2点'], ['シャツ', '¥2,990', '1点']]);

  assert.equal(new URL(page.url()).searchParams.get('year'), '2026');
  await reload(page);
  assert.equal(await page.getAttribute('#spendYears [data-year="2026"]', 'aria-pressed'), 'true');
  assert.match(await page.textContent('#spendSum'), /¥9,980/);
  assert.deepEqual(page.__errors || [], []);
  await ctx.close();
});

test('手放した服も買ったときの金額として集計に入る', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  const id = (await dbItems(page)).find(i => i.code === '910005').id;
  await page.goto(url + '?detail=' + encodeURIComponent(id));
  await page.waitForSelector('#detail[open]');
  await page.click('#detail [data-gone]');
  await page.click('#detail .closebtn');
  await page.waitForSelector('#detail:not([open])', { state: 'attached' });
  await page.click('.top [data-tab="spend"]');
  assert.match(await page.textContent('#spendSum'), /¥16,960/);
  await ctx.close();
});

test('メニューに保存の件数を出し、保存できないブラウザでは別の文を出す', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  await page.click('#menuBtn');
  assert.match(await page.textContent('#storeNote'), /このブラウザに保存中[：:]\s*7\s*点/);
  await ctx.close();

  const ctx2 = await newContext(browser);
  await ctx2.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { get() { throw new Error('blocked'); } }); });
  const p2 = await openApp(ctx2, url);
  await p2.click('#menuBtn');
  assert.match(await p2.textContent('#storeNote'), /保存できません/);
  await ctx2.close();
});

test('375px で分析のタブに横スクロールが出ず、タブバーに 4 つ収まる', async () => {
  const ctx = await newContext(browser, { width: 375, height: 812, isMobile: true, hasTouch: true });
  const page = await openApp(ctx, url);
  const tabs = await page.$$eval('.tabbar [data-tab]', bs => bs.map(b => { const r = b.getBoundingClientRect(); return [b.dataset.tab, r.width, b.scrollWidth <= b.clientWidth + 1]; }));
  assert.deepEqual(tabs.map(t => t[0]), ['wardrobe', 'size', 'history', 'spend']);
  for (const t of tabs) { assert.ok(t[1] >= 80, `${t[0]} の幅 ${t[1]}`); assert.ok(t[2], `${t[0]} の文字があふれる`); }
  await page.click('.tabbar [data-tab="spend"]');
  await page.waitForSelector('#tab-spend:not([hidden])');
  for (const y of ['', '2026']) {
    await page.click(`#spendYears [data-year="${y}"]`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `year=${y} で横スクロール`);
  }
  await ctx.close();
});

test('分析のグラフの見た目が、適正サイズの横棒の見た目を変えない', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  await page.click('.top [data-tab="size"]');
  const bar = await page.$eval('#sizeBoxes .bars .bar', el => ({ display: getComputedStyle(el).display, cols: getComputedStyle(el).gridTemplateColumns.split(' ').length, h: getComputedStyle(el.parentElement).height }));
  assert.equal(bar.display, 'grid');
  assert.equal(bar.cols, 3);
  assert.notEqual(bar.h, '264px');
  await ctx.close();
});

test('買い物のない年の棒は押せず、日付のない服は「日付なし」の棒に入り、年は分析のタブでだけ URL に入る', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  await page.click('.top [data-tab="spend"]');
  assert.equal(await page.$$eval('#spendChart button[data-bar]', bs => bs.map(b => b.dataset.key).join(',')), '2024,2025,2026');
  await page.click('.top .addbtn');
  await page.waitForSelector('#formDlg[open]');
  await page.fill('#itemForm [name="name"]', '試しの日付なしシャツ');
  await page.fill('#itemForm [name="date"]', '');
  await page.fill('#itemForm [name="price"]', '1000');
  await page.click('#saveForm');
  await page.waitForSelector('#formDlg:not([open])', { state: 'attached' });
  assert.match(await page.textContent('#spendSum'), /¥17,960/);
  assert.deepEqual(await bars(page), [['2024', 0], ['2025', 6980], ['2026', 9980], ['none', 1000]]);
  await page.click('#spendYears [data-year="2025"]');
  assert.equal(new URL(page.url()).searchParams.get('year'), '2025');
  await page.click('.top [data-tab="wardrobe"]');
  assert.equal(new URL(page.url()).searchParams.get('year'), null);
  await page.click('.top [data-tab="spend"]');
  assert.equal(new URL(page.url()).searchParams.get('year'), '2025');
  await ctx.close();
});

test('金額の欄が 1 つも無い内容（古いブックマーク）を貼ると、登録し直すよう知らせる', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, emptyUrl);
  await openImport(page);
  assert.ok(await page.isHidden('#impOld'));

  await page.fill('#impText', payload([A, B]));
  await page.waitForSelector('#impOld', { state: 'visible' });
  assert.match(await page.textContent('#impOld'), /ブックマークが古い/);
  assert.match(await page.textContent('#impOld'), /ドラッグし直/);
  assert.ok(!(await page.isDisabled('#impGo')), '新しい服は古いブックマークでも足せる');

  await page.fill('#impText', payload([{ ...A, price: 1990 }, { ...B, price: null }]));
  await page.waitForSelector('#impOld', { state: 'hidden' });

  await page.fill('#impText', '');
  await page.waitForSelector('#impOld', { state: 'hidden' });
  await ctx.close();
});
