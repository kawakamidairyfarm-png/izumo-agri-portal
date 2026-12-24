import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, ChevronRight, ExternalLink, FileText, Headphones } from 'lucide-react'
import { Cheese, Hill, MilkCarton, Splash, type SplashShape } from '../components/Milk'
import NextSteps from '../components/NextSteps'
import SearchBox from '../components/SearchBox'
import Section from '../components/Section'
import { ARTICLES, EPISODES, SERIES, formatDate, stats, GROUPS } from '../lib/data'
import { seriesEpisodes } from '../lib/paths'
import { LINKS } from '../lib/links'
import { qaId, useAllQA } from '../lib/qa'
import { PHOTOS } from '../lib/photos'

const ART = `${import.meta.env.BASE_URL}art/`

/** トップに出す3問（質問の住所で指定）。題名も答えも届いた質問のデータから出す。無くなったら、飲む人向けの新しい質問で埋める */
const PICKS = ['86673ef6', '7af8a19c', '4aa14eca']
const Q_MARKS: { shape: SplashShape; tone: string }[] = [
  { shape: 'plop', tone: 'text-sky' },
  { shape: 'bud', tone: 'text-coral' },
  { shape: 'squash', tone: 'text-leaf' },
]

/** 見出しの1文字ずつ。y は下げる量（字の大きさに対する割合）、r は傾き。弧になるように並べる */
type Glyph = [char: string, y: number, r: number]
const TITLE: Glyph[][] = [
  [['牛', 0.32, -9], ['乳', 0.1, -6], ['の', 0, -3], ['、', 0.02, 0]],
  [['な', 0, 4], ['ぜ', 0.13, 6], ['？', 0.33, 9]],
]

/** 画面の端と、中央からの決まった位置に置く飛沫。字とボタンには重ならない場所だけ（動かさない） */
const SPLASHES: { shape: SplashShape; className: string }[] = [
  // スマホ
  { shape: 'trident', className: 'md:hidden -left-6 top-[30px] w-[54px] text-coral' },
  { shape: 'leap', className: 'md:hidden -right-5 top-[28px] w-[62px] text-sky' },
  // タブレットから
  { shape: 'leap', className: 'hidden md:block left-[calc(50%-340px)] top-[150px] w-[92px] text-sky' },
  { shape: 'pool', className: 'hidden md:block left-[calc(50%+260px)] top-[170px] w-[74px] text-butter' },
  // PC（両端と、内側にもう3つ）
  { shape: 'puddle', className: 'hidden lg:block left-[calc(50%-446px)] top-[113px] w-[78px] text-leaf' },
  { shape: 'trident', className: 'hidden lg:block left-[calc(50%+360px)] top-[84px] w-[78px] text-coral' },
  { shape: 'swoop', className: 'hidden lg:block left-[calc(50%+376px)] top-[284px] w-[62px] text-leaf' },
  { shape: 'cloud', className: 'hidden lg:block -left-8 top-[40px] w-[78px] text-sky' },
  { shape: 'twin', className: 'hidden lg:block -left-10 top-[160px] w-[80px] text-coral' },
  { shape: 'drip', className: 'hidden lg:block -left-3 top-[282px] w-[42px] text-butter' },
  { shape: 'streak', className: 'hidden lg:block -right-10 top-[44px] w-[96px] text-butter' },
  { shape: 'bud', className: 'hidden lg:block -right-3 top-[148px] w-[52px] text-orange' },
  { shape: 'spark', className: 'hidden lg:block -right-4 top-[266px] w-[78px] text-sky' },
]

/** 相手別の入口。飲む人・志す人を大きく、学校・企業・道具は1行ずつ */
const ENTRANCES = [
  { to: '/for-consumers', title: '牛乳を飲む人へ', text: '値段・給食・雄の子牛など、身近な「なぜ？」の答えを読む', bg: 'bg-butter', shape: 'cloud', tone: 'text-milk' },
  { to: '/for-students', title: '酪農を志す人へ', text: '資金・資格・研修など、酪農家になるまでを順番に読む', bg: 'bg-sky', shape: 'spark', tone: 'text-butter' },
] as const
const ENTRANCES_MORE = [
  { to: '/for-schools', title: '学校の先生・栄養士の方へ', text: '授業や給食だよりに使える質問と答え' },
  { to: '/expert', title: '企業・研究・メディアの方へ', text: '酪農の現場への相談・取材・講演' },
  { to: '/tools', title: '酪農の未来を考えるツール', text: '飲む人向け・つくる人向けの、2つのシミュレーター' },
]

