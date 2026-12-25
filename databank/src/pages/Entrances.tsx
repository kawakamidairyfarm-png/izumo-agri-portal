import { Link } from 'react-router-dom'
import { ArrowRight, Compass, HandHeart, HelpCircle } from 'lucide-react'
import { PageHero } from '../components/PageHead'
import Section from '../components/Section'
import EpisodeCard from '../components/EpisodeCard'
import SearchBox from '../components/SearchBox'
import NextSteps from '../components/NextSteps'
import { ARTICLES, GROUPS, episodesForTopic, leadOf, stats } from '../lib/data'
import { StairLadder } from './Stairs'
import { PATHS, resolvePath } from '../lib/paths'

function Hero({
  eyebrow,
  title,
  lead,
  placeholder,
  hint,
  tone,
}: {
  eyebrow: string
  title: string
  lead: string
  /** 検索窓の例。読む人に合わせて変える（志す人には就農の質問、飲む人には牛乳の質問） */
  placeholder?: string
  /** 検索窓の下の添え書き */
  hint?: string
  tone: 'butter' | 'sky'
}) {
  return (
    <PageHero tone={tone} eyebrow={eyebrow} title={title} lead={lead} width="max-w-5xl">
      <div className="mt-6 max-w-xl">
        <SearchBox placeholder={placeholder} />
        {hint && <p className="mt-2 text-sm text-ink">{hint}</p>}
      </div>
    </PageHero>
  )
}

export function ForStudents() {
  const paths = PATHS.filter((p) => p.audience !== 'consumer')
  const picks = ARTICLES.filter((e) => e.audience.includes('student')).slice(0, 6)
  return (
    <>
      <Hero
        tone="sky"
        eyebrow="はじめに ── 酪農を志す人へ"
        title="酪農家になるための、読む順番。"
        lead="川上牧場は毎年、研修生と高校生・中学生を受け入れています。配信では、その人たちに実際に話してきたことをそのまま語っています。就農の準備、資金、資格、牛の健康、飼料設計、改良。迷わないように、読む順番を決めました。"
      />

      <Section title="あなたはいま、どこ？" lead="憧れの段から、飼っている段まで。いまの自分に近い段から読むと早く着きます。">
        <StairLadder audience="student" />
      </Section>

      <Section title="学ぶ順番" lead="迷ったら、この順で。">
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          {paths.map((p) => (
            <Link
              key={p.key}
              to={`/paths/${p.key}`}
              className="sheet"
            >
              <p className="text-sm font-bold text-orange-deep">{resolvePath(p).length} 回</p>
              <h3 className="mt-1 flex items-start justify-between gap-3 text-h3 font-bold text-ink">
                {p.title} <ArrowRight size={20} className="mt-1 shrink-0" aria-hidden="true" />
              </h3>
              <p className="mt-2 text-base text-ink">{p.lead}</p>
            </Link>
          ))}
        </div>
      </Section>

      <Section title="テーマから探す" lead="話した中身で分けた棚です。" more={{ to: '/topics', label: 'テーマをすべて見る' }}>
        <div className="flex flex-wrap gap-2">
          {GROUPS.filter((g) => g.audience !== 'consumer')
            .flatMap((g) => g.subs)
            .map((t) => (
              <Link key={t.key} to={`/t/${t.key}`} className="chip">
                {t.label} <span className="text-ink-soft">{episodesForTopic(t.key).length}</span>
              </Link>
            ))}
          <Link to="/browse?series=trainee" className="chip">
            研修生と配信シリーズ
          </Link>
          <Link to="/browse?series=lecture2021" className="chip">
            2021年 研修講義（飼料・遺伝）
          </Link>
        </div>
      </Section>

      <Section title="要約つきの回" more={{ to: '/browse?audience=student&has=article', label: 'もっと見る' }}>
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2 lg:grid-cols-3">
          {picks.map((e) => (
            <EpisodeCard key={e.id} episode={e} />
          ))}
        </div>
      </Section>

      <NextSteps audience="student" />
    </>
  )
}

