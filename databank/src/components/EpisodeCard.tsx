import { Link } from 'react-router-dom'
import { Headphones } from 'lucide-react'
import { TOPICS, exceptionLabel, formatDate, leadOf, type Episode } from '../lib/data'
import { highlight, summaryFor } from '../lib/search'

export function Badge({ children, tone = 'bg-mist text-ink' }: { children: React.ReactNode; tone?: string }) {
  return <span className={`inline-block px-2 py-0.5 text-xs font-bold tracking-wide ${tone}`}>{children}</span>
}

export function Highlighted({ text, query }: { text: string; query?: string }) {
  if (!query) return <>{text}</>
  return (
    <>
      {highlight(text, query).map((seg, i) => (seg.hit ? <mark key={i}>{seg.text}</mark> : <span key={i}>{seg.text}</span>))}
    </>
  )
}

/** 抜き書きとほぼ同じ長さの、見えない字（抜き書きは前60字・後90字） */
const BLANK = '口'.repeat(150)

export default function EpisodeCard({
  episode,
  query,
  snippet,
  snippetPending = false,
  why,
  index,
}: {
  episode: Episode
  query?: string
  snippet?: string | null
  /** 抜き書きを読んでいる途中。同じくらいの場所を取っておき、届いたときに下の行が動かないようにする */
  snippetPending?: boolean
  why?: string
  index?: number
}) {
  const topicLabels = episode.topics.slice(0, 2).map((k) => TOPICS.find((t) => t.key === k)?.label ?? k)
  const exception = exceptionLabel(episode)
  return (
    <Link
      to={`/e/${episode.id}`}
      className="group sheet pb-4"
    >
      <div className="flex items-start gap-3">
        {index !== undefined && (
          <span className="shrink-0 h-9 w-9 rounded-full bg-butter text-ink text-base font-black flex items-center justify-center">
            {index}
          </span>
        )}
        <div className="min-w-0 flex-1">
          {/* 札は減らす（2026-09-25 金継ぎ: 1枚に分類・対象・テーマ・状態の4種類が並んでいた）。日付と題名を先に */}
          <time dateTime={episode.date} className="mb-1 block text-sm text-ink-soft tabular-nums">{formatDate(episode.date)}</time>
          <h3 className="text-h3 font-bold text-ink decoration-orange decoration-2 underline-offset-4 group-hover:underline">
            <Highlighted text={episode.title} query={query} />
          </h3>
          {why && <p className="mt-1 text-sm text-orange-deep">{why}</p>}
          {episode.summary ? (
            <p className="mt-2 text-base text-ink">
              <Highlighted text={query ? summaryFor(episode.summary, query) : leadOf(episode.summary)} query={query} />
            </p>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">
              {episode.hasTranscript
                ? episode.transcriptSource === 'pody'
                  ? 'この回の全文を、章ごとに読めます。'
                  : episode.transcriptSource === 'note'
                    ? 'この回の全文（noteの記事）を読めます。'
                    : 'この回の全文（文字起こし）を読めます。'
                : episode.paidNote
                  ? '全文は note の有料記事で読めます。'
                  : '配信本体は Pody で聴けます。'}
            </p>
          )}
          {snippetPending && (
            <p aria-hidden="true" className="mt-2 select-none bg-mist px-3 py-2 text-sm text-transparent">{BLANK}</p>
          )}
          {snippet && (
            <p className="mt-2 bg-mist px-3 py-2 text-sm text-ink">
              <Highlighted text={snippet} query={query} />
            </p>
          )}
          {/* 要約の無い回は、読める場所をすぐ上の文で書いているので、札は出さない */}
          {(topicLabels.length > 0 || (exception && episode.summary)) && (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
              {topicLabels.length > 0 && <span className="min-w-0">{topicLabels.join('・')}</span>}
              {exception && episode.summary && (
                <span className="ml-auto inline-flex items-center gap-1 whitespace-nowrap font-bold text-ink">
                  <Headphones size={14} aria-hidden="true" /> {exception}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}
