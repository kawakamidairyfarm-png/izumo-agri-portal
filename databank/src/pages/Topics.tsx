import { Link, useParams } from 'react-router-dom'
import { PageTitle } from '../components/PageHead'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import EpisodeCard from '../components/EpisodeCard'
import { GROUPS, episodesForGroup, episodesForTopic, stats } from '../lib/data'
import { FLOWS, findFlow, resolveFlow } from '../lib/flows'

const AUD = { consumer: '飲む人向け', student: '志す人向け', both: 'どちらにも' } as const

/** テーマの入口。大分類ごとに小分類を並べ、流れで読む道も置く */
export function TopicsIndex() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <PageTitle shape="pool" tone="text-sky">テーマから探す</PageTitle>
      <p className="mt-1 text-sm text-ink">
        {stats.episodes} 回の配信を、{GROUPS.length} つの大きなテーマと {GROUPS.reduce((a, g) => a + g.subs.length, 0)} の小さなテーマに分けました。気になる言葉から入って、深く読めます。
      </p>
      <p className="mt-2 text-sm text-ink">
        いまの自分に近いところから入りたい人は <Link to="/stairs" className="font-bold text-orange-deep hover:underline">あなたはいま、どこ？</Link> へ。
      </p>

      <section className="mt-8">
        <h2 className="h-article">流れで読む</h2>
        <p className="mt-1 text-sm text-ink">一つの流れを順にたどると、テーマがつながって見えます。</p>
        <div className="mt-4 grid gap-x-8 gap-y-4 md:grid-cols-3">
          {FLOWS.map((f) => (
            <Link key={f.key} to={`/flow/${f.key}`} className="bg-sky text-ink hover:bg-sky-deep transition-colors panel">
              <p className="text-sm font-bold text-ink">{f.steps.length} 段階</p>
              <h3 className="mt-1 text-lg font-bold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink">{f.lead}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-10 grid gap-x-8 gap-y-4 md:grid-cols-2">
        {GROUPS.map((g) => {
          const n = episodesForGroup(g.key).length
          return (
            <section key={g.key} className="sheet">
              <p className="text-xs font-bold text-orange-deep">
                {AUD[g.audience]} ・ {n} 回
              </p>
              <h2 className="mt-1 h-article">{g.label}</h2>
              <p className="mt-2 text-sm text-ink leading-relaxed">{g.blurb}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {g.subs.map((s) => {
                  const c = episodesForTopic(s.key).length
                  return (
                    <li key={s.key}>
                      <Link
                        to={`/t/${s.key}`}
                        className="chip"
                      >
                        {s.label}
                        <span className="text-xs font-medium text-ink-soft">{c}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}

/** 流れで読む（小分類を順にたどる） */
export function FlowDetail() {
  const { key = '' } = useParams()
  const flow = findFlow(key)
  if (!flow) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-bold">この流れは見つかりませんでした。</p>
        <Link to="/topics" className="mt-3 inline-flex items-center gap-1 text-orange-deep font-bold">
          <ArrowLeft size={16} /> テーマから探す
        </Link>
      </div>
    )
  }
  const steps = resolveFlow(flow)
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link to="/topics" className="back">
        <ArrowLeft size={16} /> テーマから探す
      </Link>
      <p className="mt-4 text-xs font-bold text-orange-deep">流れで読む ・ {steps.length} 段階</p>
      <PageTitle shape="swoop" tone="text-leaf">{flow.title}</PageTitle>
      <p className="mt-2 text-ink leading-relaxed">{flow.lead}</p>
      <ol className="mt-8 space-y-8">
        {steps.map((s, i) => (
          <li key={s.topic.key}>
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-bold text-orange-deep">{i + 1}</span>
              <div>
                <h2 className="h-article">
                  <Link to={`/t/${s.topic.key}`} className="tap hover:text-orange-deep">
                    {s.topic.label}
                  </Link>
                </h2>
                <p className="text-sm text-ink">{s.why}</p>
              </div>
            </div>
            <div className="mt-3 grid gap-x-8 gap-y-4 md:grid-cols-2">
              {s.episodes.slice(0, 2).map((e) => (
                <EpisodeCard key={e.id} episode={e} />
              ))}
            </div>
            {s.episodes.length > 2 && (
              <Link to={`/t/${s.topic.key}`} className="mt-2 link-more">
                このテーマの {s.episodes.length} 回をすべて見る <ArrowRight size={14} />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
