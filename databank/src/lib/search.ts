import { EPISODES, leadOf, splitSentences, type Episode } from './data'
import { getCached, isAllLoaded, loadAllTranscripts } from './transcripts'

// Common speech-to-text mistakes in the transcripts. Queries and text are both
// normalised so that "楽能" and "酪農" match each other.
const ASR_VARIANTS: [RegExp, string][] = [
  [/楽能|落脳|楽農/g, '酪農'],
  [/乳腺炎|入房院|乳房園/g, '乳房炎'],
  [/搾入|作乳|搾乳/g, '搾乳'],
  [/ホルスタイン|ホルスタン/g, 'ホルスタイン'],
]

export function normalize(s: string): string {
  let t = s.normalize('NFKC').toLowerCase()
  for (const [re, rep] of ASR_VARIANTS) t = t.replace(re, rep)
  return t
}

/**
 * normalize と同じ直しを、文字数を変えずにかける。黄色い印の位置を、もとの文と合わせるため。
 * （「…」は normalize すると「...」の3文字になる。そのせいで抜き書きに印が付いていなかった・2026-12-24）
 */
function foldKeepingLength(s: string): string {
  let t = s.replace(/[^\u3041-\u30ff\u4e00-\u9fff]/g, (c) => {
    const n = c.normalize('NFKC').toLowerCase()
    return n.length === 1 ? n : c
  })
  for (const [re, rep] of ASR_VARIANTS) t = t.replace(re, (m) => (m.length === rep.length ? rep : m))
  return t
}

export interface Hit {
  episode: Episode
  score: number
  snippet: string | null
}

interface Doc {
  episode: Episode
  title: string
  meta: string
  body: string
}

let docs: Doc[] | null = null
let docsWithBodies = false

/** 全文を読み込んで検索の索引を作り直す。Browse ページが最初に呼ぶ */
export async function ensureSearchReady(): Promise<void> {
  await loadAllTranscripts()
  if (!docsWithBodies) {
    docs = null
    docsWithBodies = true
  }
}

export function searchHasBodies(): boolean {
  return isAllLoaded()
}

const bodyOf = (e: Episode): string | null => (e.transcriptKey ? getCached(e.transcriptKey) : null)

function getDocs(): Doc[] {
  if (docs) return docs
  docs = EPISODES.map((e) => ({
    episode: e,
    title: normalize(e.title),
    meta: normalize(
      [
        ...(e.article?.tags ?? []),
        e.article?.summary ?? '',
        ...(e.article?.keyPoints ?? []),
        ...(e.article?.qa.flatMap((p) => [p.q, p.a]) ?? []),
      ].join(' '),
    ),
    body: bodyOf(e) ? normalize(bodyOf(e)!) : '',
  }))
  return docs
}

function countOccurrences(hay: string, needle: string): number {
  if (!needle) return 0
  let n = 0
  let i = 0
  while ((i = hay.indexOf(needle, i)) !== -1) {
    n++
    i += needle.length
    if (n > 50) break
  }
  return n
}

/** 当てはまる回をすべて返す。絞り込みは accept で先に掛ける（400件で切ってから絞ると、結果が欠けていた・2026-12-24） */
export function search(query: string, accept: (e: Episode) => boolean = () => true): Hit[] {
  const terms = normalize(query)
    .split(/[\s\u3000,、]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
  if (terms.length === 0) return []

  const hits: Hit[] = []
  for (const d of getDocs()) {
    if (!accept(d.episode)) continue
    let score = 0
    let allMatched = true
    let firstBodyIdx = -1
    let firstTerm = ''
    for (const t of terms) {
      const inTitle = d.title.includes(t)
      const inMeta = d.meta.includes(t)
      const bodyCount = countOccurrences(d.body, t)
      if (!inTitle && !inMeta && bodyCount === 0) {
        allMatched = false
        break
      }
      if (inTitle) score += 20
      if (inMeta) score += 8
      score += Math.min(bodyCount, 12)
      if (bodyCount > 0 && firstBodyIdx === -1) {
        firstBodyIdx = d.body.indexOf(t)
        firstTerm = t
      }
    }
    if (!allMatched) continue
    if (d.episode.article) score += 3
    hits.push({ episode: d.episode, score, snippet: makeSnippet(d.episode, firstBodyIdx, firstTerm) })
  }
  hits.sort((a, b) => b.score - a.score || (a.episode.date < b.episode.date ? 1 : -1))
  return hits
}

/**
 * 検索結果に出す概要。書き出しの1〜2文に、探した言葉があればそれを、無ければ言葉の出てくる文を出す。
 * 概要を丸ごと出すと、スマホで1件が画面いっぱいになり、比べて選べなかった（2026-12-24）。
 */
export function summaryFor(summary: string, query: string): string {
  const lead = leadOf(summary)
  const terms = normalize(query).split(/[\s\u3000,、]+/).filter(Boolean)
  const has = (s: string) => terms.some((t) => normalize(s).includes(t))
  if (has(lead)) return lead
  const hit = splitSentences(summary).find(has)
  return hit ? `…${hit}` : lead
}

function makeSnippet(e: Episode, idx: number, term: string): string | null {
  const raw = bodyOf(e)
  if (idx < 0 || !raw) return null
  // idx は normalize した全文の中の位置。記号の多い回では元の文とずれるので、元の文で探し直す
  const exact = raw.toLowerCase().indexOf(term)
  const at = exact >= 0 ? exact : idx
  const start = Math.max(0, at - 60)
  const end = Math.min(raw.length, at + term.length + 90)
  // 全文には行頭の印（## >> ?? !! %% --）が入っていることがある。抜き書きには出さない
  const s = raw
    .slice(start, end)
    .replace(/(^|\n)(##|>>|\?\?|!!|%%|--)\s+/g, '$1')
    .replace(/\s+/g, ' ')
  return (start > 0 ? '…' : '') + s + (end < raw.length ? '…' : '')
}

/** Highlight query terms inside a text. Returns segments for rendering. */
export function highlight(text: string, query: string): { text: string; hit: boolean }[] {
  const terms = normalize(query)
    .split(/[\s\u3000,、]+/)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
  if (terms.length === 0) return [{ text, hit: false }]
  const norm = foldKeepingLength(text)
  const marks = new Array<boolean>(text.length).fill(false)
  if (norm.length !== text.length) return [{ text, hit: false }]
  for (const t of terms) {
    let i = 0
    while ((i = norm.indexOf(t, i)) !== -1) {
      for (let k = i; k < i + t.length; k++) marks[k] = true
      i += t.length
    }
  }
  const out: { text: string; hit: boolean }[] = []
  let cur = ''
  let curHit = marks[0]
  for (let i = 0; i < text.length; i++) {
    if (marks[i] !== curHit) {
      out.push({ text: cur, hit: curHit })
      cur = ''
      curHit = marks[i]
    }
    cur += text[i]
  }
  if (cur) out.push({ text: cur, hit: curHit })
  return out
}
