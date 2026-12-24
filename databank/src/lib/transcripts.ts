// 全文の遅延読み込み。記事ページは1本ずつ、検索は全部をまとめて読む
const urlModules = import.meta.glob<string>('../../data/transcripts/*.txt', { eager: true, query: '?url', import: 'default' })
export const TRANSCRIPT_URLS: Record<string, string> = Object.fromEntries(
  Object.entries(urlModules).map(([path, url]) => [path.split('/').pop()!, url]),
)

const cache: Record<string, string> = {}
let allLoaded: Promise<Record<string, string>> | null = null

export function getCached(key: string): string | null {
  return cache[key] ?? null
}

/** 1本だけ読む（記事ページ用） */
export async function loadTranscript(key: string): Promise<string | null> {
  if (cache[key]) return cache[key]
  // 全部を読んでいる途中ならそれを待つ。そちらが失敗したら、この1本だけを読みに行く
  if (allLoaded) {
    const all = await allLoaded.catch(() => null)
    if (all) return all[key] ?? null
  }
  const url = TRANSCRIPT_URLS[key]
  if (!url) return null
  const res = await fetch(url)
  if (!res.ok) throw new Error(`transcript ${res.status}`)
  const text = await res.text()
  cache[key] = text
  return text
}

/** 全部まとめて読む（全文検索用・1チャンク） */
export function loadAllTranscripts(): Promise<Record<string, string>> {
  if (!allLoaded) {
    allLoaded = (
      import.meta.env.VITE_INLINE_TRANSCRIPTS === '1'
        ? import('./transcriptsAll').then((m) => m.default)
        : fetch(`${import.meta.env.BASE_URL}transcripts-all.json`).then((r) => {
            if (!r.ok) throw new Error(`transcripts ${r.status}`)
            return r.json() as Promise<Record<string, string>>
          })
    ).then(
      (all) => {
        Object.assign(cache, all)
        return all
      },
      (e) => {
        // 失敗を覚えたままにすると、もう一度読みに行けない（2026-12-24）
        allLoaded = null
        throw e
      },
    )
  }
  return allLoaded
}

// 単一ファイル版（テスト版）では最初から全部を束ねて持つ
if (import.meta.env.VITE_INLINE_TRANSCRIPTS === '1') {
  void loadAllTranscripts()
}

export function isAllLoaded(): boolean {
  return allLoaded !== null && Object.keys(cache).length >= Object.keys(TRANSCRIPT_URLS).length
}
