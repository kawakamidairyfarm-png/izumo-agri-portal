// リールの表紙にするコマを選ぶ（2026-12-25 本人「お昼のリールのサムネイルがいつも真っ暗で手動で直している」）
//
// Instagram は、何も指定しないと動画の先頭のコマを表紙にする。お昼の切り抜きは暗い画面から始まるので真っ暗になる。
// 先頭のコマが暗いときだけ、最初の30秒の中から明るくて絵がはっきりしたコマを選び、その位置（ミリ秒）を返す。
// 先頭が暗くない動画（夜の動画など）・ffmpeg が無い・調べられないときは null（＝これまでどおり先頭のコマ）。
//
//   node scripts/sns/thumb.mjs 動画.mp4 [見本.jpg]   … 数字を表示し、先頭のコマと選んだコマを並べた見本を作る（投稿はしない）
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const W = 54
const H = 96
const FPS = 2
const SECONDS = 30
const DARK = 24 // これより暗い点は「真っ黒」とみなす（0〜255）

/** 1コマの明るさ・真っ黒の割合・絵のはっきりさ */
export function measure(px) {
  // プロフィールの一覧は縦長の真ん中（3:4）だけが見えるので、上下を除いて測る
  const from = Math.round((H - (W * 4) / 3) / 2)
  const to = H - from
  let sum = 0
  let black = 0
  let edge = 0
  let n = 0
  for (let y = from; y < to; y++) {
    for (let x = 0; x < W; x++) {
      const v = px[y * W + x]
      sum += v
      if (v < DARK) black++
      if (x) edge += Math.abs(v - px[y * W + x - 1])
      n++
    }
  }
  return { light: sum / n, black: black / n, edge: edge / n }
}

/** 先頭のコマが表紙に向かないほど暗いか */
export const isDark = (f) => f.black > 0.6 || f.light < 30

/** コマの並びから表紙を選ぶ。先頭が暗くない・ほかに良いコマが無いときは null */
export function choose(frames) {
  if (!frames.length || !isDark(frames[0])) return null
  // 前後のコマも暗くないものだけ（場面が切り替わる途中を避ける）
  const ok = frames.filter((f, i) => i && !isDark(f) && !isDark(frames[i - 1]) && frames[i + 1] && !isDark(frames[i + 1]))
  if (!ok.length) return null
  const score = (f) => Math.min(f.light, 130) / 130 + Math.min(f.edge, 20) / 20 - f.black
  const best = Math.max(...ok.map(score))
  // 良さが近ければ早いコマ（明るさの小さな差で、手ぶりや話の途中のコマを選ばないため。出だしの字幕は中身とも合う）
  return ok.find((f) => score(f) >= best - 0.3)
}

export function readFrames(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-t', String(SECONDS), '-i', file, '-an', '-vf', `fps=${FPS}:round=up:start_time=0,scale=${W}:${H}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 64 << 20, timeout: 90000 })
  if (r.error) throw r.error
  if (r.status !== 0) throw new Error(String(r.stderr).slice(0, 200))
  const frames = []
  for (let i = 0; (i + 1) * W * H <= r.stdout.length; i++) {
    frames.push({ ms: Math.round((i * 1000) / FPS), ...measure(r.stdout.subarray(i * W * H, (i + 1) * W * H)) })
  }
  return frames
}

/**
 * 動画（Buffer）→ 表紙の位置（ミリ秒）か null。ここで何が起きても投稿は止めない。
 * fallback は調べられなかったときの位置（お昼の切り抜きは先頭が暗く1秒には映像が出ているので 1000 を渡す・
 * 2026-12-30 に ffmpeg の取得が遅くて入らず、調べられなかったため）
 */
export function thumbOffset(video, fallback = null) {
  let dir
  try {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'thumb-'))
    const file = path.join(dir, 'v.mp4')
    fs.writeFileSync(file, video)
    const frames = readFrames(file)
    const pick = choose(frames)
    if (pick) console.log(`リールの表紙: 先頭のコマが暗いので、${pick.ms / 1000}秒のコマにします`)
    else console.log(`リールの表紙: 先頭のコマのまま（${frames.length && isDark(frames[0]) ? '暗いが、ほかに良いコマが無い' : '暗くない'}）`)
    return pick ? pick.ms : null
  } catch (e) {
    console.log(`リールの表紙: 調べられなかったので${fallback === null ? '先頭のコマのまま' : `${fallback / 1000}秒のコマにします`}（${e.message}）`)
    return fallback
  } finally {
    if (dir) fs.rmSync(dir, { recursive: true, force: true })
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , file, sheet] = process.argv
  const frames = readFrames(file)
  for (const f of frames) console.log(`${(f.ms / 1000).toFixed(1)}秒 明るさ${f.light.toFixed(0)} 真っ黒${(f.black * 100).toFixed(0)}% はっきり${f.edge.toFixed(1)}`)
  const pick = choose(frames)
  console.log(pick ? `→ ${pick.ms / 1000}秒のコマ` : '→ 先頭のコマのまま')
  if (sheet) {
    const at = pick ? pick.ms / 1000 : 0
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-ss', String(at), '-i', file, '-filter_complex', '[0:v]scale=270:480[a];[1:v]scale=270:480[b];[a][b]hstack', '-frames:v', '1', '-q:v', '5', sheet])
    if (r.status !== 0) throw new Error(String(r.stderr))
  }
}
