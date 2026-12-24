# デザインの決まり（2026-12-24 L改案）

- **色**: `src/index.css` の `:root` にある CSS 変数だけで管理する。名前は `tailwind.config.js`（milk・ink・orange・butter・sky・coral・leaf）。
- **ボタン**: `.btn-primary`・`.btn-line`（水色に墨の字）／`.btn-secondary`（白）。水色に白い字は読めない（2.2:1）ので使わない。
- **見出し**: 大きな見出しだけオレンジ `text-orange`。小さな字とリンクは `text-orange-deep`。
- **区切り**: 箱（枠・影・角丸）の代わりに線で区切る。`.sheet`（上に太い線）・`.rows`（一覧）・`.panel`（色の面）。
- **飛沫**: `src/components/Milk.tsx`。1つずつ輪郭が違う14種類。1ページの中で同じ形を2回使わない。字やボタンに重ねない。
- **牛の絵**: 川上さんが選んだ絵。元の絵（3072×1334）は川上さんの手元にあり、公開リポジトリには置かない。サイトで使うのは `public/art/cow-520・800・1200.webp`。描き直さない。
- **トップの3問**: `src/pages/Home.tsx` の `PICKS`（質問の住所）。題名は質問のデータから出る。
