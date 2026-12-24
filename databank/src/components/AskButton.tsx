import { MessageCircle } from 'lucide-react'
import { LINKS } from '../lib/links'

/** スマホの「質問する」（LINE）。字に重ねないよう、固定せずに文の流れの中へ置く。PC は上のメニューにある */
export default function AskButton({ className = '' }: { className?: string }) {
  return (
    <p className={`${className} md:hidden`}>
      <a href={LINKS.line} target="_blank" rel="noreferrer" className="btn-line border-2 border-ink px-4" aria-label="LINEで質問する">
        <MessageCircle size={18} aria-hidden="true" /> 質問する
      </a>
    </p>
  )
}
