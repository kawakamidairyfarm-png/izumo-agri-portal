import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageTitle } from '../components/PageHead'
import { Search } from 'lucide-react'
import { BY_TRANSCRIPT, formatDate, topicByKey, type Episode } from '../lib/data'
import Loading from '../components/Loading'
import LoadFailed from '../components/LoadFailed'
import GroupFilter, { MoreButton } from '../components/GroupFilter'
import { splitParagraph } from '../lib/transcript'
import { useKept } from '../lib/kept'
import { useNarrow } from '../lib/useNarrow'

type Term = { term: string; text: string; episode: Episode }

const PAGE = 40
const groupsOf = (e: Episode) => e.topics.map((k) => topicByKey(k)?.group).filter(Boolean) as string[]

/**
 * 酪農のことば帖。
 *
 * 配信の中で出てきた用語と、そのとき本人が付けた説明（podyの記事の「用語メモ」）を、言葉ごとにまとめる。
 * 辞書の定義ではなく、現場の酪農家が自分の言葉で説明したもの。同じ言葉が何度も出てくるなら、出てきた回を全部つなぐ。
 */
export default function Terms() {
  const [rows, setRows] = useState<Term[] | null>(null)
  const [failed, setFailed] = useState(false)
  // テーマのページの「このテーマのことば」から ?q=言葉 で来たら、その言葉で絞った状態で開く（2026-09-25 まで読んでいなかった）
  const [params] = useSearchParams()
  const [q, setQ] = useKept('q', params.get('q') ?? '')
  const [group, setGroup] = useKept<string | null>('group', null)
  const [limit, setLimit] = useKept('limit', PAGE)
  const narrow = useNarrow()
  useEffect(() => {
    let alive = true
    import('../../data/terms.json').then((m) => {
      if (!alive) return
      setRows(
        (m.default as { term: string; text: string; key: string }[])
          .map((r) => ({ term: r.term, text: r.text, episode: BY_TRANSCRIPT.get(r.key)! }))
          .filter((r) => r.episode),
      )
    }).catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [])

  // 言葉ごとに束ねる。説明は最初に出てきた回のもの、出てきた回は新しい順
  const groups = useMemo(() => {
    const m = new Map<string, Term[]>()
    for (const r of rows ?? []) {
      if (!m.has(r.term)) m.set(r.term, [])
      m.get(r.term)!.push(r)
    }
    return [...m.entries()]
      .map(([term, list]) => ({
        term,
        list: [...list].sort((a, b) => (a.episode.date < b.episode.date ? 1 : -1)),
      }))
      .sort((a, b) => a.term.localeCompare(b.term, 'ja'))
  }, [rows])

  const needle = q.trim()
  const groupOfTerm = (g: { list: Term[] }) => new Set(g.list.flatMap((r) => groupsOf(r.episode)))
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const g of groups) for (const k of groupOfTerm(g)) m.set(k, (m.get(k) ?? 0) + 1)
    return m
  }, [groups])
  const matched = groups.filter(
    (g) =>
      (!needle || g.term.includes(needle) || g.list.some((r) => r.text.includes(needle))) &&
      (!group || groupOfTerm(g).has(group)),
  )
  const shown = matched.slice(0, limit)

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
            <PageTitle eyebrow="配信で出てきたことば" shape="cloud" tone="text-butter">酪農のことば帖</PageTitle>
      <p className="mt-3 text-ink leading-relaxed">
        配信の中で出てきた言葉を、そのとき酪農家が自分の言葉で説明したまま {rows ? groups.length : '…'} 語並べています。辞書の定義ではなく、現場の言い方です。
      </p>

      <label className="mt-5 flex h-[52px] items-center gap-2 rounded-full border-2 border-ink bg-milk px-4 focus-within:ring-2 focus-within:ring-ink">
        <Search size={24} className="shrink-0 text-ink" aria-hidden="true" />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setLimit(PAGE)
          }}
          placeholder="例：乳糖不耐症、牛群検定、初乳"
          className="search-input h-11 min-w-0 flex-1 bg-milk text-base text-ink caret-orange focus-visible:shadow-none focus-visible:outline-none"
          aria-label="ことばを絞り込む"
        />
      </label>
      <GroupFilter
        value={group}
        onChange={(g) => {
          setGroup(g)
          setLimit(PAGE)
        }}
        counts={counts}
        total={groups.length}
        label="テーマで絞る"
      />
      {failed && <LoadFailed what="ことば" />}
      {(needle || group) && <p role="status" className="mt-3 text-sm text-ink">{matched.length} 語</p>}

      {rows && <dl className="mt-6 rows">
        {shown.map((g) => (
          <div key={g.term} className="py-4">
            <dt className="font-bold text-ink">{g.term}</dt>
            <dd className="mt-1 space-y-1.5 text-sm leading-relaxed text-ink">
              {(narrow ? splitParagraph(g.list[0].text, 60, 20) : [g.list[0].text]).map((t, j) => (
                <p key={j}>{t}</p>
              ))}
            </dd>
            <dd className="mt-2 text-xs text-ink-soft">
              出てきた回：
              {g.list.slice(0, 3).map((r, i) => (
                <span key={r.episode.id + i}>
                  {i > 0 && '／'}
                  <Link to={`/e/${r.episode.id}`} className="inline-block py-1.5 underline decoration-orange hover:text-orange-deep">
                    {formatDate(r.episode.date)}
                  </Link>
                </span>
              ))}
              {g.list.length > 3 && ` ほか ${g.list.length - 3} 回`}
            </dd>
          </div>
        ))}
      </dl>}
      <MoreButton rest={matched.length - shown.length} onClick={() => setLimit((n) => n + PAGE)} />
      {rows === null && !failed && <Loading label="ことばを読み込んでいます…" className="mt-4" />}
    </div>
  )
}
