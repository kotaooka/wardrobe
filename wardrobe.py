"""ユニクロ / GU の「購入履歴」ページを印刷した PDF から購入アイテムを抜き出す。

使い方:
    python wardrobe.py <pdf> [<pdf> ...]   # → wardrobe.html と data/purchases.json

各アイテムの商品画像は PDF 内の埋め込み画像から切り出し、縮小 JPEG (data URI) として持たせる。
"""
import argparse
import base64
import json
import re
import sys
from pathlib import Path

import pymupdf

FIELD_RE = re.compile(r"^(商品番号|カラー|サイズ|レングス|購入日|購入場所)\s*[:：]\s*(.*)$")
NOISE = ("Copyright", "Cookie設定", "この商品は取り扱い終了しました")
THUMB_W = 240


def detect_brand(pdf_path: Path, doc) -> str:
    tail = doc[-1].get_text()
    if "ジーユー" in pdf_path.name or "G.U." in tail or "ジーユー" in tail:
        return "GU"
    return "UNIQLO"


def thumb(doc, xref: int) -> str | None:
    try:
        pix = pymupdf.Pixmap(doc, xref)
        if pix.n - pix.alpha >= 4:  # CMYK → RGB
            pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
        if pix.alpha:
            pix = pymupdf.Pixmap(pix, 0)
        scale = THUMB_W / pix.width
        if scale < 1:
            # 縮小は Pixmap から一度 PNG を作って描画し直すのが一番素直
            src = pymupdf.open("png", pix.tobytes("png"))
            pg = src[0]
            pix = pg.get_pixmap(matrix=pymupdf.Matrix(scale, scale))
        return "data:image/jpeg;base64," + base64.b64encode(pix.tobytes("jpeg", jpg_quality=78)).decode()
    except Exception as e:  # 画像が壊れていても本体の抽出は続ける
        print(f"  ! 画像 xref={xref} を読めませんでした: {e}", file=sys.stderr)
        return None


def parse_pdf(path: Path) -> list[dict]:
    doc = pymupdf.open(path)
    brand = detect_brand(path, doc)
    lines = []   # (page, y0, x0, text)
    images = []  # (page, y0, x0, xref)
    for pno, page in enumerate(doc):
        # 同じ画像は PDF 内で共有されるので xref は重複しうる（重複除去しない）
        for info in page.get_image_info(xrefs=True):
            xref, bbox = info["xref"], info["bbox"]
            if not xref:
                continue
            w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
            if h > w * 1.1:  # 商品画像は縦長（バナーは横長）
                images.append((pno, bbox[1], bbox[0], xref))
        for b in page.get_text("dict")["blocks"]:
            if b["type"] != 0:
                continue
            for ln in b["lines"]:
                t = "".join(s["text"] for s in ln["spans"]).strip()
                if t:
                    lines.append((pno, ln["bbox"][1], ln["bbox"][0], t))

    items = []
    cur = None
    for i, (pno, y, x, t) in enumerate(lines):
        if any(n in t for n in NOISE):
            if "取り扱い終了" in t and cur:
                cur["discontinued"] = True
            continue
        m = FIELD_RE.match(t)
        if m:
            if cur is None:
                continue
            key, val = m.groups()
            cur[{"商品番号": "code", "カラー": "color", "サイズ": "size", "レングス": "length",
                 "購入日": "date", "購入場所": "store"}[key]] = val.strip()
            continue
        # 次の行が「商品番号:」なら、この行は商品名
        nxt = lines[i + 1][3] if i + 1 < len(lines) else ""
        if nxt.startswith("商品番号"):
            cur = {"brand": brand, "name": t, "_pos": (pno, y)}
            items.append(cur)

    # 商品名の行と上端がそろっている左側の画像を、その商品の画像とみなす
    for it in items:
        pno, y = it.pop("_pos")
        best = None
        for ipno, iy, ix, xref in images:
            if ipno == pno and abs(iy - y) < 25:
                best = xref
                break
        it["_xref"] = best
    cache = {}
    for it in items:
        x = it.pop("_xref")
        if x and x not in cache:
            cache[x] = thumb(doc, x)
        it["image"] = cache.get(x) if x else None
    return items


def normalize(it: dict) -> dict:
    # カラー "09 BLACK" → code/name
    cm = re.match(r"(\d+)\s+(.*)", it.get("color", ""))
    it["colorCode"], it["colorName"] = (cm.group(1), cm.group(2)) if cm else ("", it.get("color", ""))
    # サイズ "MEN M" / "WOMEN 28" / "MEN 25-27"
    sm = re.match(r"(MEN|WOMEN|KIDS|BABY|UNISEX)\s+(.*)", it.get("size", ""))
    it["gender"], it["sizeLabel"] = (sm.group(1), sm.group(2)) if sm else ("", it.get("size", ""))
    d = re.match(r"(\d{4})/(\d{1,2})(?:/(\d{1,2}))?", it.get("date", ""))
    it["date"] = f"{int(d.group(1)):04d}-{int(d.group(2)):02d}-{int(d.group(3) or 1):02d}" if d else ""
    it.setdefault("length", "")
    it.setdefault("discontinued", False)
    return it


def collect(pdfs: list[Path]) -> list[dict]:
    all_items = []
    for p in pdfs:
        items = [normalize(i) for i in parse_pdf(p)]
        noimg = sum(1 for i in items if not i["image"])
        print(f"{p.name}: {items[0]['brand'] if items else '?'} {len(items)} 件 (画像なし {noimg})")
        all_items += items
    # PDF 側で画像が読み込まれていなかった商品は、同じ商品（同色→別色）の画像で補う
    for it in all_items:
        if not it["image"]:
            for same_color in (True, False):
                src = next((o for o in all_items if o["image"] and o.get("code") == it.get("code")
                            and (not same_color or o["colorCode"] == it["colorCode"])), None)
                if src:
                    it["image"], it["imageApprox"] = src["image"], not same_color
                    break
    all_items.sort(key=lambda i: i["date"], reverse=True)
    seen = {}
    for it in all_items:
        # アプリ側で「取り込み済みか」を判定する安定ID（同じ日に同じ物を複数買った場合は連番）
        base = "|".join([it["brand"], it.get("code", ""), it["colorCode"], it["size"], it["length"], it["date"]])
        seen[base] = seen.get(base, 0) + 1
        it["id"] = f"{base}|{seen[base]}"
    return all_items


def main():
    ap = argparse.ArgumentParser(description="購入履歴PDF → ワードローブ & 適正サイズ (wardrobe.html)")
    ap.add_argument("pdfs", nargs="+", type=Path)
    ap.add_argument("-o", "--out", type=Path, default=Path("wardrobe.html"))
    ap.add_argument("--json", type=Path, default=Path("data/purchases.json"))
    a = ap.parse_args()
    items = collect(a.pdfs)
    a.json.parent.mkdir(parents=True, exist_ok=True)
    a.json.write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding="utf-8")
    tpl = (Path(__file__).parent / "template.html").read_text(encoding="utf-8")
    data = json.dumps(items, ensure_ascii=False).replace("</", r"<\/")
    a.out.write_text(tpl.replace("/*__DATA__*/[]", data), encoding="utf-8")
    print(f"→ {a.out} ({len(items)} 件) / {a.json}")


if __name__ == "__main__":
    main()
