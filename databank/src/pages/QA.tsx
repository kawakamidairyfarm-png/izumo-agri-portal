import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, FileText, Headphones, HelpCircle, MessageCircle } from 'lucide-react'
import { formatDate, topicByKey } from '../lib/data'
import { LINKS } from '../lib/links'
import Loading from '../components/Loading'
import LoadFailed from '../components/LoadFailed'
import { useQALoad } from '../lib/qa'
import { splitParagraph } from '../lib/transcript'

/**
 * 届いた質問1問のページ（/q/<id>・2026-09-27）。
 * 「牛乳 原価」のように質問そのもので調べる人の入口。答えの要約・答えた回・同じテーマの質問・自分の質問を送る、を1枚に。
 * 答えは配信の記事（編集した記事、または pody の記事）をもとにしたもの。ここで新しい答えは作らない。
 */
export default function QAPage() {
  const { id = '' } = useParams()
  const { rows: all, failed } = useQALoad()
  if (failed)
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <LoadFailed what="この質問" />
      </div>
    )
  // 1画面ぶんの場所を先に取る。取らないと、答えが届いたときに下のフッターが大きく押し下げられる（2026-12-24）
  if (!all) return <Loading label="質問と答えを読み込んでいます…" className="mx-auto max-w-3xl px-4 py-8" />
  const item = all.find((x) => x.id === id)
  if (!item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-bold">この質問は見つかりませんでした。</p>
        <Link to="/questions" className="mt-3 inline-flex items-center gap-1 text-orange-deep font-bold">
          <ArrowLeft size={16} /> 届いた質問をすべて見る
        </Link>
      </div>
    )
  }
  // この閲覧の間に開いた質問ページの数（同じ質問は1回と数える）。11/5〜11/15、検索で来た人が質問ページを7〜15ページ続けて読んでいたが、
  // 冊子の案内は「続けて読む」の下にあり一度も押されなかった。3問目からは案内を「続けて読む」の上に出す（2026-11-15）
  const qSeen = (() => {
    try {
      const seen = new Set<string>(JSON.parse(sessionStorage.getItem('db-q-seen') || '[]'))
      seen.add(item.id)
      sessionStorage.setItem('db-q-seen', JSON.stringify([...seen]))
      return seen.size
    } catch {
      return 1
    }
  })()
  const e = item.episode
  const topic = e.topics.map((k) => topicByKey(k)).find(Boolean)
  // 質問の形をした短いもの（感想や長いコメントは外す）を、テーマの重なりが多い順・答えの要約がある順・新しい回から
  const overlap = (x: (typeof all)[number]) => x.episode.topics.filter((t) => e.topics.includes(t)).length
  const same = all
    .filter((x) => x.id !== item.id && overlap(x) > 0 && x.q.length >= 10 && x.q.length <= 60 && /[？?]/.test(x.q))
    .sort(
      (x, y) =>
        overlap(y) - overlap(x) ||
        Number(Boolean(y.a)) - Number(Boolean(x.a)) ||
        (x.episode.date < y.episode.date ? 1 : x.episode.date > y.episode.date ? -1 : 0),
    )
    .slice(0, 4)
  const paras = item.a ? item.a.split(/\n+/).flatMap((t) => splitParagraph(t, 90, 30)) : []

  /* 質問で検索して来た人への受け皿（2026-10-14）。答えを読み終えたところに、同じ「なぜ？」の答えを10問まとめた冊子を置く。
     5ページ目の小窓（メンバーシップ）は12回出て押されたのは0回だったのでやめ、こちらに替えた */
  const offer = (
    <section className="mt-8 bg-sky-pale panel">
      <p className="text-sm font-bold text-orange-deep">{qSeen >= 3 ? `質問を${qSeen}問読んだ方へ` : 'ほかの「なぜ？」もまとめて読む'}</p>
      <h2 className="mt-1 h-article [text-wrap:balance]">『牛乳の「なぜ？」10の答え』を無料で受け取る</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink">
        牧場によく届く質問10問の答えを、1冊のPDFにまとめました。メルマガに登録すると、すぐに届きます（『ゼロから酪農を始める 読む順番』『和牛交配チェック 活用ガイド』も一緒に届きます）。
      </p>
      <a
        href={LINKS.newsletter}
        target="_blank"
        rel="noreferrer"
        className="mt-4 btn-primary"
      >
        <FileText size={18} /> 登録してPDFを受け取る（無料）
      </a>
    </section>
  )

  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <nav aria-label="いまの場所" className="crumbs">
        <Link to="/questions" className="hover:text-ink">届いた質問</Link>
        {topic && (
          <>
            <span>›</span>
            <Link to={`/t/${topic.key}`} className="hover:text-ink">{topic.label}</Link>
          </>
        )}
      </nav>

      <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-orange-deep">
        <HelpCircle size={16} /> 牧場に届いた質問
      </p>
      <h1
        className={`mt-1 font-bold leading-snug text-ink [overflow-wrap:anywhere] ${
          item.q.length > 50 ? 'text-xl md:text-2xl' : 'text-2xl md:text-3xl'
        }`}
      >
        {item.q}
      </h1>

      <section className="mt-6 sheet">
        <h2 className="text-sm font-bold text-orange-deep">配信で答えたこと（要約）</h2>
        {paras.length > 0 ? (
          <div className="mt-2 space-y-2 leading-relaxed text-ink">
            {paras.map((t, i) => (
              <p key={i}>{t}</p>
            ))}
          </div>
        ) : (
          <p className="mt-2 leading-relaxed text-ink">答えは、この回の配信で話しています。</p>
        )}
        <small className="mt-3 block text-xs text-ink-soft">
          <time dateTime={e.date}>{formatDate(e.date)}</time>の配信の記事をもとにまとめたものです。答えは配信時点の経験と意見です。
        </small>
      </section>

      <section className="mt-6 bg-mist panel">
        <p className="text-sm font-bold text-ink">この質問に答えた回</p>
        <Link to={`/e/${e.id}`} className="mt-1 block font-bold text-orange-deep underline decoration-orange underline-offset-4 hover:text-ink">
          {e.title}
        </Link>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to={`/e/${e.id}`} className="btn-primary">
            <BookOpen size={16} /> この回を読む
          </Link>
          <a
            href={e.podyUrl ?? LINKS.pody}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary"
          >
            <Headphones size={16} /> 音声で聴く
          </a>
        </div>
      </section>

      {qSeen >= 3 && offer}
      {same.length > 0 && (
        // 検索で質問ページに来た人は、10/14〜10/21 の6訪問とも1ページで帰っていた。次に読む質問を、答えのすぐ下（案内より前）に置く（2026-10-21）
        <section className="mt-8">
          <h2 className="h-article">続けて読む：同じテーマの質問</h2>
          <ul className="mt-3 rows">
            {same.map((x) => (
              <li key={x.id}>
                <Link to={`/q/${x.id}`} className="flex items-start gap-3 px-1 py-4 hover:bg-butter-pale">
                  <span className="shrink-0 font-bold text-orange-deep">Q</span>
                  <span className="min-w-0 flex-1 text-ink [overflow-wrap:anywhere]">{x.q}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {qSeen < 3 && offer}

      <section className="mt-6 bg-butter text-ink panel">
        <p className="text-sm font-bold text-ink">あなたの「なぜ？」も</p>
        <h2 className="mt-1 text-xl font-bold [text-wrap:balance]">あなたの質問が、誰かの牛乳をもっとおいしくする。</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink">牛乳や牛のことで気になったことを、LINEで送ってください。毎朝の配信で答えています。</p>
        <a href={LINKS.line} target="_blank" rel="noreferrer" className="mt-4 btn-line">
          <MessageCircle size={18} /> 質問を送る（LINE）
        </a>
      </section>

      <Link to="/questions" className="mt-6 link-more">
        届いた質問をすべて見る <ArrowRight size={16} />
      </Link>
    </article>
  )
}
