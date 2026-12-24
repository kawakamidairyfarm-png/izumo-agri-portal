import { HelpCircle, Quote, Sparkles } from 'lucide-react'
import { parseTranscript, splitParagraph } from '../lib/transcript'
import { useNarrow } from '../lib/useNarrow'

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
