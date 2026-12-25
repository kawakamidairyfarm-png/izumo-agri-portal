/** 読み込み中の骨組みの、行の長さ（％）。見出し1本と本文2本で1まとまり */
const LINES = [58, 100, 82]

/**
 * 読み込み中の骨組み。どの画面でも同じ形にする（2026-12-25）。
 * 届くまで2画面ぶんの場所を取り、少し送って待っている人の画面でも、届いたときに下の部分が動かないようにする。
 * 灰色の線は飾りなので読み上げず、言葉の方を伝える。
 */
export default function Loading({ label, className = '' }: { /** 近くで別に知らせているとき（検索中の件数など）は省く */ label?: string; className?: string }) {
  return (
    <div className={`h-[200vh] overflow-hidden ${className}`}>
      {label && <p role="status" className="text-sm text-ink-soft">{label}</p>}
      <div aria-hidden="true" className="mt-4 space-y-8">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="space-y-3 border-t border-rule pt-5">
            {LINES.map((w, j) => (
              <div key={w} className={`bg-mist ${j === 0 ? 'h-6' : 'h-4'}`} style={{ width: `${w}%` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
