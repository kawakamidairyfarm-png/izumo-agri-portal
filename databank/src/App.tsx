import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { trackView } from './lib/analytics'
import { keep, recall, useEntry } from './lib/kept'
import Layout from './components/Layout'
import Home from './pages/Home'
import Archive from './pages/Archive'
import Browse from './pages/Browse'
import EpisodePage from './pages/Episode'
import { PathsIndex, PathDetail } from './pages/Paths'
import { TopicsIndex, FlowDetail } from './pages/Topics'
import TopicPage from './pages/Topic'
import { StairsIndex, StairDetail } from './pages/Stairs'
import { ForStudents, ForConsumers } from './pages/Entrances'
import About from './pages/About'
import Expert from './pages/Expert'
import Questions from './pages/Questions'
import Terms from './pages/Terms'
import Live from './pages/Live'
import QAPage from './pages/QA'
import ForSchools from './pages/ForSchools'
import Tools, { ToolsStory } from './pages/Tools'

/**
 * ページが変わったら先頭に戻し、計測にも知らせる。#印のあるURL（例 /tools/#consumer）は、その場所まで送る。
 * 「戻る・進む」のときは、見ていた位置に戻す（2026-12-24: 検索結果から記事を開いて戻ると、毎回いちばん上に戻っていた）
 */
function OnRouteChange() {
  const { pathname, hash } = useLocation()
  const key = useEntry()
  const back = useNavigationType() === 'POP'
  const last = useRef({ pathname: '', hash: '' })
  useEffect(() => {
    trackView()
  }, [pathname])
  // ブラウザ任せの位置合わせは、画面が組み上がる前に動いてずれるので、サイトの中では自分で合わせる。離れるときは元に戻す
  useEffect(() => {
    history.scrollRestoration = 'manual'
    const leave = () => (history.scrollRestoration = 'auto')
    window.addEventListener('pagehide', leave)
    return () => window.removeEventListener('pagehide', leave)
  }, [])
  useLayoutEffect(() => {
    const saved = back ? recall<number>(key, 'y') : undefined
    const moved = last.current.pathname !== pathname || last.current.hash !== hash
    last.current = { pathname, hash }
    let stop = false
    const cancel = () => (stop = true)
    if (saved !== undefined) {
      // 全文など、少し遅れて伸びる画面があるので、届くまで1秒だけ合わせ直す。人が動かしたら、すぐやめる
      const until = performance.now() + 1000
      const go = () => {
        if (stop) return
        window.scrollTo({ top: saved, behavior: 'instant' })
        if (Math.abs(window.scrollY - saved) > 2 && performance.now() < until) requestAnimationFrame(go)
        else stop = true
      }
      go()
    } else {
      const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
      if (target) target.scrollIntoView({ block: 'start' })
      else if (moved) window.scrollTo({ top: 0, behavior: 'instant' }) // 滑らかに動かすと、読み始めがぼやけ、すぐ戻ったときの位置もずれる
      stop = true
    }
    const save = () => stop && keep(key, 'y', window.scrollY)
    if (stop) save()
    const human = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
    human.forEach((n) => window.addEventListener(n, cancel, { passive: true }))
    window.addEventListener('scroll', save, { passive: true })
    return () => {
      stop = true
      human.forEach((n) => window.removeEventListener(n, cancel))
      window.removeEventListener('scroll', save)
    }
  }, [pathname, hash, key, back])
  return null
}

export default function App() {
  return (
    <>
      <OnRouteChange />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="browse" element={<Browse />} />
          <Route path="archive" element={<Archive />} />
          <Route path="questions" element={<Questions />} />
          <Route path="q/:id" element={<QAPage />} />
          <Route path="terms" element={<Terms />} />
          <Route path="e/:id" element={<EpisodePage />} />
          <Route path="topics" element={<TopicsIndex />} />
          <Route path="t/:key" element={<TopicPage />} />
          <Route path="flow/:key" element={<FlowDetail />} />
          <Route path="stairs" element={<StairsIndex />} />
          <Route path="live" element={<Live />} />
          <Route path="stair/:key" element={<StairDetail />} />
          <Route path="paths" element={<PathsIndex />} />
          <Route path="paths/:key" element={<PathDetail />} />
          <Route path="for-students" element={<ForStudents />} />
          <Route path="for-consumers" element={<ForConsumers />} />
          <Route path="for-schools" element={<ForSchools />} />
          <Route path="tools" element={<Tools />} />
          <Route path="tools/story" element={<ToolsStory />} />
          <Route path="about" element={<About />} />
          <Route path="expert" element={<Expert />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </>
  )
}
