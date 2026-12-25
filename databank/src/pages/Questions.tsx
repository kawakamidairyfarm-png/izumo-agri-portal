import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { PageTitle } from '../components/PageHead'
import { HelpCircle, MessageCircle, Search } from 'lucide-react'
import { formatDate, leadOf, topicByKey, type Episode } from '../lib/data'
import Loading from '../components/Loading'
import LoadFailed from '../components/LoadFailed'
import { useQALoad } from '../lib/qa'
import { LINKS } from '../lib/links'
import GroupFilter, { MoreButton } from '../components/GroupFilter'
import { splitParagraph } from '../lib/transcript'
import { useKept } from '../lib/kept'
import { useNarrow } from '../lib/useNarrow'


const PAGE = 30
/** 回のテーマ（小分類）から、大分類のキーを集める */
const groupsOf = (e: Episode) => new Set(e.topics.map((k) => topicByKey(k)?.group).filter(Boolean) as string[])

/**
 * 届いた質問と、答えた回。
 *
 * 配信に届いた質問（podyの記事の「質問」の箱）と、編集した記事のQ&Aを一枚に集める。
 * 質問は本物のリスナーから届いたもので、答えは本人がその朝に話したこと。
 * ここが、ほかのどこにも無いこのサイトの芯なので、「あなたの質問も次の配信になる」まで一続きにする。
 * 質問した人の名前はこの一覧には出さない（回のページには pody の記事どおり出る）。
 */
export default function Questions() {
  const { rows: loaded, failed } = useQALoad()
  const all = useMemo(() => loaded ?? [], [loaded])
  const [q, setQ] = useKept('q', '')
  const [group, setGroup] = useKept<string | null>('group', null)
  const [limit, setLimit] = useKept('limit', PAGE)
  const narrow = useNarrow()

  const needle = q.trim()
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const x of all) for (const g of groupsOf(x.episode)) m.set(g, (m.get(g) ?? 0) + 1)
    return m
  }, [all])
  const matched = all.filter(
    (x) => (!needle || x.q.includes(needle) || x.a.includes(needle)) && (!group || groupsOf(x.episode).has(group)),
  )
  const shown = matched.slice(0, limit)
  const pick = (g: string | null) => {
    setGroup(g)
    setLimit(PAGE)
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
            <PageTitle eyebrow="牧場に届いた質問" shape="leap" tone="text-sky">届いた質問と、答えた回</PageTitle>
      <p className="mt-3 text-ink leading-relaxed">
        配信に届いた質問と、そのとき酪農家が答えたことを、{loaded ? all.length : '…'} 件並べています。答えは配信時点の経験と意見です。
      </p>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="flex h-[52px] min-w-0 items-center gap-2 rounded-full border-2 border-ink bg-milk px-4 focus-within:ring-2 focus-within:ring-ink sm:flex-[1_1_16rem]">
          <Search size={24} className="shrink-0 text-ink" aria-hidden="true" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setLimit(PAGE)
            }}
            placeholder="例：バター、子牛、給食"
            className="search-input h-11 min-w-0 flex-1 bg-milk text-base text-ink caret-orange focus-visible:shadow-none focus-visible:outline-none"
            aria-label="質問を絞り込む"
          />
        </label>
        <a
          href={LINKS.line}
          target="_blank"
          rel="noreferrer"
          className="btn-primary"
        >
          <MessageCircle size={18} /> 自分の質問を送る（LINE）
        </a>
      </div>
      <p className="mt-2 text-sm text-ink-soft">送ってもらった質問は、朝の配信で答えることがあります。答えた回は、ここに加わります。</p>

      {/* テーマで絞る（2026-09-25: 173問が一度に並び、スマホで長さ5万pxあった） */}
      <GroupFilter value={group} onChange={pick} counts={counts} total={all.length} label="テーマで絞る" />

      {(needle || group) && <p role="status" className="mt-4 text-sm text-ink">{matched.length} 件</p>}

      <ul className="mt-4 space-y-3">
        {shown.map((x) => (
          <li key={x.id}>
            <Link to={`/q/${x.id}`} className="sheet">
              <p className="flex items-start gap-2 font-bold text-ink">
                <HelpCircle size={18} className="shrink-0 mt-0.5 text-orange-deep" />
                <span className="min-w-0 [overflow-wrap:anywhere]">{x.q}</span>
              </p>
              {x.a && (
                <div className="mt-2 space-y-1.5 text-sm text-ink leading-relaxed">
                  {(narrow ? splitParagraph(leadOf(x.a, 120), 60, 20) : [leadOf(x.a, 120)]).map((t, j) => (
                    <p key={j}>{t}</p>
                  ))}
                </div>
              )}
              <p className="mt-2 text-xs text-ink-soft">
                {formatDate(x.episode.date)}{'\u3000'}{x.episode.title}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      <MoreButton rest={matched.length - shown.length} onClick={() => setLimit((n) => n + PAGE)} />
      {failed && <LoadFailed what="届いた質問" />}
      {loaded === null && !failed && <Loading label="届いた質問を読み込んでいます…" className="mt-4" />}
    </div>
  )
}
