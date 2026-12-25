import { EPISODES } from './data'

/**
 * 全文検索の軽い索引（2026-12-25）。
 *
 * それまでは検索のたびに全文（圧縮して約3MB）を読んでいて、遅い回線では件数が決まるまで約25秒、そのうち約20秒が転送だった。
 * 索引は「2文字の並びが、どの回の何文字目に出るか」を細かいファイルに分けたもの。探す言葉に関わる数個（1つ約13KB）だけを読めば、
 * 全文を読んだときとまったく同じ件数・点数・位置が出る。
 *
 * - 作るのは scripts/search-index.mjs（vite build の中で毎回）。文字の直し方も分け方も、このファイルと search.ts の関数をそのまま使う
 * - 入れるのは、このサイトで全文を読める回だけ（EPISODES の transcriptKey）。note にしかない回・有料の回は入らない
 * - 版の印（VERSION）は本体とファイルの両方に付く。合わないときは StaleIndex を投げ、呼ぶ側が全文の読み込みに切り替える（0件にはしない）
 */

/** 索引での回の番号は、この並びの何番目か */
export const DOC_KEYS = [...new Set(EPISODES.map((e) => e.transcriptKey).filter((k) => k !== null))].sort()

/** 言葉の区切り。この文字をまたぐ並びは、探す言葉になりえないので索引に入れない */
export const BREAK = /[\s\u3000,、]/

const PAIR_FILES = 512
const CHAR_FILES = 64

function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h
}

/** その並びが入っているファイル。とても多い並び（「ます」など）は、ほかの言葉を重くしないよう1つずつ別にする */
export function fileOf(gram: string, big: ReadonlySet<string>): string {
  if (gram.length === 1) return `c${hash(gram) % CHAR_FILES}`
  if (big.has(gram)) return `b${gram.charCodeAt(0).toString(16)}-${gram.charCodeAt(1).toString(16)}`
  return `p${hash(gram) % PAIR_FILES}`
}

/** 索引と本体の版が合わない（サイトを開いたまま更新があった、など） */
export class StaleIndex extends Error {}

const META = (import.meta.env.VITE_SEARCH_INDEX as string | undefined) ?? ''
const VERSION = META.slice(0, Math.max(0, META.indexOf(':')))
const BIG: ReadonlySet<string> = new Set(META.slice(VERSION.length + 1).match(/[\s\S]{2}/g) ?? [])

/** 索引のある組み立てか（開発中の画面と、1つにまとめた確認用の版には無い） */
export const HAS_INDEX = VERSION !== ''

const files = new Map<string, Promise<Record<string, string>>>()

function readFile(name: string): Promise<Record<string, string>> {
  let p = files.get(name)
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}search/${VERSION}/${name}.json`).then(async (r) => {
      if (r.status === 404) throw new StaleIndex(name)
      if (!r.ok) throw new Error(`search ${r.status}`)
      const j = (await r.json()) as { v: string; g: Record<string, string> }
      if (j.v !== VERSION || !j.g) throw new StaleIndex(name)
      return j.g
    })
    files.set(name, p)
    // 失敗は覚えない（もう一度読みに行けるように）
    p.catch(() => files.delete(name))
  }
  return p
}

/** ある言葉の、回ごとの [出てくる数, 最初の位置] */
export type BodyHits = ReadonlyMap<string, readonly [count: number, first: number]>

const found = new Map<string, BodyHits>()

/** 調べ終わっている言葉なら、その結果 */
export const bodyHits = (term: string): BodyHits | undefined => found.get(term)

const num = (s: string) => parseInt(s, 36)

/** 「回の差,位置の差,位置の差…;…」をほどく */
function decodePairs(s: string | undefined): Map<number, number[]> {
  const out = new Map<number, number[]>()
  if (!s) return out
  let doc = 0
  for (const part of s.split(';')) {
    const n = part.split(',')
    doc += num(n[0])
    let at = 0
    const ps: number[] = []
    for (let i = 1; i < n.length; i++) ps.push((at += num(n[i])))
    out.set(doc, ps)
  }
  return out
}

/** 1文字の言葉。「回の差,数,最初の位置;…」 */
async function lookupChar(ch: string): Promise<BodyHits> {
  const s = (await readFile(fileOf(ch, BIG)))[ch]
  const out = new Map<string, readonly [number, number]>()
  if (!s) return out
  let doc = 0
  for (const part of s.split(';')) {
    const [d, count, first] = part.split(',')
    doc += num(d)
    out.set(DOC_KEYS[doc], [num(count), num(first)])
  }
  return out
}

/** 2文字以上の言葉。2文字ずつの並びの位置を突き合わせ、続けて出てくる所だけを残す */
async function lookupWord(term: string): Promise<BodyHits> {
  const grams: { at: number; gram: string }[] = []
  for (let i = 0; i < term.length - 1; i += 2) grams.push({ at: i, gram: term.slice(i, i + 2) })
  if (term.length % 2) grams.push({ at: term.length - 2, gram: term.slice(-2) })

  let starts: Map<number, number[]> | null = null
  // 大きいファイルは後まわし。先の並びで当てはまる回が無くなれば、読まずに済む
  for (const step of [grams.filter((g) => !BIG.has(g.gram)), grams.filter((g) => BIG.has(g.gram))]) {
    if (!step.length || starts?.size === 0) continue
    const lists = await Promise.all(step.map(async (g) => ({ at: g.at, docs: decodePairs((await readFile(fileOf(g.gram, BIG)))[g.gram]) })))
    lists.sort((a, b) => a.docs.size - b.docs.size)
    for (const { at, docs } of lists) {
      const next = new Map<number, number[]>()
      if (starts === null) {
        for (const [d, ps] of docs) next.set(d, at ? ps.map((p) => p - at).filter((p) => p >= 0) : ps)
      } else {
        for (const [d, ps] of starts) {
          const here = docs.get(d)
          if (!here) continue
          const set = new Set(here)
          const rest = ps.filter((p) => set.has(p + at))
          if (rest.length) next.set(d, rest)
        }
      }
      starts = next
    }
  }

  const out = new Map<string, readonly [number, number]>()
  for (const [d, ps] of starts ?? []) {
    if (!ps.length) continue
    // 重なりは数えない（indexOf で順に数えるのと同じ）
    let n = 0
    let end = -1
    for (const p of ps) {
      if (p < end) continue
      n++
      end = p + term.length
    }
    out.set(DOC_KEYS[d], [n, ps[0]])
  }
  return out
}

/** 探す言葉を索引で調べておく。通信の失敗は投げる。版が合わないときは StaleIndex */
export async function prepareTerms(terms: string[]): Promise<void> {
  await Promise.all(
    terms.map(async (t) => {
      if (!found.has(t)) found.set(t, t.length === 1 ? await lookupChar(t) : await lookupWord(t))
    }),
  )
}
