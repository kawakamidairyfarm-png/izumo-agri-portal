import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import { ArrowRight, ExternalLink, Menu, MessageCircle, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatDate, stats } from '../lib/data'
import { LINKS } from '../lib/links'
import { Hill, Splash } from './Milk'

// 来る人の多くは牛乳を飲む人なので、飲む人の入口を先に置く。
// PC のヘッダーは4つと LINE だけ（2026-12-24 L改案）。ほかの棚と仕事の相談は、スマホのメニュー・トップの下・フッターから行ける
const NAV: { to: string; label: string; long?: string }[] = [
  { to: '/for-consumers', label: '牛乳の疑問' },
  { to: '/for-students', label: '酪農を志す人へ' },
  { to: '/questions', label: '質問と答え' },
  { to: '/browse', label: '全配信', long: '全配信を探す' },
]
/** スマホのメニューでだけ、上の4つに続けて出す */
const NAV_MORE: typeof NAV = [
  { to: '/topics', label: 'テーマ' },
  { to: '/terms', label: 'ことば帖' },
  { to: '/paths', label: '学びの道筋' },
  { to: '/tools', label: '酪農の未来を考えるツール' },
  { to: '/about', label: '牧場について' },
]
/** 仕事の相談の入口。メニューでは読みものと分けて下に置く（2026-09-28 導線を短く） */
const NAV_WORK = [
  { to: '/expert', label: '企業・研究・メディアの方へ' },
  { to: '/for-schools', label: '学校の先生・栄養士の方へ' },
]

/** 文章を読むページ（回・質問・開発の背景）。固定の「質問する」が本文に重なるので出さない。質問の入口は本文の中に置いてある（2026-12-24） */
const READING = /^\/(e|q)\/|^\/tools\/story/

