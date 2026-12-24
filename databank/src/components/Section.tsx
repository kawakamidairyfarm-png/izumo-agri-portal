import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

/** ページの中の大項目。見出しは中央・オレンジ（L改案の「牧場に届いた質問」と同じ）、「すべて見る」は中身の下に置く */
export default function Section({
  title,
  lead,
  more,
  children,
  className = '',
}: {
  title: string
  lead?: string
  more?: { to: string; label: string }
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`mx-auto max-w-5xl px-4 pt-12 pb-4 md:pt-16 ${className}`}>
      <div className="mb-5 text-center">
        <h2 className="text-h2 font-black text-orange [text-wrap:balance]">{title}</h2>
        {lead && <p className="mx-auto mt-1 max-w-prose text-base text-ink [text-wrap:balance]">{lead}</p>}
      </div>
      {children}
      {more && (
        <p className="mt-3 text-center">
          <Link to={more.to} className="link-more">
            {more.label} <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </p>
      )}
    </section>
  )
}
