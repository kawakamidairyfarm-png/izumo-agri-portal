import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigationType, useSearchParams } from 'react-router-dom'
import { PageTitle } from '../components/PageHead'
import { ChevronDown, ChevronUp, SlidersHorizontal, X } from 'lucide-react'
import Loading from '../components/Loading'
import SearchBox from '../components/SearchBox'
import EpisodeCard from '../components/EpisodeCard'
import { AUDIENCE_META, CATEGORY_META, EPISODES, SERIES, type Audience, type Category, type Episode, GROUPS } from '../lib/data'
import { recall, useEntry, useKept } from '../lib/kept'
import { missingSnippets, prepareSearch, prepareSnippets, search, snippetOf, type Hit } from '../lib/search'

const CATS = Object.keys(CATEGORY_META) as Category[]

export default function Browse() {
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const q = params.get('q') ?? ''
  const audience = params.get('audience') as Audience | null
  const category = params.get('category') as Category | null
  const topic = params.get('topic')
  const series = params.get('series')
  const has = params.get('has')
  const hasArticle = has === 'article'
  const hasText = has === 'text'
  const year = params.get('year')
  // 読めなかったもの。search は全文を探すためのデータ（題名と要約だけの結果になる）、snippet は抜き書き（件数は確か）
  const [failure, setFailure] = useState<'search' | 'snippet' | null>(null)
  // 読み込みが進むたびに増やして、数え直す
  const [step, setStep] = useState(0)
  // 820件を一度に描くとスマホで重く、スクロールも終わらない。まず24件、あとは「もっと見る」で足す
  const PAGE = 24
  const [shown, setShown] = useKept('shown', PAGE)
  const key = useEntry()
  const back = useNavigationType() === 'POP'

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  /** 検索は履歴に1件として残す（「戻る」で前の言葉に帰れるように）。絞り込みは今までどおり履歴を増やさない */
  const searchFor = (v: string) => {
    if (v === q) return
    const next = new URLSearchParams(params)
    if (v) next.set('q', v)
    else next.delete('q')
    setParams(next)
  }

  const found = useMemo((): { hits: Hit[]; complete: boolean } => {
    void step
    const accept = (e: Episode) => {
      if (audience && !e.audience.includes(audience)) return false
      if (category && e.category !== category) return false
      if (topic && !e.topics.includes(topic)) return false
      if (series && e.series !== series) return false
      if (hasArticle && !e.summary) return false
      if (hasText && !e.hasTranscript) return false
      if (year && !e.date.startsWith(year)) return false
      return true
    }
    if (q) return search(q, accept)
    return { hits: EPISODES.filter(accept).map((e) => ({ episode: e, score: 0, at: -1, term: '' })), complete: true }
  }, [q, audience, category, topic, series, hasArticle, hasText, year, step])

  // 絞り込みや検索が変わったら、表示件数を最初に戻す
  const resetKey = `${q}|${audience}|${category}|${topic}|${series}|${has}|${year}`
  const [lastKey, setLastKey] = useState(resetKey)
  if (lastKey !== resetKey) {
    setLastKey(resetKey)
    // 「戻る」で前の検索に帰ったときは、開いてあった件数も戻す
    setShown((back && recall<number>(key, 'shown')) || PAGE)
    // 失敗のあとに言葉や絞り込みを変えたら、もう一度読みに行く
    setFailure(null)
  }

  // 索引 → 出している分の抜き書きの順に、足りないものだけを読む
  useEffect(() => {
    if (!q || failure) return
    const page = found.hits.slice(0, shown)
    const what = !found.complete ? 'search' : missingSnippets(page).length ? 'snippet' : null
    if (!what) return
    let alive = true
    ;(what === 'search' ? prepareSearch(q) : prepareSnippets(page)).then(
      () => alive && setStep((n) => n + 1),
      () => alive && setFailure(what),
    )
    return () => {
      alive = false
    }
  }, [q, found, shown, failure])

  const years = useMemo(() => Array.from(new Set(EPISODES.map((e) => e.date.slice(0, 4)))).sort().reverse(), [])
  const failed = q !== '' && failure === 'search'
  // 件数が決まるまでは骨組みだけを出す。題名だけの途中の一覧を出すと、すぐ入れ替わって画面がずれる
  const searching = !found.complete && !failed
  const results = searching ? [] : found.hits
  const activeFilters = [audience, category, topic, series, has, year].filter(Boolean).length

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <PageTitle shape="puddle" tone="text-leaf">全配信を探す</PageTitle>
      <p className="mt-1 text-sm text-ink">
        タイトル、要約、全文（noteの記事・文字起こし）を横断して検索します。文字起こしの誤変換（楽能→酪農 など）は自動で吸収します。
      </p>
      <div className="mt-5">
        <SearchBox initial={q} onSearch={searchFor} />
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        日付から探すなら{' '}
        <Link to="/archive" className="font-bold text-orange-deep underline decoration-orange hover:text-ink">
          全配信の一覧
        </Link>
        へ。
      </p>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside>
          {/* モバイルでは折りたたみ、PCでは常時表示 */}
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="lg:hidden w-full flex items-center justify-between sheet"
            aria-expanded={filtersOpen}
          >
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-ink">
              <SlidersHorizontal size={16} /> 絞り込み
              {activeFilters > 0 && (
                <span className="ml-1 rounded-full bg-sky text-ink text-xs px-2 py-0.5">{activeFilters}</span>
              )}
            </span>
            {filtersOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
          <div className={`${filtersOpen ? 'block' : 'hidden'} lg:block space-y-5 mt-4 lg:mt-0`}>
          <div className="hidden lg:flex items-center justify-between">
            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-ink">
              <SlidersHorizontal size={16} /> 絞り込み
            </p>
            {activeFilters > 0 && (
              <button
                className="inline-flex items-center gap-1 text-xs text-ink-soft hover:text-ink"
                onClick={() => setParams(q ? { q } : {}, { replace: true })}
              >
                <X size={14} /> 解除
              </button>
            )}
          </div>
          {activeFilters > 0 && (
            <button
              className="lg:hidden inline-flex items-center gap-1 text-xs text-ink-soft hover:text-ink"
              onClick={() => setParams(q ? { q } : {}, { replace: true })}
            >
              <X size={14} /> 絞り込みを解除
            </button>
          )}

          <Filter label="読む人">
            {(Object.keys(AUDIENCE_META) as Audience[]).map((a) => (
              <Chip key={a} active={audience === a} onClick={() => set('audience', audience === a ? null : a)}>
                {AUDIENCE_META[a].short}
              </Chip>
            ))}
          </Filter>

          <Filter label="読めるもの">
            <Chip active={hasText} onClick={() => set('has', hasText ? null : 'text')}>
              全文あり
            </Chip>
            <Chip active={hasArticle} onClick={() => set('has', hasArticle ? null : 'article')}>
              要約つき
            </Chip>
          </Filter>

          <Filter label="分類">
            {CATS.map((c) => (
              <Chip key={c} active={category === c} onClick={() => set('category', category === c ? null : c)}>
                {CATEGORY_META[c].label}
              </Chip>
            ))}
          </Filter>

          <Filter label="テーマ">
            <div className="space-y-2">
              {GROUPS.map((g) => (
                <div key={g.key}>
                  <p className="text-xs font-bold text-ink-soft mb-1">{g.label}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {g.subs.map((t) => (
                      <Chip key={t.key} active={topic === t.key} onClick={() => set('topic', topic === t.key ? null : t.key)}>
                        {t.label}
                      </Chip>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Filter>

          <Filter label="シリーズ">
            {SERIES.map((s) => (
              <Chip key={s.key} active={series === s.key} onClick={() => set('series', series === s.key ? null : s.key)}>
                {s.label}
              </Chip>
            ))}
          </Filter>

          <Filter label="年">
            {years.map((y) => (
              <Chip key={y} active={year === y} onClick={() => set('year', year === y ? null : y)}>
                {y}
              </Chip>
            ))}
          </Filter>
          </div>
        </aside>

        <div>
          <h2 className="sr-only">{q ? '検索の結果' : '配信の一覧'}</h2>
          {/* 数が確かかどうかを、読み上げでも分かるように知らせる */}
          <p role="status" className="text-sm text-ink-soft mb-3">
            {searching ? (
              <>「{q}」を検索中…</>
            ) : failed && results.length === 0 ? (
              // 読めなかっただけなので「0 件」とは言わない
              <>「{q}」は、まだ全文から探せていません。</>
            ) : (
              <>
                {results.length} 件{q && <>（「{q}」{failed && '題名と要約だけ'}）</>}
                {results.length > shown && <span className="ml-1">のうち {shown} 件を表示</span>}
              </>
            )}
          </p>
          {failed && (
            <div role="alert" className="mb-6 text-ink sheet">
              <p className="font-bold">配信の全文を読み込めませんでした。</p>
              <p className="mt-1 text-sm">電波の具合を確かめて、もう一度お試しください。全文の中の言葉は、まだ探せていません。</p>
              <button type="button" onClick={() => setFailure(null)} className="mt-3 btn-secondary">
                もう一度読み込む
              </button>
            </div>
          )}
          {failure === 'snippet' && (
            <div role="alert" className="mb-6 text-ink sheet">
              <p className="font-bold">抜き書きの一部を読み込めませんでした。</p>
              <p className="mt-1 text-sm">件数と並びは確かです。配信はこのまま選べます。</p>
              <button type="button" onClick={() => setFailure(null)} className="mt-3 btn-secondary">
                もう一度読み込む
              </button>
            </div>
          )}
          {results.length === 0 ? (searching ? <Loading /> : failed ? null : (
            <div className="text-ink sheet">
              <p className="font-bold">見つかりませんでした。</p>
              <p className="mt-1 text-sm">言い方を変えるか、絞り込みを解除してみてください。要約のない回は、タイトルのみで検索されます。</p>
            </div>
          )) : (
            <>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-4 [overflow-wrap:anywhere] md:grid-cols-2">
                {results.slice(0, shown).map((h) => (
                  <EpisodeCard key={h.episode.id} episode={h.episode} query={q} snippet={snippetOf(h)} snippetPending={!failure && missingSnippets([h]).length > 0} />
                ))}
              </div>
              {results.length > shown && (
                <div className="mt-6 text-center">
                  <button
                    type="button"
                    onClick={() => setShown((n) => n + PAGE)}
                    className="btn-secondary"
                  >
                    <ChevronDown size={18} /> もっと見る（残り {results.length - shown} 件）
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Filter({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-bold text-ink-soft mb-2">{label}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-bold leading-snug text-ink transition-colors lg:min-h-8 lg:px-3 ${active ? 'bg-sky' : 'bg-mist hover:bg-butter'}`}
    >
      {children}
    </button>
  )
}