export function ForConsumers() {
  const paths = PATHS.filter((p) => p.audience !== 'student')
  const qas = ARTICLES.filter((e) => e.audience.includes('consumer'))
    .flatMap((e) => e.article!.qa.slice(0, 1).map((qa) => ({ ...qa, episode: e })))
    .slice(0, 8)
  const picks = ARTICLES.filter((e) => e.audience.includes('consumer')).slice(0, 6)
  return (
    <>
      <Hero
        tone="butter"
        eyebrow="牛乳を飲む人へ"
        title="牛乳の「なぜ？」に、酪農家が答えます。"
        lead="原価はいくら？ なぜバターだけ高い？ 給食の牛乳とスーパーの牛乳は何が違う？ 雄の子牛はどうなる？ 牧場に届いた質問に、出雲の酪農家が毎朝の配信で答えてきた記録です。登録もお金も要りません。"
        placeholder="例：なぜバターだけ高いの？"
        hint={`気になる言葉を入れると、${stats.episodes}回の中から探せます。たとえば「バター」「給食」「乳糖不耐症」。`}
      />

      <Section title="あなたはいま、どこ？" lead="スーパーで気になった段から、応援したくなった段まで。いまの自分に近い段から。">
        <StairLadder audience="consumer" />
      </Section>

      <Section title="よくある質問" lead="配信で実際に答えた質問から。" more={{ to: '/questions', label: '届いた質問をすべて見る' }}>
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          {qas.map((x, i) => (
            <Link key={i} to={`/e/${x.episode.id}`} className="sheet">
              <p className="inline-flex items-start gap-2 font-bold text-ink">
                <HelpCircle size={18} className="shrink-0 mt-0.5 text-orange-deep" />
                {x.q}
              </p>
              <p className="mt-2 text-base text-ink">{leadOf(x.a)}</p>
              <p className="mt-2 text-sm text-ink-soft">出典：{x.episode.title}</p>
            </Link>
          ))}
        </div>
      </Section>

      <Section title="読む順番">
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          {paths.map((p) => (
            <Link
              key={p.key}
              to={`/paths/${p.key}`}
              className="sheet"
            >
              <p className="text-sm font-bold text-orange-deep">{resolvePath(p).length} 回</p>
              <h3 className="mt-1 flex items-start justify-between gap-3 text-h3 font-bold text-ink">
                {p.title} <ArrowRight size={20} className="mt-1 shrink-0" aria-hidden="true" />
              </h3>
              <p className="mt-2 text-base text-ink">{p.lead}</p>
            </Link>
          ))}
        </div>
      </Section>

      <Section title="要約つきの回" more={{ to: '/browse?audience=consumer&has=article', label: 'もっと見る' }}>
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2 lg:grid-cols-3">
          {picks.map((e) => (
            <EpisodeCard key={e.id} episode={e} />
          ))}
        </div>
      </Section>

      {/* 消費者版シミュレーターの紹介カードへ（/tools/#consumer。2026-11-27） */}
      <section className="mx-auto max-w-5xl px-4 pb-10">
        <div className="sheet">
          <div className="flex items-start gap-3">
            <Compass className="text-orange-deep shrink-0 mt-1" />
            <div>
              <h2 className="text-h3 font-bold text-ink">自分と酪農の関わり方を、振り返ってみる</h2>
              <p className="mt-1 text-base text-ink">
                買い方・食べ方・知る・つながる・お金の回し方・伝える。6つの視点で今の自分を振り返る、牛乳を飲む人向けのシミュレーターがあります。
              </p>
              <Link to="/tools#consumer" className="link-more mt-1 text-base">
                消費者版のシミュレーターを見る <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <NextSteps audience="consumer" />

      <section className="mx-auto max-w-5xl px-4 pb-4">
        <div className="bg-butter-pale panel">
          <div className="flex items-start gap-3">
            <HandHeart className="text-orange-deep shrink-0 mt-1" />
            <div>
              <h2 className="text-h3 font-bold text-ink">買う以外の応援もあります</h2>
              <p className="mt-1 text-base text-ink">
                配信を聴く、コメントを残す、牧場のことを誰かに話す。それだけで酪農家の力になると、配信で何度も語られています。
              </p>
              <Link to="/e/2026-03-21_support-beyond-buying" className="link-more mt-1 text-base">
                「牛乳を買う以外の応援方法」を読む <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
