const svg = (fill, shape) => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80"><rect width="60" height="80" fill="#fff"/>${
    shape === 'pants'
      ? `<path d="M19 10h22l4 62H34l-4-44-4 44H15z" fill="${fill}"/>`
      : `<path d="M22 12h16l14 10-6 9-5-3v42H19V28l-5 3-6-9z" fill="${fill}"/>`
  }</svg>`);

export const pyId = (it, n) => [it.brand, it.code, it.colorCode, it.size, it.length, it.date].join('|') + '|' + n;

export function withIds(rows) {
  const sorted = [...rows].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const seen = {};
  return sorted.map(it => {
    const base = [it.brand, it.code, it.colorCode, it.size, it.length, it.date].join('|');
    seen[base] = (seen[base] || 0) + 1;
    return { ...it, id: base + '|' + seen[base] };
  });
}

const row = (brand, name, code, colorCode, colorName, gender, sizeLabel, length, date, store, image) => ({
  brand, name, code, color: `${colorCode} ${colorName}`, size: `${gender} ${sizeLabel}`, length, date, store,
  colorCode, colorName, gender, sizeLabel, discontinued: false, image, imageApprox: false,
});

const top = c => svg(c, 'top');
const pants = c => svg(c, 'pants');

export const SEED_ROWS = [
  row('UNIQLO', 'クルーネックTシャツ', '900001', '00', 'WHITE', 'MEN', 'M', '', '2026-10-12', 'オンラインストア', top('#eeeeea')),
  row('UNIQLO', 'クルーネックTシャツ', '900001', '09', 'BLACK', 'MEN', 'M', '', '2026-10-12', 'オンラインストア', top('#222')),
  row('UNIQLO', 'クルーネックTシャツ', '900001', '09', 'BLACK', 'MEN', 'M', '', '2026-10-12', 'オンラインストア', top('#222')),
  row('GU', 'オックスフォードシャツ', '900002', '65', 'BLUE', 'MEN', 'L', '', '2026-09-20', 'オンラインストア', top('#5d86c2')),
  row('UNIQLO', 'ミラノリブセーター', '900003', '32', 'BEIGE', 'MEN', 'M', '', '2026-10-30', '架空の町店', top('#cfb58f')),
  row('UNIQLO', 'ワイドストレートパンツ', '900004', '09', 'BLACK', 'MEN', '82', '73', '2026-08-02', 'オンラインストア', pants('#222')),
  row('UNIQLO', 'ワイドストレートパンツ', '900004', '69', 'NAVY', 'MEN', '79', '73', '2025-06-21', 'オンラインストア', pants('#26324f')),
  row('GU', 'イージーワイドパンツ', '900005', '08', 'DARK GRAY', 'MEN', 'M', '', '2026-05-18', 'オンラインストア', pants('#56585a')),
  row('UNIQLO', 'ボクサーブリーフ', '900006', '69', 'NAVY', 'MEN', 'M', '', '2026-04-04', 'オンラインストア', null),
  row('UNIQLO', 'パイルソックス', '900007', '36', 'BROWN', 'MEN', '25-27', '', '2025-12-01', 'オンラインストア', null),
  row('GU', 'フリースジャケット', '900008', '57', 'OLIVE', 'MEN', 'M', '', '2025-11-03', '架空の駅前店', top('#6b6a3a')),
  row('UNIQLO', 'スラックス', '900009', '08', 'DARK GRAY', 'MEN', '76', '73', '2023-09-02', 'オンラインストア', pants('#56585a')),
  row('UNIQLO', 'ラウンジセット', '900010', '31', 'BEIGE', 'WOMEN', 'L', '', '2024-03-10', 'オンラインストア', null),
];

export const SEED = withIds(SEED_ROWS);

export function importItem(brand, name, code, colorCode, colorName, gender, sizeLabel, length, date, image) {
  return { brand, name, code, colorCode, colorName, size: gender ? `${gender} ${sizeLabel}` : sizeLabel, gender, sizeLabel,
    length, date, store: 'オンラインストア', quantity: 1, image };
}
