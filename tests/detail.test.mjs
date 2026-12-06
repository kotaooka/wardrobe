import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, buildPage, launch, newContext, openApp, reload, dbItems, dbMeta, count } from './helpers.mjs';
import { SEED } from './fixtures.mjs';

let server, browser, url, blank;
before(async () => { server = await startServer(); browser = await launch(); url = server.url + buildPage('detail', SEED); blank = server.url + '/test-results/pages/blank.html'; });
after(async () => { await browser.close(); await server.close(); });

const name = page => page.textContent('#dBody .dname');
const openFirst = async page => { await page.click('#grid .card a'); await page.waitForSelector('#detail[open]'); };

test('← → キーとボタンで前後の服へ移る', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  const names = await page.$$eval('#grid .card .nm', e => e.map(x => x.textContent));
  await openFirst(page);
  assert.equal(await name(page), names[0]);
  assert.match(await page.textContent('#dPos'), /1\s*\/\s*12/);
  assert.ok(await page.isDisabled('#dPrev'));
  await page.keyboard.press('ArrowRight');
  assert.equal(await name(page), names[1]);
  assert.match(await page.textContent('#dPos'), /2\s*\/\s*12/);
  await page.click('#dNext');
  assert.equal(await name(page), names[2]);
  await page.click('#dPrev');
  assert.equal(await name(page), names[1]);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await name(page), names[0]);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#detail:not([open])', { state: 'attached' });
  await ctx.close();
});

test('スマホ：写真を左右にスワイプして前後の服へ移る', async () => {
  const ctx = await newContext(browser, { width: 375, height: 812, hasTouch: true, isMobile: true });
  const page = await openApp(ctx, url);
  const names = await page.$$eval('#grid .card .nm', e => e.map(x => x.textContent));
  await openFirst(page);
  const swipe = dx => page.evaluate(dx => {
    const el = document.querySelector('#dPhoto'); const r = el.getBoundingClientRect();
    const y = r.top + r.height / 2, x0 = r.left + r.width / 2;
    const ev = (t, x) => el.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true }));
    ev('pointerdown', x0); ev('pointermove', x0 + dx / 2); ev('pointermove', x0 + dx); ev('pointerup', x0 + dx);
  }, dx);
  await swipe(-140);
  assert.equal(await name(page), names[1]);
  await swipe(140);
  assert.equal(await name(page), names[0]);
  await swipe(-20);
  assert.equal(await name(page), names[0], '少し動かしただけでは移らない');
  await ctx.close();
});

test('評価・手放した・編集・もう1着追加は保存され、再読み込みしても残る', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  await page.click('#grid .card a[data-id="' + SEED.find(s => s.name === 'ミラノリブセーター').id + '"]');
  await page.waitForSelector('#detail[open]');
  const id = SEED.find(s => s.name === 'ミラノリブセーター').id;
  await page.click(`#dBody .unit[data-id="${id}"] [data-fit="ok"]`);
  await page.waitForSelector(`#dBody .unit[data-id="${id}"] [data-fit="ok"][aria-pressed="true"]`);

  await page.click('#detail [data-act="edit"]');
  await page.waitForSelector('#formDlg[open]');
  await page.fill('#itemForm [name="name"]', 'ミラノリブセーター（試し）');
  await page.fill('#itemForm [name="note"]', '試しのメモ');
  await page.click('#saveForm');
  await page.waitForSelector('#formDlg:not([open])', { state: 'attached' });
  assert.equal(await name(page), 'ミラノリブセーター（試し）');
  assert.match(await page.textContent('#dBody'), /試しのメモ/);

  await page.click('#detail [data-act="dup"]');
  await page.waitForFunction(() => /2着/.test(document.querySelector('#dBody').textContent));
  assert.equal(await count(page), 14);

  await page.click(`#dBody .unit[data-id="${id}"] [data-gone]`);
  await page.waitForSelector(`#dBody .unit[data-id="${id}"] [data-gone][aria-pressed="true"]`);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#detail:not([open])', { state: 'attached' });
  assert.equal(await count(page), 13);

  await reload(page);
  assert.equal(await count(page), 13);
  const items = await dbItems(page);
  const it = items.find(i => i.id === id);
  assert.equal(it.fit, 'ok');
  assert.equal(it.status, 'gone');
  assert.equal(it.name, 'ミラノリブセーター（試し）');
  assert.equal(it.note, '試しのメモ');
  const dup = items.filter(i => i.source === 'manual');
  assert.equal(dup.length, 1);
  assert.equal(dup[0].name, 'ミラノリブセーター（試し）');
  assert.equal(dup[0].status, 'own');
  await page.click('#sideFacets [data-status="gone"]');
  assert.equal(await count(page), 1);
  await page.click('#grid .card a');
  await page.waitForSelector('#detail[open]');
  assert.equal(await page.getAttribute(`#dBody .unit[data-id="${id}"] [data-fit="ok"]`, 'aria-pressed'), 'true');
  assert.equal(await page.textContent(`#dBody .unit[data-id="${id}"] [data-gone]`), '持っているに戻す');
  await ctx.close();
});