export default function Home() {
  const allQA = useAllQA()
  const edited = ARTICLES.flatMap((e) => e.article!.qa.map((p) => ({ id: qaId(p.q), q: p.q, episode: e })))
  const picked = PICKS.map((id) => edited.find((x) => x.id === id)).filter((x) => x !== undefined)
  const spare = edited.filter((x) => x.episode.audience.includes('consumer') && !PICKS.includes(x.id))
  const questions = [...picked, ...spare].slice(0, 3)
  // 最近届いた質問。最初に目に入る長さで読み切れるものを、新しい順に探す（直近10件に無ければ一番新しいもの）
  const latestQ = allQA ? (allQA.slice(0, 10).find((r) => r.q.length <= 45) ?? allQA[0]) : null
  const latest = EPISODES.slice(0, 4)
  const trainee = SERIES.find((s) => s.key === 'trainee')!
  const lecture = SERIES.find((s) => s.key === 'lecture2021')!
  // SNS（Instagram・Threads・Facebook）の動画から来た人へ（2026-10-21）。10/14〜10/21 の来訪は Instagram が最多（14）なのに、
  // トップに着いて最初の画面で帰る人が多かった（12訪問のうち5）。動画は毎朝の配信の切り抜きなので、最近の回への案内をいちばん上に出す。
  // 2026-12-24 L改案: 検索と主なボタンを最初の画面に残すため、上は1行の案内にして、回の一覧は黄色い面のすぐ下に置く
  // 最初の描画で決める（描画のあとに切り替えると、見出しが下へずれて見える）
  const [fromSns] = useState(() => {
    try {
      const src = new URLSearchParams(location.search).get('utm_source') ?? sessionStorage.getItem('db-ref') ?? ''
      return /^(ig|instagram|threads)$|instagram\.com$|threads\.(net|com)$|facebook\.com$/.test(src)
    } catch {
      return false
    }
  })
  const recentForSns = EPISODES.filter((e) => !/メンバーシップ限定|牛群検定・バルク乳成績/.test(e.title)).slice(0, 3)
  const showSns = fromSns && recentForSns.length > 0

  return (
    <>
      {showSns && (
        <a href="#recent" className="flex min-h-11 items-center justify-center gap-2 bg-sky-pale px-4 text-[15px] font-bold text-ink underline decoration-sky decoration-2 underline-offset-4">
          動画の続きは、配信の全文で <ArrowDown size={18} aria-hidden="true" />
        </a>
      )}

      {/* 最初の画面（2026-12-24 L改案）: 白地にオレンジの「牛乳の、なぜ？」、ホルスタイン、黄色い面に検索と2つのボタン */}
      <section className="relative overflow-hidden">
        {SPLASHES.map((s, i) => (
          <Splash key={i} shape={s.shape} className={`absolute ${s.className}`} />
        ))}
        <div className="relative pt-3 text-center md:pt-4">
          <p className="text-sm font-bold text-ink md:text-lg">
            牛乳のむ？<span className="inline-block w-[1em]" />
            <span className="md:hidden">牧場から答える</span>
            <span className="hidden md:inline">出雲の牧場から、答えます。</span>
          </p>
          <h1 className="mt-1 text-[clamp(35px,11vw,54px)] font-bold leading-[1.2] text-orange md:mt-7 md:text-[clamp(62px,5.4vw,70px)] md:leading-none">
            <span className="sr-only">牛乳の、なぜ？</span>
            {TITLE.map((line, i) => (
              <span key={i} aria-hidden="true" className="block md:inline-block">
                {line.map(([ch, y, r]) => (
                  <span key={ch} className="inline-block" style={{ transform: `translateY(${y}em) rotate(${r}deg)` }}>
                    {ch}
                  </span>
                ))}
              </span>
            ))}
          </h1>
        </div>

        {/* 牛・牛乳パック・チーズ。390px（スマホ）と 1280px（PC）の案の位置を、幅に合わせて縮める */}
        <div className="relative mx-auto mt-[clamp(20px,6.4vw,30px)] aspect-[390/118] w-full max-w-[480px] md:mt-5 md:aspect-auto md:h-[214px] md:w-[740px] md:max-w-none">
          <Splash shape="puddle" className="absolute left-[13%] top-[-6%] w-[14.5%] text-leaf md:hidden" />
          <Splash shape="twin" className="absolute left-[81%] top-[9%] w-[14%] text-butter md:hidden" />
          <img
            src={`${ART}cow-520.webp`}
            srcSet={`${ART}cow-520.webp 520w, ${ART}cow-800.webp 800w, ${ART}cow-1200.webp 1200w`}
            sizes="(min-width: 768px) 490px, (min-width: 480px) 310px, 65vw"
            width={3072}
            height={1334}
            alt="はじける牛乳の中から顔を出す、ホルスタイン"
            fetchPriority="high"
            decoding="async"
            className="absolute left-1/2 top-[3%] h-auto w-[64.5%] -translate-x-1/2 md:top-0 md:w-[490px]"
          />
          <MilkCarton className="absolute bottom-0 left-[6%] w-[15%] md:bottom-1 md:left-0 md:w-[104px]" />
          <Cheese className="absolute bottom-0 left-[78%] w-[15.6%] md:bottom-4 md:left-[633px] md:w-[104px]" />
        </div>
      </section>

      <Hill dir="up" className="-mb-px mt-5 h-8 text-butter" />
      <section className="flow-root bg-butter pb-[18px] md:pb-3">
        <div className="relative mx-auto max-w-[744px] px-[18px] text-center">
          <h2 className="-mt-[14px] text-base font-bold leading-6 text-ink md:-mt-4 md:text-2xl md:leading-8">
            あなたの質問が、誰かの牛乳を
            <br className="md:hidden" />
            もっとおいしくする。
          </h2>
          <div className="mt-3.5 text-left md:mt-6">
            <SearchBox placeholder="牛乳や牛の「なぜ？」を探す" />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-[9px] md:gap-3 md:px-6">
            <a href={LINKS.line} target="_blank" rel="noreferrer" className="btn-line flex-1 whitespace-nowrap px-1 text-[15px] md:w-[206px] md:flex-none md:text-[16px]">
              LINEで質問する
            </a>
            <Link to="/questions" className="btn-secondary flex-1 whitespace-nowrap border-milk px-1 text-[15px] hover:border-ink md:w-[226px] md:flex-none md:text-[16px]">
              質問と答えを読む
            </Link>
            <p className="hidden pl-4 text-[15px] font-bold tabular-nums text-ink md:block">
              配信{stats.episodes}回{allQA && `・質問${allQA.length}件`}
            </p>
          </div>
        </div>
      </section>

      {showSns && (
        <section id="recent" className="scroll-mt-16 bg-sky-pale">
          <div className="mx-auto max-w-[1050px] px-[18px] py-5 md:px-4">
            <h2 className="text-h3 font-bold text-ink">動画の続きは、配信の全文で</h2>
            <p className="text-sm text-ink">動画は毎朝の配信の一部です。最近の回はこちら。</p>
            <ul className="mt-2 divide-y divide-ink/20">
              {recentForSns.map((e) => (
                <li key={e.id}>
                  <Link to={`/e/${e.id}`} className="flex min-h-11 items-start gap-3 py-2.5 hover:text-orange-deep">
                    <time dateTime={e.date} className="shrink-0 pt-0.5 text-sm font-bold tabular-nums text-ink-soft">
                      {formatDate(e.date).replace(/^\d+年/, '')}
                    </time>
                    <span className="line-clamp-2 min-w-0 flex-1 font-bold leading-snug [overflow-wrap:anywhere]">{e.title}</span>
                    <ChevronRight size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 牧場に届いた質問。3問だけ出し、残りは一覧へ */}
      <section className="mx-auto max-w-[1050px] px-[18px] pt-4 md:px-4 md:pt-5">
        <h2 className="text-center text-h2 font-bold text-orange">牧場に届いた質問</h2>
        <ul className="rows mt-2 border-b-0 md:border-b">
          {questions.map((x, i) => (
            <li key={x.id}>
              <Link to={`/q/${x.id}`} className="group flex min-h-[52px] items-center gap-2.5 py-2">
                <span aria-hidden="true" className="relative flex h-9 w-9 shrink-0 items-center justify-center">
                  <Splash shape={Q_MARKS[i].shape} className={`absolute inset-0 h-9 w-9 ${Q_MARKS[i].tone}`} />
                  <span className="relative text-lg font-bold leading-none">Q</span>
                </span>
                <span className="min-w-0 flex-1 text-base font-bold !leading-snug decoration-orange decoration-2 underline-offset-4 [text-wrap:balance] [word-break:auto-phrase] group-hover:underline md:text-lg">
                  {/* 「な／ぜ」「値／上がり」と言葉の途中で折れないようにする */}
                  {x.q.split(/(なぜ|値上がり|するのですか？|のですか？)/).map((s, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{s}</span> : s))}
                </span>
                <ArrowRight size={20} className="shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}
          <li className="md:border-b-0">
            <Link to="/questions" className="flex min-h-[52px] items-center justify-between gap-3 text-base font-bold md:justify-center">
              {allQA ? `全${allQA.length}件の質問を読む` : 'すべての質問を読む'}
              <ArrowRight size={20} className="shrink-0" aria-hidden="true" />
            </Link>
          </li>
        </ul>
      </section>

      {/* 入口は相手で分ける。階段の全項目はトップでは見せず、各入口ページ・/stairs に残す（2026-11-28） */}
      <Section title="あなたに合う入口から">
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {ENTRANCES.map((x) => (
            <Link key={x.to} to={x.to} className={`group panel relative flex items-start gap-4 overflow-hidden ${x.bg}`}>
              <Splash shape={x.shape} className={`absolute -right-5 -top-6 w-[88px] sm:w-24 ${x.tone}`} />
              <span className="relative min-w-0 flex-1">
                <span className="block text-h2 font-black text-ink">{x.title}</span>
                <span className="mt-1 block pr-10 text-base text-ink">{x.text}</span>
                <span className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-milk px-5 font-bold">
                  この入口へ <ArrowRight size={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                </span>
              </span>
            </Link>
          ))}
        </div>
        <ul className="rows mt-6">
          {ENTRANCES_MORE.map((x) => (
            <li key={x.to}>
              <Link to={x.to} className="group flex min-h-14 items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1 md:flex md:items-baseline md:gap-6">
                  <span className="block font-bold text-ink decoration-orange decoration-2 underline-offset-4 group-hover:underline md:w-72">{x.title}</span>
                  <span className="block text-sm text-ink-soft">{x.text}</span>
                </span>
                <ArrowRight size={20} className="shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {/* 最近の配信（最初は4件。一覧は /browse） */}
      <Section title="最近の配信" lead="毎朝の配信から。要約がない回も、タイトルで探せます。" more={{ to: '/browse', label: `配信を探す（全${stats.episodes}回）` }}>
        <ul className="rows">
          {latest.map((e) => (
            <li key={e.id}>
              <Link to={`/e/${e.id}`} className="group flex flex-col gap-0.5 py-3.5 sm:flex-row sm:items-baseline sm:gap-4">
                <span className="shrink-0 text-sm tabular-nums text-ink-soft sm:w-32">{formatDate(e.date)}</span>
                <span className="min-w-0 flex-1 font-bold text-ink decoration-orange decoration-2 underline-offset-4 group-hover:underline">{e.title}</span>
                <span className="inline-flex shrink-0 items-center gap-1 text-sm text-ink-soft">
                  {e.summary ? <FileText size={14} aria-hidden="true" /> : <Headphones size={14} aria-hidden="true" />}
                  {e.summary ? '要約あり' : e.hasTranscript ? '全文あり' : '音声'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {latestQ && (
          <Link to={`/q/${latestQ.id}`} className="group mt-5 flex items-center gap-3 bg-butter-pale px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-orange-deep">最近届いた質問</span>
              <span className="block font-bold text-ink decoration-orange decoration-2 underline-offset-4 group-hover:underline">{latestQ.q}</span>
            </span>
            <ArrowRight size={20} className="shrink-0" aria-hidden="true" />
          </Link>
        )}
      </Section>

      {/* 話しているのは（実名・実物・時間）。牛舎の写真はここで見せる */}
      <section className="mx-auto max-w-5xl px-4 pt-12 md:pt-16">
        <div className="grid items-center gap-6 md:grid-cols-2 md:gap-10">
          {PHOTOS.hero && (
            <img
              src={PHOTOS.hero}
              alt="川上牧場の牛舎。餌を食べる牛たち"
              loading="lazy"
              decoding="async"
              className="-mx-4 aspect-[4/3] w-[calc(100%+2rem)] max-w-none object-cover object-[30%_55%] md:mx-0 md:w-full md:rounded-panel"
            />
          )}
          <div>
            <div className="flex items-center gap-4">
              {PHOTOS.about && <img src={PHOTOS.about} alt="川上哲也" loading="lazy" decoding="async" className="h-20 w-20 shrink-0 rounded-full object-cover object-[center_30%]" />}
              <div>
                <p className="text-sm font-bold text-orange-deep">話しているのは</p>
                <h2 className="text-h2 font-black leading-snug text-ink">
                  川上哲也<span className="inline-block text-lg">（川上牧場）</span>
                </h2>
              </div>
            </div>
            <p className="mt-4 text-base text-ink">
              島根県出雲市で乳牛約80頭を飼う酪農家。非農家の出身で、10歳のときにゲーム『牧場物語』をきっかけに酪農家を志し、就農しました。
            </p>
            <p className="mt-2 text-base text-ink">
              第31回 全農酪農経営体験発表会 優秀賞。{stats.earliest.slice(0, 4)}年から毎朝の音声配信を続け、研修生や高校生・中学生の受け入れ、スポットワークを通じて400人以上を牧場に迎えてきました。
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-6">
              <Link to="/about" className="link-more">
                牧場とこのサイトについて <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <a href={LINKS.home} target="_blank" rel="noreferrer" className="link-more">
                川上牧場のホームページ <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 「まず、この順で読む」（学びの道筋4本）は、入口の階段7段と重なるのでトップから外した（2026-09-25）。道筋は /paths・二つの入口ページ・フッターに残る */}

      {/* まとまった連続回 */}
      <Section title="まとまった話を、続けて読む" lead="一つのテーマを何回かに分けて話した回です。">
        <div className="grid gap-8 md:grid-cols-2">
          {[trainee, lecture].map((s) => {
            const eps = seriesEpisodes(s.key)
            return (
              <div key={s.key} className="sheet">
                <h3 className="text-h3 font-bold text-ink">
                  {s.label} <span className="text-sm font-normal text-ink-soft">{eps.length} 回</span>
                </h3>
                <p className="mt-1 text-base text-ink">{s.description}</p>
                <ul className="mt-2">
                  {eps.slice(0, 3).map((e) => (
                    <li key={e.id}>
                      <Link to={`/e/${e.id}`} className="flex min-h-11 items-center gap-2 text-base text-ink decoration-orange underline-offset-4 hover:underline">
                        <Headphones size={16} className="shrink-0 text-orange" aria-hidden="true" />
                        <span className="line-clamp-1">{e.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link to={`/browse?series=${s.key}`} className="link-more mt-1">
                  {s.label}をすべて見る <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            )
          })}
        </div>
      </Section>

      {/* 棚（テーマ）は段の下に一段下げる。話した中身で分けた分類なので、言葉で探す人のために残す */}
      <Section title="テーマから探す" lead="話した中身で分けた棚です。気になる言葉から入れます。" more={{ to: '/topics', label: 'テーマをすべて見る' }}>
        <div className="rows">
          {GROUPS.map((g) => (
            <div key={g.key} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:gap-4">
              <p className="shrink-0 text-base font-bold text-ink sm:w-48">{g.label}</p>
              <ul className="flex flex-wrap gap-x-5">
                {g.subs.map((t) => (
                  <li key={t.key}>
                    <Link to={`/t/${t.key}`} className="inline-flex min-h-11 items-center text-base text-ink underline decoration-orange decoration-1 underline-offset-4 hover:decoration-2 sm:min-h-9">
                      {t.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {/* 読んだあとの次の一歩（無料の受け皿はメルマガ1つ。来る人の多くは飲む人なので、飲む人向けの文面を既定にする） */}
      <NextSteps audience="consumer" />
    </>
  )
}
