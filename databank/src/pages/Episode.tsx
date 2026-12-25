import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ArrowUp, AudioLines, BookOpen, ChevronDown, ChevronUp, Headphones, Info, Quote, Youtube } from 'lucide-react'
import EpisodeCard from '../components/EpisodeCard'
import { EPISODES, TOPICS, findEpisode, formatDate, paragraphs as toParagraphs } from '../lib/data'
import { LINKS, noteLinkFor, spotifyLinkFor, youtubeLinkFor } from '../lib/links'
import { loadTranscript } from '../lib/transcripts'
import { extractSummary } from '../lib/transcript'
import AskButton from '../components/AskButton'
import Loading from '../components/Loading'
import NextSteps from '../components/NextSteps'
import ShareBar from '../components/ShareBar'
import TranscriptBody, { TranscriptToc } from '../components/TranscriptBody'

export default function EpisodePage() {
  const { id = '' } = useParams()
  const episode = findEpisode(id)
  // 要約が無い回は全文が主役なので、最初から開いておく（要約がある回はたたんだまま）
  const [showTranscript, setShowTranscript] = useState(!episode?.article || location.hash.startsWith('#sec-'))
  const [transcript, setTranscript] = useState<string | null>(null)
  // 全文を読めなかったとき（電波が悪いなど）。黙って消さず、もう一度読めるようにする
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  // 別の回へ移ったら、本文と開閉をその回のものに戻す（描画中に直すので効果の中で setState しない）
  const [lastId, setLastId] = useState(id)
  if (lastId !== id) {
    setLastId(id)
    setTranscript(null)
    setFailed(false)
    setShowTranscript(!episode?.article)
  }
  useEffect(() => {
    let alive = true
    if (episode?.transcriptKey)
      loadTranscript(episode.transcriptKey).then(
        (t) => alive && setTranscript(t),
        () => alive && setFailed(true),
      )
    return () => {
      alive = false
    }
  }, [episode, attempt])

  const related = useMemo(() => {
    if (!episode) return []
    return EPISODES.filter((e) => e.id !== episode.id && e.topics.some((t) => episode.topics.includes(t)))
      .sort((a, b) => Number(Boolean(b.article)) - Number(Boolean(a.article)))
      .slice(0, 4)
  }, [episode])

  if (!episode) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-bold">この配信は見つかりませんでした。</p>
        <Link to="/browse" className="mt-3 inline-flex items-center gap-1 text-orange-deep font-bold">
          <ArrowLeft size={16} /> 全配信を探す
        </Link>
      </div>
    )
  }

  const a = episode.article
  // 編集した記事が無い回は、全文の「まとめ」を要約として先頭に出し、全文からはその節を外す
  const sum = !a && transcript ? extractSummary(transcript) : null
  const bodyText = sum?.abstract ? sum.body : transcript
  const idx = EPISODES.findIndex((e) => e.id === episode.id)
  const newer = idx > 0 ? EPISODES[idx - 1] : null
  const older = idx < EPISODES.length - 1 ? EPISODES[idx + 1] : null
  const note = noteLinkFor(episode)
  const youtube = youtubeLinkFor(episode)
  const spotify = spotifyLinkFor(episode)

  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <Link to="/browse" className="back">
        <ArrowLeft size={16} /> 全配信を探す
      </Link>

      <header className="mt-4">
        {/* 頭は「いつ・何の話か・どう読むか」だけ。分類と対象の札、ハッシュタグ、共有は本文の後ろへ（2026-09-25 金継ぎ） */}
        <p className="text-sm text-ink-soft tabular-nums"><time dateTime={episode.date}>{formatDate(episode.date)}</time> 配信</p>
        <h1 className="mt-1 text-2xl md:text-3xl font-bold leading-snug text-ink [text-wrap:balance]">{episode.title}</h1>
        {episode.topics.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {/* テーマの札。押すと、その話をした回・質問・ことばがまとまった入口へ */}
            {episode.topics.map((k) => {
              const t = TOPICS.find((x) => x.key === k)
              return t ? (
                <Link key={k} to={`/t/${k}`} className="chip px-3 text-sm">
                  {t.label}
                </Link>
              ) : null
            })}
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={episode.podyUrl ?? LINKS.pody}
            target="_blank"
            rel="noreferrer"
            className="btn-primary"
          >
            <Headphones size={16} /> 音声で聴く
          </a>
          {transcript && (
            <button
              type="button"
              onClick={() => {
                setShowTranscript(true)
                requestAnimationFrame(() => document.getElementById('zenbun')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
              }}
              className="btn-secondary"
            >
              <BookOpen size={16} /> 全文を読む
            </button>
          )}
        </div>
      </header>

      {a ? (
        <>
          <section id="yoyaku" className="mt-8 scroll-mt-20 sheet">
            <h2 className="text-sm font-bold text-orange-deep tracking-wide">要約</h2>
            {toParagraphs(a.summary).map((t, i) => (
              <p key={i} className="mt-2 leading-relaxed text-ink">{t}</p>
            ))}
          </section>

          <section className="mt-6">
            <h2 className="h-article">要点</h2>
            <ul className="mt-3 space-y-2">
              {a.keyPoints.map((k, i) => (
                <li key={i} className="flex gap-3 leading-relaxed">
                  <span className="shrink-0 mt-2 h-2 w-2 rounded-full bg-orange" />
                  <span>{k}</span>
                </li>
              ))}
            </ul>
          </section>

          {a.qa.length > 0 && (
            <section className="mt-8">
              <h2 className="h-article">こんな質問に答えています</h2>
              <div className="mt-3 space-y-3">
                {a.qa.map((p, i) => (
                  <div key={i} className="bg-mist panel">
                    <p className="font-bold text-ink">Q. {p.q}</p>
                    {toParagraphs(p.a).map((t, j) => (
                      <p key={j} className="mt-2 leading-relaxed text-ink">{j === 0 ? 'A. ' : ''}{t}</p>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          )}

          {a.quotes.length > 0 && (
            <section className="mt-8 space-y-3">
              {a.quotes.map((qt, i) => (
                <blockquote key={i} className="flex gap-3 bg-sky-pale text-lg text-ink panel">
                  <Quote size={20} className="shrink-0 text-orange" />
                  <span>{qt}</span>
                </blockquote>
              ))}
            </section>
          )}

          {(a.experience || a.caveats) && (
            <section className="mt-8 grid gap-x-8 gap-y-4 md:grid-cols-2">
              {a.experience && (
                <div className="sheet">
                  <p className="text-sm font-bold text-orange-deep">川上牧場の実体験</p>
                  {toParagraphs(a.experience).map((t, i) => (
                    <p key={i} className="mt-2 text-sm leading-relaxed text-ink">{t}</p>
                  ))}
                </div>
              )}
              {a.caveats && (
                <div className="bg-butter-pale panel">
                  <p className="inline-flex items-center gap-1 text-sm font-bold text-orange-deep">
                    <Info size={14} /> 読むときの注意
                  </p>
                  {toParagraphs(a.caveats).map((t, i) => (
                    <p key={i} className="mt-2 text-sm leading-relaxed text-ink">{t}</p>
                  ))}
                </div>
              )}
            </section>
          )}

        </>
      ) : sum?.abstract ? (
        <>
          <section id="yoyaku" className="mt-8 scroll-mt-20 sheet">
            <h2 className="text-sm font-bold text-orange-deep tracking-wide">要約</h2>
            <p className="mt-2 leading-relaxed text-ink">{sum.abstract}</p>
            <p className="mt-2 text-xs text-ink-soft">podyの記事の「まとめ」より。固有名詞や数字に誤りが含まれることがあります。</p>
          </section>
          {sum.points.length > 0 && (
            <section className="mt-6">
              <h2 className="h-article">要点</h2>
              <ul className="mt-3 space-y-2">
                {sum.points.map((k, i) => (
                  <li key={i} className="flex gap-3 leading-relaxed">
                    <span className="shrink-0 mt-2 h-2 w-2 rounded-full bg-orange" />
                    <span>{k}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      ) : episode.hasTranscript ? (
        // 要約の無い回は、全文が届くまで1画面ぶんの場所を取っておく（届いたときに下の部分が押し下げられるのを防ぐ・2026-12-24）
        !transcript && !failed && <Loading label="全文を読み込んでいます…" className="mt-8" />
      ) : (
        /* 全文も要約も無い回だけ、どこで読めるかを案内する（全文がある回は、この下の全文が主役） */
        <section className="mt-8 sheet">
          <p className="font-bold text-ink">この回は、まだこのサイトで読めません。</p>
          <p className="mt-2 text-sm leading-relaxed text-ink">
            {episode.paidNote
              ? 'この回の全文は note の記事として公開しています（下に案内があります）。配信本体は Pody で聴けます。'
              : '配信本体は Pody で聴けます。全文は、記事ができしだいこのサイトに追加していきます。'}
          </p>
        </section>
      )}

      {failed && (
        <section role="alert" className="mt-10 sheet">
          <p className="font-bold text-ink">配信の全文を読み込めませんでした。</p>
          <button
            type="button"
            onClick={() => {
              setFailed(false)
              setAttempt((n) => n + 1)
            }}
            className="mt-3 btn-secondary"
          >
            もう一度読み込む
          </button>
        </section>
      )}

      {transcript && (
        <section id="zenbun" className="mt-10 scroll-mt-20">
          <button
            onClick={() => setShowTranscript((v) => !v)}
            aria-expanded={showTranscript}
            className="w-full flex items-center justify-between text-left sheet"
          >
            <span>
              <span className="font-bold text-ink">
                {episode.transcriptSource === 'note'
                  ? '配信の全文（noteの記事より）'
                  : episode.transcriptSource === 'pody'
                    ? '配信の全文（podyの記事より）'
                    : '配信の全文（文字起こし）'}
              </span>
              <span className="block text-sm text-ink-soft mt-0.5">
                {episode.transcriptSource === 'note'
                  ? 'noteで無料公開されている記事の本文です。AIによる文字起こしを含むため、固有名詞や数字に誤りが含まれることがあります。'
                  : episode.transcriptSource === 'pody'
                    ? 'podyがこの回の音声からAIで起こした記事です。章ごとの見出しと要点つき。固有名詞や数字に誤りが含まれることがあります。'
                    : '自動文字起こしのため、固有名詞や数字に誤りが含まれることがあります。'}
                約 {Math.round(transcript!.length / 100) * 100} 字
              </span>
            </span>
            {showTranscript ? <ChevronUp size={26} className="ml-3 shrink-0" aria-hidden="true" /> : <ChevronDown size={26} className="ml-3 shrink-0" aria-hidden="true" />}
          </button>
          {showTranscript && (
            <div className="mt-4 sheet">
              <TranscriptToc text={bodyText!} />
              <TranscriptBody text={bodyText!} />
              {/* 長い全文を読み終えた人が、要点に戻れるように */}
              {(a || sum?.abstract) && (
                <p className="pt-4">
                  <a
                    href="#yoyaku"
                    onClick={(e) => {
                      e.preventDefault()
                      document.getElementById('yoyaku')?.scrollIntoView({ block: 'start' })
                    }}
                    className="link-more"
                  >
                    <ArrowUp size={16} aria-hidden="true" /> 要約へ戻る
                  </a>
                </p>
              )}
              {episode.transcriptSource === 'note' && episode.noteUrl && (
                <p className="pt-2 text-sm text-ink-soft">
                  出典：
                  <a href={episode.noteUrl} target="_blank" rel="noreferrer" className="underline decoration-orange hover:text-orange-deep">
                    noteの記事を開く
                  </a>
                </p>
              )}
              {episode.transcriptSource === 'pody' && episode.podyUrl && (
                <p className="pt-2 text-sm text-ink-soft">
                  出典：
                  <a href={episode.podyUrl} target="_blank" rel="noreferrer" className="underline decoration-orange hover:text-orange-deep">
                    podyで読む（音声つき・章ごとに再生できます）
                  </a>
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {/* スマホ: 固定だった「質問する」を、読み終わりの位置に置く（本文に重ねないため・2026-12-24）。PC は上のメニューにある */}
      <AskButton className="mt-8" />

      {/* noteの有料記事になっている回は、このサイトに全文を置いていない＝どこで読めるかを正直に案内する */}
      {episode.paidNote && (
        <section className="mt-8 bg-butter-pale panel">
          <p className="inline-flex items-center gap-1.5 font-bold text-ink">
            <BookOpen size={16} className="text-orange-deep" /> もっと詳しくは、noteの記事で。
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink">
            この回の全文は、note{'の'}
            {episode.notePrice ? `有料記事（${episode.notePrice.toLocaleString()}円）` : 'メンバーシップ限定記事'}
            として公開しています。数字の出どころや、配信で話しきれなかったところまで書いてあります。
            配信の音声そのものは、Pody・Spotify・YouTube でどなたでも無料で聴けます。
          </p>
          <a
            href={note.url}
            target="_blank"
            rel="noreferrer"
            className="mt-4 btn-primary"
          >
            <BookOpen size={16} />
            {note.exact
              ? episode.notePrice
                ? `note で読む（${episode.notePrice.toLocaleString()}円）`
                : 'note で読む（メンバーシップ限定）'
              : 'note で探す'}
          </a>
        </section>
      )}

      <section className="mt-8">
        <p className="text-sm font-bold text-ink-soft mb-2">ほかの場所で聴く・読む</p>
        <div className="flex flex-wrap gap-2">
          <a href={note.url} target="_blank" rel="noreferrer" className="btn-primary">
            <BookOpen size={16} />{' '}
            {note.exact
              ? episode.paidNote
                ? episode.notePrice
                  ? `note で読む（${episode.notePrice.toLocaleString()}円）`
                  : 'note で読む（メンバーシップ限定）'
                : 'note で読む'
              : 'note で探す'}
          </a>
          <a href={youtube.url} target="_blank" rel="noreferrer" className="btn-secondary">
            <Youtube size={16} className="text-red-600" /> {youtube.exact ? 'YouTube で聴く' : 'YouTube で探す'}
          </a>
          <a href={spotify.url} target="_blank" rel="noreferrer" className="btn-secondary">
            <AudioLines size={16} className="text-green-600" /> {spotify.exact ? 'Spotify で聴く' : 'Spotify で探す'}
          </a>
          <a href={episode.podyUrl ?? LINKS.pody} target="_blank" rel="noreferrer" className="btn-secondary">
            <Headphones size={16} /> {episode.podyUrl ? 'Pody で読む・聴く' : 'Pody（番組ページ）'}
          </a>
        </div>
        <p className="mt-2 text-sm text-ink-soft">
          「探す」のボタンは、この回のタイトルで各サービス内を検索します。通常は先頭に該当回が表示されます。
          {!episode.podyUrl && <>Podyでは配信日（{formatDate(episode.date)} 前後）から探せます。</>}
        </p>
      </section>

      <section className="mt-8 sheet">
        <p className="text-sm font-bold text-ink">この回を人に教える</p>
        <ShareBar title={episode.title} url={`${location.origin}${location.pathname}`} />
        {(a?.tags ?? []).length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-ink-soft">この回のことば：</span>
            {(a?.tags ?? []).map((t) => (
              <Link key={t} to={`/browse?q=${encodeURIComponent(t)}`} className="chip">
                #{t}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 両方の相手に当たる回は、来る人の多い飲む人向けの文面を既定にする */}
      <NextSteps compact audience={episode.audience.includes('consumer') ? 'consumer' : 'student'} />

      <nav className="mt-10 grid gap-x-8 gap-y-4 sm:grid-cols-2 text-sm">
        {older && (
          <Link to={`/e/${older.id}`} className="sheet">
            <span className="inline-flex items-center gap-1 text-xs text-ink-soft">
              <ArrowLeft size={14} /> 前の配信
            </span>
            <span className="block mt-1 font-bold text-ink line-clamp-2">{older.title}</span>
          </Link>
        )}
        {newer && (
          <Link to={`/e/${newer.id}`} className="sm:text-right sheet">
            <span className="inline-flex items-center gap-1 text-xs text-ink-soft">
              次の配信 <ArrowRight size={14} />
            </span>
            <span className="block mt-1 font-bold text-ink line-clamp-2">{newer.title}</span>
          </Link>
        )}
      </nav>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="h-article">関連する配信</h2>
          <div className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {related.map((e) => (
              <EpisodeCard key={e.id} episode={e} />
            ))}
          </div>
        </section>
      )}
    </article>
  )
}
