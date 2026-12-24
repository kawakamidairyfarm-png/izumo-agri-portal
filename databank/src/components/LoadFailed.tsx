import { Link } from 'react-router-dom'

/**
 * データ（質問・ことば）を読めなかったとき。電波の途切れのほか、サイトを開いたまま更新があって古い部品が無くなったときにも起きる。
 * どちらもページを開き直せば直るので、その場の読み直しではなく開き直しにする（2026-12-24）。
 */
export default function LoadFailed({ what }: { what: string }) {
  return (
    <div role="alert" className="mt-6 text-ink sheet">
      <p className="font-bold">{what}を読み込めませんでした。</p>
      <p className="mt-1 text-sm">電波の具合を確かめて、もう一度お試しください。</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" onClick={() => location.reload()} className="btn-secondary">
          もう一度読み込む
        </button>
        <Link to="/browse" className="link-more">
          全配信を探す
        </Link>
      </div>
    </div>
  )
}
