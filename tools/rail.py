#!/usr/bin/env python3
"""PC右の広告列（data-spot="rail"）の中身をページごとに組み立て、画面下の広告帯（data-spot="anchor"）と一緒に全ページに書き込む。
使い方: python3 -I tools/rail.py   （リポジトリの一番上で実行）
広告を差し替えるときは、下の ADS にASPのコードを改変せずに貼り、PAGES でページごとの並びを決める。
コードが空（""）の広告は、点線の空き枠（.is-pending）として表示され、Markdown 版からは省かれる。"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent

ADS = {
    "pharmastaff": {
        "title": "薬剤師の転職サービス「ファルマスタッフ」",
        "text": "私が自分の転職のときに使ったサービスです。",
        # A8.net 発行のコード（350×240）。改変しない。最後の1×1画像は表示回数の計測用。
        "code": '<a href="https://px.a8.net/svt/ejp?a8mat=4BGXIH+9FYJYY+276A+686ZL" rel="nofollow"><img border="0" width="350" height="240" alt="" src="https://www24.a8.net/svt/bgt?aid=261130409571&amp;wid=002&amp;eno=01&amp;mid=s00000010261001046000&amp;mc=1"></a><img border="0" width="1" height="1" src="https://www13.a8.net/0.gif?a8mat=4BGXIH+9FYJYY+276A+686ZL" alt="">',
        # 同じく 350×160（今は使っていない。小さくしたいときは code と入れ替える）
        "code_small": '<a href="https://px.a8.net/svt/ejp?a8mat=4BGXIH+9FYJYY+276A+67Z9T" rel="nofollow"><img border="0" width="350" height="160" alt="" src="https://www25.a8.net/svt/bgt?aid=261130409571&amp;wid=002&amp;eno=01&amp;mid=s00000010261001045000&amp;mc=1"></a><img border="0" width="1" height="1" src="https://www17.a8.net/0.gif?a8mat=4BGXIH+9FYJYY+276A+67Z9T" alt="">',
        # 画面下の帯用（320×50）
        "strip": '<a href="https://px.a8.net/svt/ejp?a8mat=4BGXIH+9FYJYY+276A+67C4H" rel="nofollow"><img border="0" width="320" height="50" alt="" src="https://www24.a8.net/svt/bgt?aid=261130409571&amp;wid=002&amp;eno=01&amp;mid=s00000010261001042000&amp;mc=1"></a><img border="0" width="1" height="1" src="https://www10.a8.net/0.gif?a8mat=4BGXIH+9FYJYY+276A+67C4H" alt="">',
        # 画面下の帯用（234×60、横に2つ並べる）
        "strip234": '<a href="https://px.a8.net/svt/ejp?a8mat=4BGXIH+9FYJYY+276A+61Z81" rel="nofollow"><img border="0" width="234" height="60" alt="" src="https://www25.a8.net/svt/bgt?aid=261130409571&amp;wid=002&amp;eno=01&amp;mid=s00000010261001017000&amp;mc=1"></a><img border="0" width="1" height="1" src="https://www15.a8.net/0.gif?a8mat=4BGXIH+9FYJYY+276A+61Z81" alt="">',
    },
    "faget": {
        "title": "薬剤師の転職サイト「ファゲット」",
        "text": "薬剤師専門の転職サイトです。",
        # A8.net 発行のコード（350×240）。改変しない。最後の1×1画像は表示回数の計測用。
        "code": '<a href="https://px.a8.net/svt/ejp?a8mat=4BILSX+4ZSY8Q+2YJA+HYV1D" rel="nofollow"><img border="0" width="350" height="240" alt="" src="https://www22.a8.net/svt/bgt?aid=261208545302&amp;wid=002&amp;eno=01&amp;mid=s00000013807003018000&amp;mc=1"></a><img border="0" width="1" height="1" src="https://www13.a8.net/0.gif?a8mat=4BILSX+4ZSY8Q+2YJA+HYV1D" alt="">',
        # 画面下の帯用（320×50）
        "strip": '<a href="https://px.a8.net/svt/ejp?a8mat=4BILSX+4ZSY8Q+2YJA+HX5B5" rel="nofollow"><img border="0" width="320" height="50" alt="" src="https://www25.a8.net/svt/bgt?aid=261208545302&amp;wid=002&amp;eno=01&amp;mid=s00000013807003010000&amp;mc=1"></a><img border="0" width="1" height="1" src="https://www16.a8.net/0.gif?a8mat=4BILSX+4ZSY8Q+2YJA+HX5B5" alt="">',
        # 画面下の帯用（234×60、横に2つ並べる）
        "strip234": '<a href="https://px.a8.net/svt/ejp?a8mat=4BILSX+4ZSY8Q+2YJA+HYFLT" rel="nofollow"><img border="0" width="234" height="60" alt="" src="https://www28.a8.net/svt/bgt?aid=261208545302&amp;wid=002&amp;eno=01&amp;mid=s00000013807003016000&amp;mc=1"></a><img border="0" width="1" height="1" src="https://www14.a8.net/0.gif?a8mat=4BILSX+4ZSY8Q+2YJA+HYFLT" alt="">',
    },
    "oshigoto": {
        "title": "薬剤師の転職サービス「お仕事ラボ」",
        "text": "今の職場に不満がなくても、市場での自分の値段を知っておく。求人を見ることが、その入口になります。",
        # アクセストレード発行のコード（300×250）。改変しない。
        "code": '<a href="https://h.accesstrade.net/sp/cc?rk=0100oog900p3vp" rel="nofollow" referrerpolicy="no-referrer-when-downgrade"><img src="https://h.accesstrade.net/sp/rr?rk=0100oog900p3vp" alt="お仕事ラボ" border="0" width="300" height="250"></a>',
        # 画面下の帯用（320×50）
        "strip": '<a href="https://h.accesstrade.net/sp/cc?rk=0100oogb00p3vp" rel="nofollow" referrerpolicy="no-referrer-when-downgrade"><img src="https://h.accesstrade.net/sp/rr?rk=0100oogb00p3vp" alt="お仕事ラボ" border="0" width="320" height="50"></a>',
        # 画面下の帯用（234×60、横に2つ並べる）
        "strip234": '<a href="https://h.accesstrade.net/sp/cc?rk=0100oogg00p3vp" rel="nofollow" referrerpolicy="no-referrer-when-downgrade"><img src="https://h.accesstrade.net/sp/rr?rk=0100oogg00p3vp" alt="お仕事ラボ" border="0" width="234" height="60"></a>',
    },
    "matsui": {
        "title": "ネット証券「松井証券」",
        "text": "株式や投資信託の取引ができるネット証券です。",
        # A8.net 発行のコード（336×280 と 300×250 を縦に2つ）。改変しない。各コードの最後の1×1画像は表示回数の計測用。
        "code": '<div class="pick-unit"><a href="https://px.a8.net/svt/ejp?a8mat=4BIINO+9ERORE+3XCC+6PJZL" rel="nofollow"><img border="0" width="336" height="280" alt="" src="https://www21.a8.net/svt/bgt?aid=261204468569&amp;wid=002&amp;eno=01&amp;mid=s00000018318001127000&amp;mc=1"></a><img border="0" width="1" height="1" src="https://www16.a8.net/0.gif?a8mat=4BIINO+9ERORE+3XCC+6PJZL" alt=""></div>'
                '<div class="pick-unit"><a href="https://px.a8.net/svt/ejp?a8mat=4BIINO+9ERORE+3XCC+67C4H" rel="nofollow"><img border="0" width="300" height="250" alt="" src="https://www28.a8.net/svt/bgt?aid=261204468569&amp;wid=002&amp;eno=01&amp;mid=s00000018318001042000&amp;mc=1"></a><img border="0" width="1" height="1" src="https://www16.a8.net/0.gif?a8mat=4BIINO+9ERORE+3XCC+67C4H" alt=""></div>',
        # 画面下の帯用（320×50）
        "strip": '<a href="https://px.a8.net/svt/ejp?a8mat=4BIINO+9ERORE+3XCC+6MJYP" rel="nofollow"><img border="0" width="320" height="50" alt="" src="https://www28.a8.net/svt/bgt?aid=261204468569&amp;wid=002&amp;eno=01&amp;mid=s00000018318001113000&amp;mc=1"></a><img border="0" width="1" height="1" src="https://www19.a8.net/0.gif?a8mat=4BIINO+9ERORE+3XCC+6MJYP" alt="">',
        # 画面下の帯用（234×60、横に2つ並べる）
        "strip234": '<a href="https://px.a8.net/svt/ejp?a8mat=4BIINO+9ERORE+3XCC+6DRLT" rel="nofollow"><img border="0" width="234" height="60" alt="" src="https://www28.a8.net/svt/bgt?aid=261204468569&amp;wid=002&amp;eno=01&amp;mid=s00000018318001072000&amp;mc=1"></a><img border="0" width="1" height="1" src="https://www10.a8.net/0.gif?a8mat=4BIINO+9ERORE+3XCC+6DRLT" alt="">',
    },
    "townlife": {
        "title": "タウンライフ",
        "text": "",
        # コード待ち（大きいサイズのバナーを貼る）
        "code": "",
    },
}

# ページごとの並び（上から）。ここにないページ（simulator.html）には右の列を出さない。
DEFAULT = ["pharmastaff", "faget", "oshigoto"]
PAGES = {
    "index.html": DEFAULT,
    "strategy.html": ["pharmastaff", "faget", "oshigoto", "matsui"],  # 転職優先
    "stocks.html": ["pharmastaff", "faget", "oshigoto", "matsui"],  # メニューの「株式投資」の入口。全体戦略と同じ並び
    "future.html": DEFAULT,
    "career.html": DEFAULT,
    "about.html": DEFAULT,
    "privacy.html": DEFAULT,
    "contact.html": DEFAULT,
    "realestate-axes.html": DEFAULT,  # 不動産投資の三軸分類。土地の未来図と同じく、不動産向けの案件が決まったら差し替える
    "land.html": DEFAULT,  # 不動産投資向けの案件が決まったら、ここだけ差し替える
}

# 画面下の帯（スマホと、右の列が出ない幅のPC）。ここに並べた広告から、表示のたびに1つを選んで出す。
STRIP = ["pharmastaff", "faget", "oshigoto"]
# ページごとに帯を変えるとき（ここにないページは STRIP）
STRIP_PAGES = {
    # 右の列と同じく、全体戦略と株式投資の入口（stocks.html）だけ松井証券を加えて4つで入れ替える
    "strategy.html": ["pharmastaff", "faget", "oshigoto", "matsui"],
    "stocks.html": ["pharmastaff", "faget", "oshigoto", "matsui"],
}


def card(key, compact=False):
    ad = ADS[key]
    pending = not ad["code"]
    cls = "pick pick-card is-pending" if pending else "pick pick-card"
    if compact:
        # 3つ並べて画面に収めるため、PR表記と名前を1行にし、説明文は省く
        out = [f'      <aside class="{cls}" data-spot="rail" data-pick="{key}" aria-label="広告">',
               f'        <span class="pick-tag"><b>PR</b><span class="pick-name">{ad["title"]}</span></span>']
    else:
        out = [f'      <aside class="{cls}" data-spot="rail" data-pick="{key}" aria-label="広告">',
               '        <span class="pick-tag"><b>PR</b>広告</span>',
               f'        <span class="pick-name">{ad["title"]}</span>']
    if ad["text"] and not compact:
        out.append(f'        <p>{ad["text"]}</p>')
    if pending:
        out.append('        <div class="pick-media pick-empty">バナー準備中（300×250）</div>')
    else:
        out.append(f'        <div class="pick-media">{ad["code"]}</div>')
    out.append('      </aside>')
    return "\n".join(out)


def rail(keys):
    # 3つまでは縦を詰めて（compact）画面に収め、追従させる。バナーは画面の高さに合わせて縮む（style.css）。
    # 4つ以上は画面の高さを超えるので、追従させずに本文と一緒に流す（tall）
    compact = len(keys) == 3
    cls = "aside-col-inner tall" if len(keys) > 3 else ("aside-col-inner compact" if compact else "aside-col-inner")
    return ('  <div class="aside-col">\n    <div class="' + cls + '">\n'
            + "\n".join(card(k, compact) for k in keys)
            + '\n      <p class="pick-note">広告の扱いは「<a href="/about.html#coi">運営者について（COI開示）</a>」に書いています。</p>\n'
            + '    </div>\n  </div>\n')


RAIL_RE = re.compile(r'  <div class="aside-col">\n    <div class="aside-col-inner[^"]*">\n[\s\S]*?\n    </div>\n  </div>\n')

def strip(keys):
    # 234×60を横に並べる。候補は <template> に入れておき、site.js が帯に入れて、2つずつ順に入れ替えて見せる
    # （幅が780px以上なら全部並べる）。JavaScript が動かないときは、先頭の2つを <noscript> で出す。
    # 閉じるボタンは置かない（常に表示）。
    unit = lambda k: f'<span class="strip-unit" data-pick="{k}">{ADS[k]["strip234"]}</span>'
    out = ['<aside class="bottom-strip pick-strip" data-spot="anchor" aria-label="広告">',
           '  <span class="pick-tag"><b>PR</b></span>',
           f'  <div class="pick-media"><noscript>{"".join(unit(k) for k in keys[:2])}</noscript></div>']
    out += [f'  <template data-pick="{k}">{ADS[k]["strip234"]}</template>' for k in keys]
    out += ['</aside>\n']
    return "\n".join(out)


STRIP_RE = re.compile(r'<aside class="bottom-strip pick-strip"[\s\S]*?</aside>\n')

for p in sorted(ROOT.glob("*.html")):
    s = p.read_text(encoding="utf-8")
    keys = STRIP_PAGES.get(p.name, STRIP)
    new, n = STRIP_RE.subn(lambda m: strip(keys), s)
    if n:
        p.write_text(new, encoding="utf-8")
        print(p.name, "帯 →", " / ".join(keys))

for name, keys in PAGES.items():
    p = ROOT / name
    s = p.read_text(encoding="utf-8")
    new, n = RAIL_RE.subn(lambda m: rail(keys), s)
    assert n == 1, f"{name}: rail block not found"
    p.write_text(new, encoding="utf-8")
    print(name, "→", " / ".join(keys))
