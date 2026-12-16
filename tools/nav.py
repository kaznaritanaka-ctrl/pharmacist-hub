#!/usr/bin/env python3
"""左メニュー（PC）・スマホの「記事」パネル・パンくず（画面とJSON-LD）を、下の MENU と PAGES から全ページに書き込む。
使い方: python3 -I tools/nav.py   （リポジトリの一番上で実行）

- 左メニュー（PC）は階層表示。読者がいる分類だけ記事の一覧を開き、今のページを目立たせる。
  記事のある分類は、分類名の文字を押しても右の「>」を押しても開閉する（<details> なので JavaScript なしで動く）。
  分類名が開閉に使われるので、分類そのものの行き先（entry）は一覧の先頭に1行置く。
- 自己紹介記事のバナー（STORY_BANNER）を、全ページの左メニューの下に入れる。
- スマホの「記事」パネルは、6分類と記事をすべて開いたまま出す（今のページは目立たせる）。
- パンくずは、スマホだけ本文の上に1行で出す（PCでは左メニューが現在地を示すので出さない）。
- JSON-LD の BreadcrumbList は、トップ以外の全ページに入れる（トップは起点なので不要）。
記事を足すときは MENU の subs と PAGES に1行ずつ足して実行する。file のページがまだ無いときは、メニューに出さない。"""
import html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://pharma.ai-investment-research.net"

# 6分類（上から）。href は分類の行き先、subs はその中の記事。
MENU = [
    {"key": "strategy", "label": "全体戦略", "href": "/strategy.html", "subs": []},
    {"key": "work", "label": "仕事選び", "href": "/strategy.html#work", "entry": "仕事選びの考え方", "subs": [
        {"label": "薬剤師の将来とAI", "href": "/future.html", "file": "future.html"},
        {"label": "保険診療の外で働く", "href": "/career.html", "file": "career.html"},
    ]},
    {"key": "business", "label": "自分の事業", "href": "/strategy.html#business", "subs": []},
    {"key": "realestate", "label": "不動産投資", "href": "/strategy.html#realestate", "entry": "不動産投資の考え方", "subs": [
        {"label": "不動産三軸分類", "href": "/realestate-axes.html", "file": "realestate-axes.html"},
        {"label": "土地の未来図", "href": "/land.html", "file": "land.html"},
    ]},
    # 株式投資の入口は「資産形成と人生設計の階段」（stocks.html）。記事は5つの段階の順に並べ、
    # 段階ごとの記事（note）は stocks.html の各段階の中に置く。
    {"key": "stocks", "label": "株式投資", "href": "/stocks.html", "entry": "資産形成の階段", "subs": [
        {"label": "1. 口座を作る前", "href": "/stocks.html#stage1"},
        {"label": "2. 最初の一歩", "href": "/stocks.html#stage2"},
        {"label": "3. 慣れてきた頃", "href": "/stocks.html#stage3"},
        {"label": "4. 資産全体の設計", "href": "/stocks.html#stage4"},
        {"label": "5. FIRE後の設計", "href": "/stocks.html#stage5"},
        {"label": "投資の記録（note）", "href": "https://note.com/tanaka936", "external": True},
    ]},
    {"key": "sim", "label": "シミュレータ", "href": "/simulator.html", "subs": [
        {"label": "資産寿命シミュレータ", "href": "/simulator.html", "file": "simulator.html"},
        {"label": "年金受給シミュレータ", "href": "/pension.html", "file": "pension.html"},
    ]},
]

# ページごとの現在地。cat は MENU の key（分類に属さないページは None）。
# name は JSON-LD の最後の名前、short は画面のパンくずの最後の名前（長いときだけ短くする）。
PAGES = {
    "index.html": {"cat": None, "name": None},
    "strategy.html": {"cat": "strategy", "name": "全体戦略", "self_is_cat": True},
    "future.html": {"cat": "work", "name": "薬剤師の将来とAI"},
    "career.html": {"cat": "work", "name": "保険診療の外で働く"},
    "realestate-axes.html": {"cat": "realestate", "name": "不動産三軸分類"},
    "land.html": {"cat": "realestate", "name": "土地の未来図"},
    "stocks.html": {"cat": "stocks", "name": "株式投資", "self_is_cat": True},
    "simulator.html": {"cat": "sim", "name": "資産寿命シミュレータ"},
    "pension.html": {"cat": "sim", "name": "年金受給シミュレータ"},
    "about.html": {"cat": None, "name": "運営者について"},
    "contact.html": {"cat": None, "name": "お問い合わせ"},
    "privacy.html": {"cat": None, "name": "プライバシーポリシー・広告表記", "short": "プライバシーポリシー"},
}

# 自己紹介記事（note）のバナー。PCは全ページの左メニューの下。スマホはトップページの本文（数字の下）にだけ手で置いている。
STORY_BANNER = ('<a class="story-banner story-banner-side" href="https://note.com/tanaka936/n/n1327eb3d255c" rel="noopener">'
                '<span class="sb-eyebrow">筆者の歩み · note</span><span class="sb-title">普通の薬剤師が資産1億円に届くまで</span>'
                '<span class="sb-sub">ガンホー、NVIDIA、インデックス投資、そして運の話</span><span class="sb-cta">自己紹介記事を読む ↗</span></a>')

CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 6 6 6-6 6"/></svg>'


def esc(s):
    return html.escape(s, quote=True)


def visible_subs(cat):
    return [s for s in cat["subs"] if not s.get("file") or (ROOT / s["file"]).exists()]


def sub_link(sub, page):
    href = sub["href"]
    if sub.get("external"):
        return f'<a href="{esc(href)}" rel="noopener">{esc(sub["label"])}<span class="tag">↗</span></a>'
    cur = ' aria-current="page"' if sub.get("file") == page else ""
    return f'<a href="{esc(href)}"{cur}>{esc(sub["label"])}</a>'


