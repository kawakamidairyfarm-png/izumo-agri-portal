// 全文検索の軽い索引を、サイトを組み立てるとき（vite build）に毎回作る Vite の部品。
//
// 毎日の配信が加わると、取り込み（ingest）のあとの公開の組み立てで、索引も自動で新しくなる。人が何かする必要はない。
// 回の一覧・文字の直し方・ファイルの分け方は、画面と同じ src/lib の関数をそのまま読み込んで使う（2か所に書いてずれるのを防ぐ）。
// 出力は dist/search/<版>/*.json。版は中身から決まり、本体（VITE_SEARCH_INDEX）にも同じものが入る。
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createServer } from 'vite'

/** この長さを超える並び（「ます」「です」など）は、1つずつ別のファイルにする */
const BIG_LENGTH = 20000
const b36 = (n) => n.toString(36)

export async function buildSearchIndex(root) {
  // 設定ファイルは読まない（この部品がもう一度動いてしまうため）
  const server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } })
  try {
    const { EPISODES } = await server.ssrLoadModule('/src/lib/data.ts')
    const { normalize } = await server.ssrLoadModule('/src/lib/search.ts')
    const { DOC_KEYS, BREAK, fileOf } = await server.ssrLoadModule('/src/lib/searchIndex.ts')

    // 念のための歯止め: 全文が note にしかない回が入り込んだら、組み立てを止める
    const paid = EPISODES.filter((e) => e.paidNote && e.transcriptKey)
    if (paid.length) throw new Error(`検索の索引に、有料・会員向けの回が入ろうとした: ${paid.map((e) => e.id).join(', ')}`)
    if (!DOC_KEYS.length) throw new Error('検索の索引に入れる回が0件')

    const pairs = new Map()
    const chars = new Map()
    for (const [doc, key] of DOC_KEYS.entries()) {
      const text = normalize(await readFile(join(root, 'data', 'transcripts', key), 'utf8'))
      for (let i = 0; i < text.length; i++) {
        const a = text[i]
        if (BREAK.test(a)) continue
        if (!chars.has(a)) chars.set(a, [])
        const c = chars.get(a)
        if (c.at(-1)?.doc === doc) c.at(-1).count++
        else c.push({ doc, count: 1, first: i })
        const b = text[i + 1]
        if (b === undefined || BREAK.test(b)) continue
        if (!pairs.has(a + b)) pairs.set(a + b, new Map())
        const p = pairs.get(a + b)
        if (!p.has(doc)) p.set(doc, [])
        p.get(doc).push(i)
      }
    }

    const coded = new Map()
    for (const [ch, list] of chars) {
      let prev = 0
      coded.set(ch, list.map((x) => { const s = `${b36(x.doc - prev)},${b36(x.count)},${b36(x.first)}`; prev = x.doc; return s }).join(';'))
    }
    for (const [gram, docs] of pairs) {
      let prev = 0
      const parts = []
      for (const [doc, ps] of docs) {
        let at = 0
        parts.push(b36(doc - prev) + ps.map((p) => { const s = ',' + b36(p - at); at = p; return s }).join(''))
        prev = doc
      }
      coded.set(gram, parts.join(';'))
    }

    const big = new Set([...coded].filter(([g, s]) => g.length === 2 && s.length > BIG_LENGTH).map(([g]) => g).sort())
    const files = new Map()
    // 空のファイルも作る。「その言葉はどこにも無い」と「読めなかった」を取り違えないため
    for (let i = 0; i < 512; i++) files.set(`p${i}`, {})
    for (let i = 0; i < 64; i++) files.set(`c${i}`, {})
    for (const [gram, s] of coded) {
      const name = fileOf(gram, big)
      if (!files.has(name)) files.set(name, {})
      files.get(name)[gram] = s
    }
    const body = JSON.stringify([DOC_KEYS, [...files]])
    const version = createHash('sha256').update(body).digest('hex').slice(0, 12)
    return { version, big: [...big].join(''), files, docs: DOC_KEYS.length }
  } finally {
    await server.close()
  }
}

export default function searchIndex() {
  let index = null
  let outDir = ''
  return {
    name: 'databank-search-index',
    async config(config, { command }) {
      // 1つにまとめた確認用の版は全文を中に持つので、索引は要らない
      if (command !== 'build' || process.env.VITE_INLINE_TRANSCRIPTS === '1') return
      index = await buildSearchIndex(config.root ?? process.cwd())
      return { define: { 'import.meta.env.VITE_SEARCH_INDEX': JSON.stringify(`${index.version}:${index.big}`) } }
    },
    configResolved(c) {
      outDir = join(c.root, c.build.outDir)
    },
    async writeBundle() {
      if (!index) return
      const dir = join(outDir, 'search', index.version)
      await mkdir(dir, { recursive: true })
      let bytes = 0
      await Promise.all([...index.files].map(([name, g]) => {
        const s = JSON.stringify({ v: index.version, g })
        bytes += Buffer.byteLength(s)
        return writeFile(join(dir, `${name}.json`), s)
      }))
      console.log(`検索の索引: ${index.docs} 回、${index.files.size} ファイル、${(bytes / 1048576).toFixed(1)} MB（版 ${index.version}）`)
    },
  }
}
