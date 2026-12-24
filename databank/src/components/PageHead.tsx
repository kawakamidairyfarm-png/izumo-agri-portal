import { paragraphs } from '../lib/data'
import { Hill, Splash, type SplashShape } from './Milk'

/** 一覧のページの頭。題名の前に、名前の横と同じミルクの飛沫を置く */
export function PageTitle({ eyebrow, children, shape = 'puddle', tone = 'text-sky' }: { eyebrow?: string; children: React.ReactNode; shape?: SplashShape; tone?: string }) {
  return (
    <header>
      {eyebrow && <p className="mb-1 text-sm font-bold text-orange-deep">{eyebrow}</p>}
      <div className="flex items-start gap-3">
        <Splash shape={shape} className={`mt-[0.1em] h-8 w-9 shrink-0 md:h-11 md:w-12 ${tone}`} />
        <h1 className="min-w-0 text-h1 font-black text-ink [text-wrap:balance]">{children}</h1>
      </div>
    </header>
  )
}

const TONES = {
  butter: { band: 'bg-butter', edge: 'text-butter', marks: ['text-sky', 'text-milk', 'text-coral'] },
  sky: { band: 'bg-sky', edge: 'text-sky', marks: ['text-butter', 'text-milk', 'text-coral'] },
  leaf: { band: 'bg-leaf', edge: 'text-leaf', marks: ['text-butter', 'text-milk', 'text-orange'] },
} as const

/**
 * 相手別の入口の頭。色の面で「だれのためのページか」を分ける（飲む人＝黄、志す人＝水色、学校＝黄緑）。
 * 飛沫は文字の無い右側だけに固定で置き、字に重なる幅では出さない。
 */
export function PageHero({
  tone = 'butter',
  eyebrow,
  title,
  lead,
  width = 'max-w-6xl',
  children,
}: {
  tone?: keyof typeof TONES
  eyebrow?: React.ReactNode
  title: React.ReactNode
  lead?: string
  width?: string
  children?: React.ReactNode
}) {
  const t = TONES[tone]
  return (
    <section>
      <div className={`relative overflow-hidden ${t.band}`}>
        <div aria-hidden="true" className="absolute inset-y-0 right-0 hidden w-[30%] xl:block">
          <Splash shape="cloud" className={`absolute right-[6%] top-[14%] w-32 ${t.marks[0]}`} />
          <Splash shape="spark" className={`absolute right-[44%] top-[44%] w-24 ${t.marks[1]}`} />
          <Splash shape="swoop" className={`absolute right-[4%] top-[62%] w-28 ${t.marks[2]}`} />
        </div>
        <div className={`relative mx-auto ${width} px-4 pb-6 pt-9 md:pb-8 md:pt-14`}>
          {eyebrow && <p className="text-base font-bold text-ink">{eyebrow}</p>}
          <h1 className="mt-1 max-w-3xl text-h1 font-black text-ink [text-wrap:balance]">{title}</h1>
          {lead &&
            paragraphs(lead).map((p, i) => (
              <p key={i} className={`${i === 0 ? 'mt-4' : 'mt-2'} max-w-prose text-base text-ink md:text-[17px]`}>
                {p}
              </p>
            ))}
          {children}
        </div>
      </div>
      <Hill dir="down" className={`-mt-px h-4 md:h-8 ${t.edge}`} />
    </section>
  )
}
