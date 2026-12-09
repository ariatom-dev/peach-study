// Small synced settings store. Values live in localStorage first (so everything works offline and instantly) and
// are copied to one Supabase table (user_kv) when you are signed in, so they follow you across devices.
// Newest write wins. No React in here except the hook at the bottom.
import { useCallback, useSyncExternalStore } from 'react'
import { supabase, supabaseConfigured } from './supabase.js'

export const SYNC_KEYS = ['ip-dayplan', 'ip-trackers', 'ip-tracker-log', 'ip-progress', 'ip-locks', 'ip-prompts', 'ip-custom-qs']
const TS = k => `ip-kv-ts:${k}`
const rd = (k, d) => { try { const v = JSON.parse(window.localStorage.getItem(k)); return v ?? d } catch { return d } }
const wr = (k, v) => { try { window.localStorage.setItem(k, JSON.stringify(v)) } catch { /* storage full or blocked */ } }
const stamp = k => Number(window.localStorage.getItem(TS(k))) || 0

const cache = new Map(), subs = new Map()
const notify = key => subs.get(key)?.forEach(f => f())
const read = (key, initial) => { if (!cache.has(key)) cache.set(key, rd(key, initial)); return cache.get(key) }

let user = null, timers = {}
const push = key => {
  if (!user || !SYNC_KEYS.includes(key)) return
  window.clearTimeout(timers[key])
  timers[key] = window.setTimeout(async () => {
    try { await supabase.from('user_kv').upsert({ user_id: user.id, key, value: cache.get(key) ?? rd(key, null), updated_at: new Date(stamp(key) || Date.now()).toISOString() }, { onConflict: 'user_id,key' }) } catch { /* retried on next change */ }
  }, 800)
}

export function setKV(key, next) {
  cache.set(key, next); wr(key, next)
  try { window.localStorage.setItem(TS(key), String(Date.now())) } catch { /* optional */ }
  notify(key); push(key)
}
export const getKV = (key, initial) => read(key, initial)

async function pull() {
  if (!supabaseConfigured) return
  try {
    const { data } = await supabase.auth.getSession(); user = data?.session?.user || null
    if (!user) return
    const owner = window.localStorage.getItem('ip-kv-owner')
    if (owner && owner !== user.id) SYNC_KEYS.forEach(k => { window.localStorage.removeItem(k); window.localStorage.removeItem(TS(k)); cache.delete(k); notify(k) })
    window.localStorage.setItem('ip-kv-owner', user.id)
    const { data: rows, error } = await supabase.from('user_kv').select('key, value, updated_at').eq('user_id', user.id)
    if (error) return
    const remote = new Map((rows || []).map(r => [r.key, r]))
    for (const key of SYNC_KEYS) {
      const r = remote.get(key), local = stamp(key)
      const rt = r ? Date.parse(r.updated_at) || 0 : 0
      if (r && rt > local) { cache.set(key, r.value); wr(key, r.value); window.localStorage.setItem(TS(key), String(rt)); notify(key) }
      else if (local > rt && window.localStorage.getItem(key) != null) push(key)
    }
  } catch { /* offline: try again later */ }
}
if (typeof window !== 'undefined') {
  try { supabase.auth.onAuthStateChange((_e, session) => { user = session?.user || null; if (user) pull() }) } catch { /* not configured */ }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull() })
}

export function useKV(key, initial) {
  const subscribe = useCallback(cb => { if (!subs.has(key)) subs.set(key, new Set()); subs.get(key).add(cb); return () => subs.get(key).delete(cb) }, [key])
  const value = useSyncExternalStore(subscribe, () => read(key, initial))
  const set = useCallback(u => setKV(key, typeof u === 'function' ? u(read(key, initial)) : u), [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return [value, set]
}
