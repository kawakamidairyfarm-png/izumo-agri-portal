import { Link } from 'react-router-dom'
import { PageTitle } from '../components/PageHead'
import { Search } from 'lucide-react'
import { EPISODES, formatDate, stats } from '../lib/data'

/**
 * 全配信の一覧。年ごとに、日付順のただのリンクで並べる。
 *
 * 「全配信を探す」は探すための画面なので、一度に24件しか出さない。
 * それとは別に、全部の回に一覧から辿れる場所を1つ持っておく。
 * 読む人の道しるべであると同時に、検索エンジンが全ての回を見つける道にもなる。
 */
export default function Archive() {
  const byYear = new Map<string, typeof EPISODES>()
  for (const e of EPISODES) {
    const y = e.date.slice(0, 4)
    if (!byYear.has(y)) byYear.set(y, [])
    byYear.get(y)!.push(e)
  }
  const years = [...byYear.keys()].sort().reverse()

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <PageTitle shape="twin" tone="text-coral">全配信の一覧</PageTitle>
      <p className="mt-2 text-ink leading-relaxed">
        {formatDate(stats.earliest)} から {formatDate(stats.latest)} までの {EPISODES.length} 回を、新しい順に並べています。
      </p>
      <Link
        to="/browse"
        className="mt-4 btn-secondary"
      >
        <Search size={16} /> 言葉で探す
      </Link>

      <nav aria-label="年" className="mt-6 flex flex-wrap gap-1.5">
        {years.map((y) => (
          <a
            key={y}
            href={`#y${y}`}
            className="chip"
          >
            {y}年
          </a>
        ))}
      </nav>

      {years.map((y) => (
        <section key={y} className="mt-8">
          <h2 id={`y${y}`} className="scroll-mt-20 h-article">
            {y}年 <span className="text-sm font-sans font-medium text-ink-soft">{byYear.get(y)!.length} 回</span>
          </h2>
          <ul className="mt-3 rows">
            {byYear.get(y)!.map((e) => (
              <li key={e.id}>
                <Link to={`/e/${e.id}`} className="flex gap-3 py-3 text-sm hover:bg-butter-pale">
                  <span className="shrink-0 tabular-nums text-ink-soft">{e.date.slice(5).replace('-', '/')}</span>
                  <span className="min-w-0 text-ink">{e.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
