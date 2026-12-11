# pharmacist-hub

薬剤師の資産形成・起業・FIREを目指すための総合支援サイト「FIRE薬剤師ラボ」（pharma.ai-investment-research.net）のソースです。

## 5つのコンテンツ

- 資産寿命シミュレータ（simulator.html）— このサイトの指針となるコンテンツ。メイン画面に本体を埋め込んで操作できる
- 戦略記事（strategy.html）— 要約版を掲載し、全文は note で公開
- 転職情報（strategy.html 内「1. 薬剤師としての労働力を生かす」）
- 投資コンテンツ（note への導線）
- 土地の未来図（land.html、不動産投資の入口）

## 戦略上の4つの部品

「部品」という言葉は、戦略上の武器である4要素（仕事選び・自分の事業・不動産投資・株式投資）だけを指して使います（トップページの「組み立ての地図」参照）。シミュレータはコンテンツであり指針ですが、部品とは呼びません。

## 画面の構成（2026-11-30 リデザイン）

- 配色: note / X のような白画面とダークモード。ブラウザ（OS）の設定に自動で合わせます。確認用に URL に `?theme=dark` / `?theme=light` を付けると切り替えられます。
- PC（幅1024px以上）: 左に固定メニュー（全体戦略／仕事選び／自分の事業／不動産投資／株式投資／シミュレータ、ポインタを合わせるとグレー）。薬剤師の将来とAIは「仕事選び」、土地の未来図は「不動産投資」、資産寿命シミュレータは「シミュレータ」の中。メニューの下に運営者・note・問い合わせのアイコン。中央が本文。
- PC（幅1264px以上）: 右に広告用の固定列。それより狭い PC では、広告は画面下の細い帯。
- スマホ: 最上部は「サイト情報／記事／ツール」と、運営者・note・問い合わせのアイコンだけ。6分類は「記事」を開いた先に一覧。広告は画面下の細い帯（50px、閉じられる）。
- デザインの約束事は style.css 冒頭のコメントにまとめています。

## 広告枠（PR）

広告はすべて「PR」と表記します。ASP（アクセストレード）が発行したリンクコードは改変せずにそのまま貼ります（rel="nofollow" などもコードのまま）。

| 枠（data-spot） | 場所 | 今の中身 |
| --- | --- | --- |
| rail | PC の右の固定列（1264px〜） | ページごとに中身を変えられる（tools/rail.py）。今は全ページ、上からファルマスタッフ（350×240）、ファゲット（350×240）、お仕事ラボ（300×250）。3つの枠は縦を詰め（名前1行・説明文なし）、バナーを画面の高さに合わせて縮めて追従させる（compact）。4つ以上は追従させない（tall）。全体戦略のページ（メニューの「株式投資」の行き先）だけ、その下に松井証券（336×280と300×250を縦に2つ）。中の幅は356px |
| anchor | 画面下の細い帯（〜1263px） | ファルマスタッフ・ファゲット・お仕事ラボ（320x50）から表示ごとにランダムで1つ（tools/rail.py の STRIP）。ページごとに変えるときは STRIP_PAGES |

右の列の中身は tools/rail.py の ADS（ASPのコード）と PAGES（ページごとの並び）で決め、`python3 -I tools/rail.py` で全ページに書き込みます。コードが空の広告は点線の空き枠になります。
本文中の広告枠（top-career など）と空き枠は、2026-11-30 のリデザインで外し、上の2枠にまとめました。
資産寿命シミュレータのページには広告を置きません（プライバシーポリシーの約束）。右の列と下の帯もこのページでは出しません。

### Google AdSense（2026-12-11〜）

- AdSense のコード（自動広告のスクリプト、運営者ID pub-4680349853279319）を、シミュレータと404を除く全ページの head に入れています。新しいページを足すときも head に同じ1行を入れます。シミュレータのページには入れません（広告を置かない約束のため）。
- `/ads.txt` に Google の1行を置いています。
- 自動広告の場所や種類は AdSense の管理画面で決まります。プライバシーポリシーの「第三者配信の広告サービスについて」に Cookie とオプトアウトの説明があります。

## AIエージェント向けの読み取り口

- `/llms.txt` — サイトの索引（手書き）。
- 各ページの Markdown 版 — `/strategy.md` のように拡張子を `.md` に（トップは `/index.md`）、または `Accept: text/markdown` で同じ URL を取得。Worker が HTML の `<main>` から変換して返します（提携前の広告枠は省き、提携済みの広告は「PR（広告）」と明示）。
- `/llms-full.txt` — 全ページの Markdown をまとめたもの。
- 各ページに JSON-LD（WebSite・Person・WebPage・BreadcrumbList、記事は Article、ツールは WebApplication、FAQ は FAQPage）。
- 各ページ冒頭の「要点」ボックス（人にも AI にも、結論を先に）。

## 配信

素の HTML+CSS（演出用の小さな site.js 付き）の静的サイトです。Cloudflare の Worker「pharmacist-hub」で配信しています。

```
node tools/build.mjs   # dist/worker.js ができる（全ファイルを埋め込んだ1ファイル）
```

main に push すると、GitHub Actions（`.github/workflows/deploy.yml`）が dist/worker.js を作って Worker「pharmacist-hub」へアップロードします（1〜2分）。Worker のコードは worker/index.js と worker/admin.js です。

## 管理画面（/admin）

`https://pharma.ai-investment-research.net/admin` で、ページの文章をその場で直して保存できます。

- 文章をクリックして直し、「確認して保存」で変更点を確かめてから保存します。タイトルと説明文は右側の欄で直します。
- 保存は GitHub へのコミットとして記録され、上の自動反映で本番に出ます。履歴から元に戻せます。
- タグや広告コードは触らず、文章の部分だけを差し替えます。同じ文言の目次や構造化データ（FAQ など）も一緒に直ります。
- メニューとフッターは全ページ共通なので、管理画面では直せません。

入口は Cloudflare Access で守り、Worker 側でも Access のトークンを検証します。動かすには次の設定が要ります。

| 設定 | 場所 | 中身 |
|---|---|---|
| `ACCESS_TEAM_DOMAIN` | Worker の変数 | Access のチーム名ドメイン（例: `xxxx.cloudflareaccess.com`） |
| `ACCESS_AUD` | Worker の変数 | /admin 用 Access アプリの Application Audience (AUD) タグ |
| `GITHUB_TOKEN` | Worker のシークレット | このリポジトリの Contents に読み書きできる fine-grained トークン |
| `CLOUDFLARE_API_TOKEN` | GitHub の Secrets | Workers Scripts の編集権限だけを持つ Cloudflare の API トークン（自動反映用） |

3つの Worker 設定が揃うまで、本番の /admin は「準備中」を表示します。プレビュー（`SOURCE_BASE` あり）では、保存できない見本として開きます。
