import { useCallback, useState } from 'react'

function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    // storage blocked or the value is not JSON: start from the default
    return fallback
  }
}

/**
 * `useState` that survives a refresh by keeping its JSON value in
 * localStorage under `key`. Storage that is blocked or full never breaks the
 * page: the value then lives in memory only. A different `key` (for example
 * another user's) starts from that key's stored value or the fallback. Keep
 * only small, non-sensitive UI state here.
 *
 * @template T
 * @param {string | null} key Storage key; null keeps the value in memory only.
 * @param {T} fallback Value when nothing is stored.
 * @returns {[T, (next: T | ((current: T) => T)) => void]}
 */
export function usePersistedState(key, fallback) {
  const [state, setState] = useState(() => ({
    key,
    value: key ? read(key, fallback) : fallback,
  }))
  // switching key (another user) reloads that key's value
  let current = state
  if (state.key !== key) {
    current = { key, value: key ? read(key, fallback) : fallback }
    setState(current)
  }
  const set = useCallback(
    (next) =>
      setState((previous) => {
        const base = previous.key === key ? previous.value : fallback
        const value = typeof next === 'function' ? next(base) : next
        if (key) {
          try {
            window.localStorage.setItem(key, JSON.stringify(value))
          } catch {
            // in-memory only
          }
        }
        return { key, value }
      }),
    [key, fallback],
  )
  return [current.value, set]
}