def cat_link(cat, page, info):
    cur = ' aria-current="page"' if info.get("self_is_cat") and info.get("cat") == cat["key"] else ""
    return f'<a class="cat" href="{esc(cat["href"])}"{cur}>{esc(cat["label"])}</a>'


def build_cats(page, tree):
    """tree=True: 左メニュー（分類ごとに開閉）。False: スマホのパネル（全部開いたまま）。"""
    info = PAGES.get(page, {"cat": None})
    out = []
    for cat in MENU:
        subs = visible_subs(cat)
        here = info.get("cat") == cat["key"]
        cls = []
        if here:
            cls.append("is-here")
        if subs and tree:
            cls.append("has-subs")
        attr = f' class="{" ".join(cls)}"' if cls else ""
        items = "".join(f"<li>{sub_link(s, page)}</li>" for s in subs)
        if not subs:
            out.append(f"<li{attr}>{cat_link(cat, page, info)}</li>")
        elif tree:
            opened = " open" if here else ""
            entry = ""
            if cat.get("entry") and not any(s["href"] == cat["href"] for s in subs):
                cur = ' aria-current="page"' if info.get("self_is_cat") and here else ""
                entry = f'<li><a href="{esc(cat["href"])}"{cur}>{esc(cat["entry"])}</a></li>'
            out.append(
                f'<li{attr}><details class="sub-group"{opened}>'
                f'<summary class="cat">{esc(cat["label"])}<span class="chev">{CHEVRON}</span></summary>'
                f'<ul class="subs">{entry}{items}</ul></details></li>'
            )
        else:
            out.append(f'<li{attr}>{cat_link(cat, page, info)}<ul class="subs">{items}</ul></li>')
    return '<ul class="cats">' + "".join(out) + "</ul>"


def trail(page):
    """パンくずの並び [(名前, 画面用の短い名前, href)]。トップは含めない。"""
    info = PAGES[page]
    items = []
    if info.get("cat") and not info.get("self_is_cat"):
        cat = next(c for c in MENU if c["key"] == info["cat"])
        items.append((cat["label"], cat["label"], cat["href"]))
    items.append((info["name"], info.get("short", info["name"]), "/" + page))
    return items


def build_crumb_nav(page):
    parts = ['<li><a href="/">トップ</a></li>']
    t = trail(page)
    for i, (name, short, href) in enumerate(t):
        if i == len(t) - 1:
            parts.append(f'<li aria-current="page">{esc(short)}</li>')
        elif href.split("#")[0] == "/" + page:
            parts.append(f"<li>{esc(short)}</li>")
        else:
            parts.append(f'<li><a href="{esc(href)}">{esc(short)}</a></li>')
    return '<nav class="breadcrumb" aria-label="パンくずリスト"><ol>' + "".join(parts) + "</ol></nav>"


def build_crumb_ld(page):
    elems = [{"@type": "ListItem", "position": 1, "name": "トップ", "item": BASE + "/"}]
    for name, _short, href in trail(page):
        elems.append({"@type": "ListItem", "position": len(elems) + 1, "name": name, "item": BASE + href})
    return {"@type": "BreadcrumbList", "@id": f"{BASE}/{page}#breadcrumb", "itemListElement": elems}


def apply(page):
    path = ROOT / page
    if not path.exists():
        return False
    s = orig = path.read_text(encoding="utf-8")

    # 左メニュー
    s, n = re.subn(r'(<nav class="side-nav" aria-label="メインメニュー">).*?(</nav>)',
                   lambda m: m.group(1) + build_cats(page, True) + m.group(2), s, flags=re.S)
    assert n == 1, (page, "side-nav", n)
    # 自己紹介記事のバナー（左メニューのすぐ下）
    s = re.sub(r'\n?\s*<a class="story-banner story-banner-side"[^>]*>.*?</a>', "", s, flags=re.S)
    s, n = re.subn(r'(<nav class="side-nav" aria-label="メインメニュー">.*?</nav>)',
                   lambda m: m.group(1) + "\n    " + STORY_BANNER, s, count=1, flags=re.S)
    assert n == 1, (page, "banner", n)
    # スマホの「記事」パネル
    s, n = re.subn(r'(<p class="panel-label">記事の分類</p>)<ul class="cats">.*?</ul>(</div></details>)',
                   lambda m: m.group(1) + build_cats(page, False) + m.group(2), s, flags=re.S)
    assert n == 1, (page, "panel", n)

    if PAGES[page].get("name"):
        # 画面のパンくず
        s, n = re.subn(r'<nav class="breadcrumb[^"]*" aria-label="パンくずリスト">.*?</nav>',
                       lambda m: build_crumb_nav(page), s, flags=re.S)
        assert n == 1, (page, "breadcrumb", n)
        # JSON-LD
        m = re.search(r'(<script type="application/ld\+json">)(.*?)(</script>)', s, flags=re.S)
        data = json.loads(m.group(2))
        graph = data["@graph"]
        crumb = build_crumb_ld(page)
        idx = [i for i, g in enumerate(graph) if g.get("@type") == "BreadcrumbList"]
        if idx:
            graph[idx[0]] = crumb
        else:
            graph.append(crumb)
        for g in graph:
            if g.get("@type") == "WebPage":
                g["breadcrumb"] = {"@id": crumb["@id"]}
        ld = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        s = s[:m.start(2)] + ld + s[m.end(2):]

    if s != orig:
        path.write_text(s, encoding="utf-8")
    return s != orig


if __name__ == "__main__":
    for page in PAGES:
        if (ROOT / page).exists():
            print(("更新" if apply(page) else "変更なし"), page)
