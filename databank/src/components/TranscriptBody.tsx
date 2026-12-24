import { HelpCircle, Quote, Sparkles } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { parseTranscript, splitParagraph } from '../lib/transcript'
import { useNarrow } from '../lib/useNarrow'

/**
 * 全文の目次。すでにある見出し（## ）を並べるだけで、本文には手を加えない（2026-12-24）。
 * 見出しが3つに満たない回には出さない。
 */
export function TranscriptToc({ text }: { text: string }) {
  const heads = parseTranscript(text).flatMap((b, i) => (b.kind === 'heading' ? [{ i, text: b.text }] : []))
  // #sec-3 のような住所で直接来た人を、全文が開いたところでその見出しへ送る
  useEffect(() => {
    if (location.hash.startsWith('#sec-')) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [])
  if (heads.length < 3) return null
  return (
    <details className="mb-6 bg-mist panel">
      <summary className="-my-2 min-h-11 cursor-pointer py-2.5 font-bold text-ink">目次（{heads.length}）</summary>
      <nav aria-label="全文の目次" className="mt-2">
        <ol>
          {heads.map((h) => (
            <li key={h.i}>
              <Link to={`#sec-${h.i}`} className="flex min-h-11 items-center py-1.5 leading-snug text-ink underline decoration-orange underline-offset-4 hover:text-orange-deep">
                {h.text}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
    </details>
  )
}

/**
 * 配信の全文を、章立て・発言・質問・用語メモの形のまま出す。
 * 印の無い文章（昔の文字起こし・note の記事）は、これまでどおり段落だけで並ぶ。
 */
export default function TranscriptBody({ text }: { text: string }) {
  const blocks = parseTranscript(text)
  const narrow = useNarrow()
  return (
    <div className="prose-transcript space-y-4 text-base leading-[1.85] text-ink">
      {blocks.map((b, i) => {
        switch (b.kind) {
          case 'heading':
            return (
              <h3
                key={i}
                id={`sec-${i}`}
                className="scroll-mt-20 pt-4 first:pt-0 text-lg font-bold text-ink [text-wrap:balance]"
              >
                {b.text}
              </h3>
            )
          case 'quote':
            return (
              <figure key={i} className="border-l-4 border-butter py-1 pl-4">
                <figcaption className="flex items-center gap-1.5 text-xs font-bold text-orange-deep">
                  <Quote size={14} /> {b.who || '話し手'}
                </figcaption>
                <blockquote className="mt-1.5 space-y-2 text-ink">
                  {(narrow ? splitParagraph(b.text) : [b.text]).map((t, j) => (
                    <p key={j}>{t}</p>
                  ))}
                </blockquote>
              </figure>
            )
          case 'question':
            return (
              <div key={i} className="border-l-4 border-sky bg-sky-pale px-4 py-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-orange-deep">
                  <HelpCircle size={14} /> 質問{b.who && <span className="text-ink-soft font-medium">{b.who}</span>}
                </p>
                <div className="mt-1.5 space-y-2 font-bold text-ink">
                  {(narrow ? splitParagraph(b.text) : [b.text]).map((t, j) => (
                    <p key={j}>{t}</p>
                  ))}
                </div>
              </div>
            )
          case 'insight':
            return (
              <figure key={i} className="bg-butter-pale panel">
                <blockquote className="font-bold text-ink">
                  <Sparkles size={14} className="mr-1.5 inline-block align-[-2px] text-orange-deep" />
                  {b.text}
                </blockquote>
                {b.who && <figcaption className="mt-1.5 text-xs font-bold text-orange-deep">── {b.who}</figcaption>}
              </figure>
            )
          case 'term':
            return (
              <p key={i} className="bg-mist px-4 py-3 text-sm">
                {b.who && <span className="font-bold text-ink">{b.who}{'\u3000'}</span>}
                {b.text}
              </p>
            )
          case 'points':
            return (
              <ul key={i} className="space-y-1.5 bg-sky-pale panel">
                {b.items.map((it, j) => (
                  <li key={j} className="flex gap-2">
                    <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            )
          default:
            // 狭い画面では、長い段落を文の切れ目で分ける（広い画面ではそのまま）
            return (
              <div key={i} className="space-y-3">
                {(narrow ? splitParagraph(b.text) : [b.text]).map((t, j) => (
                  <p key={j}>{t}</p>
                ))}
              </div>
            )
        }
      })}
    </div>
  )
}
