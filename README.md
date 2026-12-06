<div align="center">

<h1>マイワードローブ</h1>

<p><b>ユニクロ / GU の購入履歴 PDF から、持っている服の一覧と適正サイズを割り出すアプリ。</b><br>
後から写真付きで服を追加したり、手放した服を外したりできます。</p>

<p>
<a href="https://kotaooka.github.io/wardrobe/"><b>すぐ試す</b></a> ·
<a href="#できること"><b>できること</b></a> ·
<a href="#使い方"><b>使い方</b></a>
</p>

<p>
<img src="https://img.shields.io/badge/runs-in%20browser-555555?style=flat" alt="runs in browser">
<img src="https://img.shields.io/badge/data-stays%20on%20device-555555?style=flat" alt="data stays on device">
<a href="LICENSE"><img src="https://img.shields.io/github/license/kotaooka/wardrobe?style=flat&color=555555" alt="License"></a>
</p>

<p>
<img src="docs/wardrobe.jpg" width="720" alt="ワードローブ一覧">
</p>

</div>

開くと空のワードローブから始まります。入力したデータはその端末のブラウザにだけ保存されます。

| 適正サイズ | 服の詳細（評価・手放した・編集） |
|---|---|
| ![適正サイズ](docs/size.jpg) | ![服の詳細](docs/detail.jpg) |

<sub>スクリーンショットは架空のデータです（[docs/screenshot-demo.js](docs/screenshot-demo.js)）。</sub>

## できること

- **ワードローブ**: 商品写真つきの一覧。カテゴリ・ブランド・色で絞り込み。同じ物は「×3」のようにまとめて表示
- **＋ 服を追加**: 写真（スマホなら撮影も可）・名前・サイズなどを入れて手動で追加
- 服をクリック → **手放した**（記録は残して一覧から外す）/ **削除** / **編集** / **ぴったり・小さい・大きい** の評価
- **適正サイズ**: トップス・ボトムス（S/M/L とウエスト cm）・股下・下着・靴下・靴のおすすめサイズ。最近買ったものほど重く数え（2年で重み半分）、「小さい／大きい」を付けた服は計算から外す
- **ウエストの推移** と **商品ごとの購入サイズ**（短期間に別サイズを買ったものは交換の可能性として表示）
- **⋯** ボタン: バックアップ（JSON）の書き出し・読み込み

追加・削除・評価はブラウザの中（IndexedDB）に保存されます。サーバーには何も送りません。

## 使い方

### 1. 購入履歴を PDF にする

ユニクロ・GU の会員ページの「購入履歴」をブラウザで最後まで表示し、印刷 →「PDF に保存」。

### 2. アプリを作る

Python 3.10 以上が必要です。

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python wardrobe.py "購入履歴_ユニクロ.pdf" "購入履歴_GU.pdf"
```

`wardrobe.html` ができるので、ブラウザ（Chrome / Edge など）で開きます。

### 3. 購入履歴を更新する

新しい PDF で同じコマンドを実行し、`wardrobe.html` を開き直すと、新しく買った服だけが追加されます。手動で追加した服・手放した印・削除した服はそのまま残ります。

PDF なしで `template.html` を開くと、空のワードローブとして手動入力だけで使えます。

## ファイル

| ファイル | 内容 |
|---|---|
| `wardrobe.py` | PDF を読んで `wardrobe.html` と `data/purchases.json` を作る |
| `template.html` | アプリ本体（購入データ埋め込み前）。GitHub Pages ではこれを公開 |
| `docs/` | README のスクリーンショットと、それを撮るための架空データ |

`wardrobe.html` と `data/` には自分の購入履歴が入るため、`.gitignore` で公開対象から外しています。

## 注意

- ユニクロ・GU の公式ツールではありません。購入履歴ページの表示が変わると読み取れなくなることがあります
- PDF に入っている商品画像を縮小して埋め込みます。生成した `wardrobe.html` は個人で使う範囲にとどめてください

## ライセンス

[MIT](LICENSE)

`wardrobe.py` が使う [PyMuPDF](https://github.com/pymupdf/PyMuPDF) は AGPL-3.0（または商用ライセンス）です。このリポジトリには含めておらず、`pip install` で各自入れる形です。
