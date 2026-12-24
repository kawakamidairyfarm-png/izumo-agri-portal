import { useEffect, useState } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

/**
 * 「戻る」で一覧へ帰ったとき、見ていた続きから読めるように、画面ごとの状態を覚えておく（2026-12-24）。
 * 覚えるのは開いている間だけ（端末にもサーバーにも残さない）。鍵は履歴1件ごとに違う location.key。
 */
const memory = new Map<string, unknown>()

export const recall = <T,>(key: string, name: string) => memory.get(`${key}/${name}`) as T | undefined
export const keep = (key: string, name: string, value: unknown) => void memory.set(`${key}/${name}`, value)

/** 履歴1件の名前。ページ内の印（#y2024 など、ふつうの a）で増えた履歴には key が付かないので、住所で見分ける */
export function useEntry(): string {
  const { key, pathname, hash } = useLocation()
  return key === 'default' ? `default:${pathname}${hash}` : key
}

/** useState と同じ。ただし「戻る・進む」で来たときは、前に見ていた値から始める */
export function useKept<T>(name: string, initial: T) {
  const key = useEntry()
  const back = useNavigationType() === 'POP'
  const [value, setValue] = useState<T>(() => (back ? recall<T>(key, name) : undefined) ?? initial)
  useEffect(() => keep(key, name, value), [key, name, value])
  return [value, setValue] as const
}