export default function Layout() {
  const [open, setOpen] = useState(false)
  const [fabHidden, setFabHidden] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 8)
      const nearBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 200
      // トップの最初の画面には大きな「質問を送る（LINE）」があるので、浮きボタンは重ねない（2026-09-27）
      if (location.pathname.replace(/\/$/, '') === import.meta.env.BASE_URL.replace(/\/$/, '') && y < 700) setFabHidden(true)
      else if (y < 200) setFabHidden(false)
      else if (nearBottom) setFabHidden(true)
      else if (Math.abs(y - last) > 8) setFabHidden(y > last)
      last = y
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])
  return (
    <div className="min-h-screen flex flex-col">
      {/* 上にいる間は地とつながった白。読み進めたら細い線で本文と分ける */}
      <header className={`sticky top-0 z-30 border-b bg-milk transition-colors ${scrolled || open ? 'border-rule' : 'border-transparent'}`}>
        <div className="mx-auto flex h-[62px] max-w-[1240px] items-center justify-between gap-4 px-4 lg:px-5">
          <Link to="/" className="flex min-h-11 min-w-0 items-center gap-3" onClick={() => setOpen(false)}>
            <Splash shape="burst" className="h-7 w-[37px] shrink-0 text-sky" />
            <span className="min-w-0">
              <span className="block text-xs font-bold !leading-[1.15] text-ink">川上牧場</span>
              <span className="block whitespace-nowrap text-[21px] font-bold leading-[1.2] text-ink lg:text-[25px]">酪農データバンク</span>
            </span>
          </Link>
          <nav aria-label="おもなメニュー" className="hidden items-center gap-5 lg:flex xl:gap-8">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `inline-flex min-h-11 items-center whitespace-nowrap px-1 text-[15px] font-bold text-ink decoration-orange decoration-[3px] underline-offset-8 hover:underline ${isActive ? 'underline' : ''}`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <a href={LINKS.line} target="_blank" rel="noreferrer" className="btn-line hidden px-8 text-[15px] lg:inline-flex">
            LINEで質問
          </a>
          <button
            type="button"
            className="-mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center lg:hidden"
            aria-label={open ? 'メニューを閉じる' : 'メニュー'}
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={30} aria-hidden="true" /> : <Menu size={32} strokeWidth={1.8} aria-hidden="true" />}
          </button>
        </div>
        {open && (
          <nav id="site-menu" aria-label="メニュー" className="max-h-[calc(100dvh-62px)] overflow-y-auto border-t border-rule bg-milk px-4 pb-5 pt-1 lg:hidden">
            <ul className="divide-y divide-rule">
              {[...NAV, ...NAV_MORE].map((n) => (
                <li key={n.to}>
                  <NavLink
                    to={n.to}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) => `flex min-h-12 items-center justify-between text-base font-bold ${isActive ? 'text-orange-deep' : 'text-ink'}`}
                  >
                    {n.long ?? n.label} <ArrowRight size={18} aria-hidden="true" />
                  </NavLink>
                </li>
              ))}
            </ul>
            <p className="mt-4 bg-butter-pale px-3 py-1.5 text-sm font-bold text-ink">お仕事のご相談</p>
            <ul className="divide-y divide-rule">
              {NAV_WORK.map((n) => (
                <li key={n.to}>
                  <NavLink
                    to={n.to}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) => `flex min-h-12 items-center justify-between text-base ${isActive ? 'font-bold text-orange-deep' : 'text-ink'}`}
                  >
                    {n.label} <ArrowRight size={18} aria-hidden="true" />
                  </NavLink>
                </li>
              ))}
            </ul>
            <a href={LINKS.line} target="_blank" rel="noreferrer" className="btn-line mt-4 w-full">
              LINEで質問する
            </a>
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* スマホ: いつでも質問できる浮きボタン。下へ読み進める間は引っ込め、上へ戻すと出す（本文を隠さないため・2026-09-25） */}
      {!READING.test(pathname) && (
        <a
          href={LINKS.line}
          target="_blank"
          rel="noreferrer"
          className={`md:hidden fixed bottom-4 right-4 z-40 inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-sky px-4 text-base font-bold text-ink transition-transform duration-200 motion-reduce:transition-none ${
            fabHidden ? 'translate-y-24' : 'translate-y-0'
          }`}
          aria-label="LINEで質問する"
          tabIndex={fabHidden ? -1 : 0}
        >
          <MessageCircle size={18} /> 質問する
        </a>
      )}

      <footer className="mt-16">
        <Hill dir="up" className="-mb-px h-4 text-butter md:h-8" />
        <div className="bg-butter">
          <div className="mx-auto max-w-6xl px-4 py-10 grid gap-8 text-sm md:grid-cols-[1fr_1.7fr_1fr]">
            <div>
              <p className="font-bold text-ink mb-2">川上牧場</p>
              <p className="text-ink leading-relaxed">
                島根県出雲市の牧場から、酪農の現場を毎朝配信しています。このサイトは配信の文字起こしをもとに、牛乳を飲む人も酪農を志す人も、知りたいことから読めるように整理したものです。
              </p>
              <a
                className="mt-2 inline-flex min-h-11 items-center gap-1 font-bold text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink"
                href={LINKS.home}
                target="_blank"
                rel="noreferrer"
              >
                川上牧場のホームページ <ExternalLink size={14} />
              </a>
            </div>
            <div>
              <p className="font-bold text-ink mb-2">聴く・読む・聞く</p>
              <ul className="grid grid-cols-2 gap-x-4 text-ink md:gap-x-6">
                <li>
                  <a className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" href={LINKS.pody} target="_blank" rel="noreferrer">
                    Pody で音声配信を聴く
                  </a>
                </li>
                <li>
                  <a className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" href={LINKS.note} target="_blank" rel="noreferrer">
                    note で記事を読む
                  </a>
                </li>
                <li>
                  <a className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" href={LINKS.newsletter} target="_blank" rel="noreferrer">
                    無料メルマガに登録する
                  </a>
                </li>
                <li>
                  <a className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" href={LINKS.kindle} target="_blank" rel="noreferrer">
                    Kindle本『酪農未経験者のために』
                  </a>
                </li>
                <li>
                  <a className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" href={LINKS.noteSubscribe} target="_blank" rel="noreferrer">
                    noteのメンバーシップ
                  </a>
                </li>
                <li>
                  <a className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" href={LINKS.line} target="_blank" rel="noreferrer">
                    公式LINEで質問する
                  </a>
                </li>
                <li>
                  <Link className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" to="/live">
                    LIVEを見てくれている人へ
                  </Link>
                </li>
                <li>
                  <Link className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" to="/archive">
                    全配信の一覧（{stats.episodes} 回）
                  </Link>
                </li>
                <li>
                  <Link className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" to="/stairs">
                    あなたはいま、どこ？（7つの段）
                  </Link>
                </li>
                <li>
                  <Link className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" to="/topics">
                    テーマから探す（8つの大分類）
                  </Link>
                </li>
                <li>
                  <Link className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" to="/paths">
                    学びの道筋（読む順番）
                  </Link>
                </li>
                <li>
                  <Link className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" to="/questions">
                    届いた質問と、答えた回
                  </Link>
                </li>
                <li>
                  <Link className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" to="/terms">
                    酪農のことば帖
                  </Link>
                </li>
                <li>
                  <Link className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" to="/for-schools">
                    学校の先生・栄養士の方へ
                  </Link>
                </li>
                <li>
                  <Link className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" to="/about#farmers">
                    酪農家・牧場の方へ（相談・伴走）
                  </Link>
                </li>
                <li>
                  <Link className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" to="/expert">
                    企業・研究・メディアの方へ
                  </Link>
                </li>
                <li>
                  <Link className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" to="/tools">
                    酪農の未来を考えるツール
                  </Link>
                </li>
                <li>
                  <Link className="inline-flex min-h-11 items-center py-1 leading-snug underline decoration-ink/40 underline-offset-4 hover:decoration-ink md:min-h-9" to="/about">
                    牧場とこのサイトについて
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-ink mb-2">おことわり</p>
              <p className="text-ink leading-relaxed">
                内容は配信時点の川上牧場の経験と意見です。価格・制度・医学的な情報は時間とともに変わるため、判断の際は最新の一次資料も確認してください。
              </p>
            </div>
          </div>
          <div className="border-t border-ink/20 px-4 pt-4 pb-24 md:pb-5 text-center text-sm text-ink">
            収録期間 {formatDate(stats.earliest)} 〜 {formatDate(stats.latest)} ／ 全文 {stats.withText} 本 ／ 要約つき {stats.withSummary} 本
          </div>
        </div>
      </footer>
    </div>
  )
}
