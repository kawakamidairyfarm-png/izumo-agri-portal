/** 色は src/index.css の :root にある CSS 変数で一元管理する。ここは名前を付けるだけ */
const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Noto Sans JP"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      // 2026-12-24 L改案（自動販売機の色）。使い分けは index.css の先頭に書いた
      colors: {
        milk: c('milk'),
        mist: c('mist'),
        rule: c('rule'),
        ink: { DEFAULT: c('ink'), soft: c('ink-soft') },
        orange: { DEFAULT: c('orange'), deep: c('orange-deep') },
        butter: { DEFAULT: c('butter'), pale: c('butter-pale') },
        sky: { DEFAULT: c('sky'), deep: c('sky-deep'), pale: c('sky-pale') },
        coral: c('coral'),
        leaf: { DEFAULT: c('leaf'), pale: c('leaf-pale') },
      },
      fontSize: {
        xs: ['0.8125rem', { lineHeight: '1.6' }], // 13px
        sm: ['0.9375rem', { lineHeight: '1.75' }], // 15px
        base: ['1rem', { lineHeight: '1.8' }], // 16px
        // 見出しの段。スマホ → PC で clamp。ページごとに大きさを足さず、この3つを使う
        h1: ['clamp(1.625rem, 1.25rem + 1.7vw, 2.5rem)', { lineHeight: '1.35' }], // 26〜40px
        h2: ['clamp(1.4375rem, 1.2rem + 1vw, 1.875rem)', { lineHeight: '1.4' }], // 23〜30px
        h3: ['clamp(1.125rem, 1rem + 0.4vw, 1.25rem)', { lineHeight: '1.5' }], // 18〜20px
      },
      // 長文の行の長さ（PCで1行40字前後）
      maxWidth: { prose: '40em' },
      lineHeight: { relaxed: '1.8' },
      // 角丸は「押すもの（丸いボタン）」と「色の面」だけに使う
      borderRadius: { panel: '14px' },
    },
  },
  plugins: [],
}