test('削除すると再読み込みしても戻らず、removedSeedIds に入る', async () => {
  const ctx = await newContext(browser);
  const page = await openApp(ctx, url);
  const id = SEED.find(s => s.name === 'スラックス').id;
  await page.click(`#grid .card a[data-id="${id}"]`);
  await page.waitForSelector('#detail[open]');
  await page.click('#detail [data-act="delete"]');
  await page.waitForSelector('#detail:not([open])', { state: 'attached' });
  assert.equal(await count(page), 12);
  await reload(page);
  assert.equal(await count(page), 12);
  assert.ok(!(await dbItems(page)).some(i => i.id === id));
  assert.deepEqual(await dbMeta(page, 'removedSeedIds'), [id]);
  await ctx.close();
});

test('今のアプリで保存したデータが、そのまま出る', async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  await page.goto(blank);
  const removed = SEED.find(s => s.name === 'パイルソックス').id;
  const kept = SEED.find(s => s.name === 'オックスフォードシャツ');
  await page.evaluate(({ removed, kept }) => new Promise((res, rej) => {
    const r = indexedDB.open('wardrobe', 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('items', { keyPath: 'id' }); d.createObjectStore('meta'); };
    r.onerror = () => rej(r.error);
    r.onsuccess = () => {
      const t = r.result.transaction(['items', 'meta'], 'readwrite');
      t.objectStore('items').put({ id: 'm-1700000000000', source: 'manual', brand: 'GU', name: '古い版で足したシャツ', category: 'シャツ', colorName: 'NAVY',
        colorCode: '', gender: '', size: 'L', length: '', date: '2024-01-02', store: '', code: '', image: null, status: 'own', fit: 'small', note: '古い版のメモ', updatedAt: 1700000000000 });
      t.objectStore('items').put({ id: kept.id, source: 'purchase', brand: 'GU', name: kept.name, category: 'シャツ', colorName: 'BLUE', colorCode: '65', gender: 'MEN',
        size: 'L', length: '', date: kept.date, store: kept.store, code: kept.code, image: null, imageApprox: false, status: 'gone', fit: 'big', note: '' });
      t.objectStore('meta').put([removed], 'removedSeedIds');
      t.oncomplete = () => { r.result.close(); res(); };
    };
  }), { removed, kept });
  await page.goto(url);
  await page.waitForSelector('html[data-ready]');
  await page.click('#sideFacets [data-status="all"]');
  assert.equal(await count(page), 13);
  const names = await page.$$eval('#grid .card .nm', e => e.map(x => x.textContent));
  assert.ok(names.includes('古い版で足したシャツ'));
  assert.ok(!names.includes('パイルソックス'));
  await page.click('#grid .card a[data-id="m-1700000000000"]');
  await page.waitForSelector('#detail[open]');
  assert.equal(await page.getAttribute('#dBody .unit [data-fit="small"]', 'aria-pressed'), 'true');
  assert.match(await page.textContent('#dBody'), /古い版のメモ/);
  await page.keyboard.press('Escape');
  await page.click(`#grid .card a[data-id="${kept.id}"]`);
  await page.waitForSelector('#detail[open]');
  assert.match(await page.textContent('#dBody'), /手放した/);
  await ctx.close();
});
