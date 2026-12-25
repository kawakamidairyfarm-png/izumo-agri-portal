import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { warmSearch } from '../lib/search'

const SUGGESTIONS = ['資金', '資格', '非農家', '研修', '乳房炎', '飼料設計', '改良', '後継者', '牛乳の原価']

export default function SearchBox({
  initial = '',
  large = false,
  placeholder = '例：牧場を始めるのに資金はいくら？',
  suggestions = SUGGESTIONS,
  onSearch,
}: {
  initial?: string
  /** 検索窓の下に、例の言葉を並べる */
  large?: boolean
  /** 読む人に合わせて例を変える（志す人には就農の質問、飲む人には牛乳の質問） */
  placeholder?: string
  /** 検索窓の下に並べる言葉。placeholder と同じく、読む人に合わせて差し替える */
  suggestions?: string[]
  onSearch?: (q: string) => void
}) {
  const [q, setQ] = useState(initial)
  // 「戻る」やメニューで検索の言葉が変わったら、欄の中も合わせる
  const [last, setLast] = useState(initial)
  if (last !== initial) {
    setLast(initial)
    setQ(initial)
  }
  // 変換が決まって手が止まったら、その言葉の索引だけを先に読む（変換の途中のかなでは読まない）
  const [typed, setTyped] = useState('')
  useEffect(() => {
    if (!typed) return
    const t = setTimeout(() => warmSearch(typed), 200)
    return () => clearTimeout(t)
  }, [typed])
  const nav = useNavigate()
  const submit = (value: string) => {
    const v = value.trim()
    if (onSearch) onSearch(v)
    else nav(v ? `/browse?q=${encodeURIComponent(v)}` : '/browse')
  }
  return (
    <div>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          submit(q)
        }}
        className="flex h-[52px] items-center gap-2 rounded-full border-2 border-ink bg-milk pl-3.5 pr-[3px] focus-within:ring-2 focus-within:ring-ink md:pl-4"
      >
        <Search className="shrink-0 text-ink" size={24} aria-hidden="true" />
        {/* 16px より小さいと、iPhone が押した瞬間に画面を拡大する */}
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            if (!(e.nativeEvent as InputEvent).isComposing) setTyped(e.target.value)
          }}
          onCompositionEnd={(e) => setTyped(e.currentTarget.value)}
          placeholder={placeholder}
          className="search-input h-11 min-w-0 flex-1 bg-milk text-base text-ink caret-orange focus-visible:shadow-none focus-visible:outline-none"
          autoComplete="off"
          enterKeyHint="search"
          aria-label="検索"
        />
        <button type="submit" className="h-11 shrink-0 rounded-full bg-sky px-5 text-base font-bold text-ink transition-colors hover:bg-sky-deep">
          検索
        </button>
      </form>
      {large && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-ink-soft">例：</span>
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setQ(s)
                submit(s)
              }}
              className="chip"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
