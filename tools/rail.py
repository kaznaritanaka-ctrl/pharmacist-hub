#!/usr/bin/env python3
"""PC右の広告列（data-spot="rail"）の中身を、ページごとに組み立てて全ページに書き込む。
使い方: python3 -I tools/rail.py   （リポジトリの一番上で実行）
広告を差し替えるときは、下の ADS にASPのコードを改変せずに貼り、PAGES でページごとの並びを決める。
コードが空（""）の広告は、点線の空き枠（.is-pending）として表示され、Markdown 版からは省かれる。"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent

ADS = {
    "oshigoto": {
        "title": "薬剤師の転職サービス「お仕事ラボ」",
        "text": "今の職場に不満がなくても、市場での自分の値段を知っておく。求人を見ることが、その入口になります。私が実際に使ったサービスです。",
        # アクセストレード発行のコード（300×250）。改変しない。
        "code": '<a href="https://h.accesstrade.net/sp/cc?rk=0100oog900p3vp" rel="nofollow" referrerpolicy="no-referrer-when-downgrade"><img src="https://h.accesstrade.net/sp/rr?rk=0100oog900p3vp" alt="お仕事ラボ" border="0" width="300" height="250"></a>',
    },
    "townlife": {
        "title": "タウンライフ",
        "text": "",
        # コード待ち（大きいサイズのバナーを貼る）
        "code": "",
    },
}

# ページごとの並び（上から）。ここにないページ（simulator.html）には右の列を出さない。
DEFAULT = ["oshigoto"]  # 次の案件が決まるまで、全ページお仕事ラボ
PAGES = {
    "index.html": DEFAULT,
    "strategy.html": DEFAULT,
    "future.html": DEFAULT,
    "about.html": DEFAULT,
    "privacy.html": DEFAULT,
    "contact.html": DEFAULT,
    "land.html": DEFAULT,  # 不動産投資向けの案件が決まったら、ここだけ差し替える
}


def card(key):
    ad = ADS[key]
    pending = not ad["code"]
    cls = "pick pick-card is-pending" if pending else "pick pick-card"
    out = [f'      <aside class="{cls}" data-spot="rail" data-pick="{key}" aria-label="広告">',
           '        <span class="pick-tag"><b>PR</b>広告</span>',
           f'        <span class="pick-name">{ad["title"]}</span>']
    if ad["text"]:
        out.append(f'        <p>{ad["text"]}</p>')
    if pending:
        out.append('        <div class="pick-media pick-empty">バナー準備中（300×250）</div>')
    else:
        out.append(f'        <div class="pick-media">{ad["code"]}</div>')
    out.append('      </aside>')
    return "\n".join(out)


def rail(keys):
    return ('  <div class="aside-col">\n    <div class="aside-col-inner">\n'
            + "\n".join(card(k) for k in keys)
            + '\n      <p class="pick-note">このサイトでは、私自身が利用したサービスだけを紹介します（<a href="/about.html">COI開示</a>）。</p>\n'
            + '    </div>\n  </div>\n')


RAIL_RE = re.compile(r'  <div class="aside-col">\n    <div class="aside-col-inner">\n[\s\S]*?\n    </div>\n  </div>\n')

for name, keys in PAGES.items():
    p = ROOT / name
    s = p.read_text(encoding="utf-8")
    new, n = RAIL_RE.subn(lambda m: rail(keys), s)
    assert n == 1, f"{name}: rail block not found"
    p.write_text(new, encoding="utf-8")
    print(name, "→", " / ".join(keys))
