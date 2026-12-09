// Your music player. One shared player for the whole app, so music keeps going while you move between
// Focus, Study and Notes. There is no built-in music: you add your own audio files, they are kept in this
// browser (IndexedDB), and you can build a playlist, loop one song or the whole list, and shuffle.
// Besides uploads you can paste a Spotify or YouTube link (those play in a small player dock), and when you
// are signed in the whole list syncs to your other devices (files go to Supabase Storage, links are just rows).
// No React in here.

import { supabase, supabaseConfigured } from './supabase.js'

const BASE = (import.meta.env && import.meta.env.BASE_URL) || '/'
// Recorded ambience that ships with the app (no generated sounds). These loop on their own.
export const SOUNDS = [
  { id: 'b:rain', label: 'Soft rain', file: 'rain.mp3' },
  { id: 'b:birds', label: 'Birdsong', file: 'birds.mp3' },
  { id: 'b:cafe', label: 'Quiet café', file: 'cafe.mp3' },
  { id: 'b:library', label: 'Library', file: 'library.mp3' },
  { id: 'b:focus', label: 'Focus particles', file: 'focus.mp3' },
  { id: 'b:suspense', label: 'Deep tension', file: 'suspense.mp3' },
]
export const isBuiltIn = id => String(id || '').startsWith('b:')
const DB = 'ip-music', STORE = 'tracks'
const store = (k, v) => { try { window.localStorage.setItem(k, v) } catch { /* optional */ } }
const load = (k, d) => { try { return window.localStorage.getItem(k) ?? d } catch { return d } }

// ---- IndexedDB (the audio files themselves)
let dbp = null
const openDb = () => dbp || (dbp = new Promise((resolve, reject) => {
  try {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: 'id' }) }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  } catch (e) { reject(e) }
}))
const tx = async (mode, fn) => { const db = await openDb(); return new Promise((resolve, reject) => { const t = db.transaction(STORE, mode); const r = fn(t.objectStore(STORE)); t.oncomplete = () => resolve(r && r.result !== undefined ? r.result : undefined); t.onerror = () => reject(t.error); t.onabort = () => reject(t.error) }) }

const readOrder = () => { try { const v = JSON.parse(load('ip-music-order', '[]')); return Array.isArray(v) ? v : [] } catch { return [] } }
const LOOPS = ['all', 'one', 'off']

let state = {
  tracks: [],            // [{ id, name, size }] in playlist order
  current: load('ip-music-current', ''),
  playing: false,
  vol: Math.min(1, Math.max(0, Number(load('ip-music-vol', '0.6')) || 0.6)),
  loop: LOOPS.includes(load('ip-music-loop', 'all')) ? load('ip-music-loop', 'all') : 'all',
  shuffle: load('ip-music-shuffle', 'no') === 'yes',
  time: 0, duration: 0,
  ready: false, error: '',
  embedOn: false,        // a Spotify/YouTube link is open in the player dock
  cloud: 'off',          // 'off' | 'syncing' | 'ok' | 'error'
  syncNote: '',
}
const listeners = new Set()
const emit = patch => { state = { ...state, ...patch }; listeners.forEach(l => l()) }
export const ambient = { subscribe: l => { listeners.add(l); return () => listeners.delete(l) }, get: () => state }

let audio = null, objectUrl = '', loadedId = ''
const cleanName = n => String(n || 'Untitled').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').trim() || 'Untitled'
const saveOrder = tracks => store('ip-music-order', JSON.stringify(tracks.map(t => t.id)))

// ---- links (Spotify / YouTube)
const YT_ID = /^[\w-]{11}$/
export function parseMusicLink(raw) {
  const text = String(raw || '').trim(); if (!text) return null
  const uri = text.match(/^spotify:(track|album|playlist|episode|show|artist):([A-Za-z0-9]+)/)
  if (uri) return spotifyLink(uri[1], uri[2])
  let u; try { u = new URL(/^[a-z]+:\/\//i.test(text) ? text : `https://${text}`) } catch { return null }
  const host = u.hostname.toLowerCase().replace(/^(www\.|m\.|music\.)/, '')
  if (host === 'open.spotify.com') {
    const m = u.pathname.match(/\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/)
    return m ? spotifyLink(m[1], m[2]) : null
  }
  if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'youtu.be') {
    let v = '', list = u.searchParams.get('list') || ''
    if (host === 'youtu.be') v = u.pathname.slice(1).split('/')[0]
    else { v = u.searchParams.get('v') || ''; const m = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/); if (!v && m) v = m[1] }
    if (v && !YT_ID.test(v)) v = ''
    if (!v && !list) return null
    const origin = typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : ''
    const common = `enablejsapi=1&playsinline=1&rel=0&autoplay=1${origin}`
    const src = v ? `https://www.youtube.com/embed/${v}?${common}${list ? `&list=${encodeURIComponent(list)}` : ''}` : `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(list)}&${common}`
    return { provider: 'youtube', url: v ? `https://www.youtube.com/watch?v=${v}${list ? `&list=${list}` : ''}` : `https://www.youtube.com/playlist?list=${list}`, src, h: 220, label: v ? 'YouTube video' : 'YouTube playlist' }
  }
  return null
}
function spotifyLink(type, id) {
  const tall = !['track', 'episode'].includes(type)
  return { provider: 'spotify', url: `https://open.spotify.com/${type}/${id}`, src: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator`, h: tall ? 352 : 152, label: `Spotify ${type}` }
}
async function fetchTitle(link) {
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 4500)
  try {
    const endpoint = link.provider === 'spotify' ? `https://open.spotify.com/oembed?url=${encodeURIComponent(link.url)}` : `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(link.url)}`
    const r = await fetch(endpoint, { signal: ctl.signal }); if (!r.ok) return ''
    const j = await r.json(); return String(j.title || '').slice(0, 120)
  } catch { return '' } finally { clearTimeout(timer) }
}

// ---- turning stored rows into playlist entries
const toTrack = r => {
  const link = r.kind === 'link' ? parseMusicLink(r.url) : null
  return { id: r.id, name: r.name, size: r.size || 0, kind: r.kind === 'link' ? 'link' : 'file', provider: link?.provider || '', url: r.url || '', src: link?.src || '', h: link?.h || 152, synced: !!r.synced }
}
const rowsToTracks = rows => {
  const byId = new Map((rows || []).map(r => [r.id, r]))
  const order = readOrder().filter(id => byId.has(id))
  ;(rows || []).forEach(r => { if (!order.includes(r.id)) order.push(r.id) })
  return order.map(id => toTrack(byId.get(id)))
}
const allRows = async () => (await tx('readonly', s => s.getAll())) || []
const refreshTracks = async () => { const tracks = rowsToTracks(await allRows()); saveOrder(tracks); emit({ tracks, current: isBuiltIn(state.current) || tracks.some(t => t.id === state.current) ? state.current : (tracks[0]?.id || '') }); return tracks }

// restore the list on startup
;(async () => {
  try {
    const tracks = rowsToTracks(await allRows())
    emit({ tracks, ready: true, current: isBuiltIn(state.current) || tracks.some(t => t.id === state.current) ? state.current : (tracks[0]?.id || '') })
  } catch { emit({ ready: true, error: 'Your browser would not let this app store music. Uploads will last until you close the tab.' }) }
})()

const el = () => {
  if (audio) return audio
  audio = new Audio(); audio.preload = 'auto'; audio.volume = state.vol
  audio.addEventListener('timeupdate', () => { if (Math.abs(audio.currentTime - state.time) > 0.45) emit({ time: audio.currentTime, duration: isFinite(audio.duration) ? audio.duration : 0 }) })
  audio.addEventListener('loadedmetadata', () => emit({ duration: isFinite(audio.duration) ? audio.duration : 0 }))
  audio.addEventListener('play', () => emit({ playing: true }))
  audio.addEventListener('pause', () => { if (!audio.ended) emit({ playing: false }) })
  audio.addEventListener('ended', () => advance(true))
  audio.addEventListener('error', () => emit({ playing: false, error: 'That file could not be played. Try an mp3, m4a, wav or ogg file.' }))
  return audio
}
const pickNext = (dir, fromEnd) => {
  const { tracks, current, shuffle, loop } = state
  if (!tracks.length) return null
  const i = Math.max(0, tracks.findIndex(t => t.id === current))
  if (shuffle && tracks.length > 1) { let j = i; while (j === i) j = Math.floor(Math.random() * tracks.length); return tracks[j].id }
  const n = i + dir
  if (n >= 0 && n < tracks.length) return tracks[n].id
  if (loop === 'all' || !fromEnd) return tracks[(n + tracks.length) % tracks.length].id
  return null
}
function advance(fromEnd) {
  if (isBuiltIn(state.current)) { const a = el(); a.currentTime = 0; a.play().catch(() => {}); return }
  if (fromEnd && state.loop === 'one') { const a = el(); a.currentTime = 0; a.play().catch(() => {}); return }
  const next = pickNext(1, fromEnd)
  if (next) playTrack(next); else emit({ playing: false, time: 0 })
}

async function loadTrack(id) {
  if (loadedId === id && audio?.src) return true
  if (isBuiltIn(id)) {
    const snd = SOUNDS.find(x => x.id === id); if (!snd) return false
    const a = el(); if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = '' }
    a.src = `${BASE}audio/${snd.file}`; loadedId = id; return true
  }
  const row = await tx('readonly', s => s.get(id))
  const a = el()
  if (row?.blob) { if (objectUrl) URL.revokeObjectURL(objectUrl); objectUrl = URL.createObjectURL(row.blob); a.src = objectUrl; loadedId = id; return true }
  if (row?.path && supabaseConfigured) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(row.path, 7200)
    if (!error && data?.signedUrl) { if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = '' } a.src = data.signedUrl; loadedId = id; return true }
    emit({ error: 'Could not reach this song in your cloud library. Check your connection and try again.' }); return false
  }
  emit({ error: 'That song is no longer stored.' }); return false
}

export async function playTrack(id) {
  if (!id) return
  const t = state.tracks.find(x => x.id === id)
  if (t?.kind === 'link') {
    audio?.pause(); loadedId = ''
    emit({ current: id, error: '', time: 0, duration: 0, embedOn: true, playing: false }); store('ip-music-current', id); return
  }
  emit({ current: id, error: '', time: 0, embedOn: false }); store('ip-music-current', id)
  try { if (await loadTrack(id)) { const a = el(); a.loop = isBuiltIn(id); a.currentTime = 0; await a.play() } } catch { emit({ playing: false }) }
}
export function closeEmbed() { emit({ embedOn: false, playing: false }) }
export function pauseAmbient() { audio?.pause(); if (state.embedOn) closeEmbed() }
export function stopAmbient() { pauseAmbient() }
export async function toggleAmbient() {
  if (state.playing || state.embedOn) return pauseAmbient()
  const id = state.current || state.tracks[0]?.id || SOUNDS[0].id
  if (!id) return
  if (loadedId === id && audio?.src) { try { await audio.play() } catch { emit({ playing: false }) } } else playTrack(id)
}
export function nextTrack() { const n = pickNext(1, false); if (n) playTrack(n) }
export function prevTrack() { if (audio && audio.currentTime > 3) { audio.currentTime = 0; return } const n = pickNext(-1, false); if (n) playTrack(n) }
export function seekAmbient(t) { if (audio && isFinite(t)) { audio.currentTime = t; emit({ time: t }) } }
export function setAmbientVolume(v) { const vol = Math.min(1, Math.max(0, v)); if (audio) audio.volume = vol; emit({ vol }); store('ip-music-vol', String(vol)) }
export function cycleLoop() { const loop = LOOPS[(LOOPS.indexOf(state.loop) + 1) % LOOPS.length]; emit({ loop }); store('ip-music-loop', loop) }
export function toggleShuffle() { emit({ shuffle: !state.shuffle }); store('ip-music-shuffle', state.shuffle ? 'yes' : 'no') }

export async function addTracks(fileList) {
  const files = [...(fileList || [])].filter(f => f.type.startsWith('audio/') || /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|weba|webm)$/i.test(f.name))
  if (!files.length) { emit({ error: 'Pick audio files (mp3, m4a, wav, ogg, flac).' }); return }
  const added = []
  for (const f of files) {
    const id = `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
    try { await tx('readwrite', s => s.put({ id, kind: 'file', name: cleanName(f.name), size: f.size, type: f.type, blob: f, added: Date.now(), synced: false })); added.push(id) }
    catch { emit({ error: 'Could not save that file in this browser. It may be too large or storage may be full.' }) }
  }
  if (!added.length) return
  const tracks = await refreshTracks(); emit({ error: '', current: state.current && tracks.some(t => t.id === state.current) ? state.current : added[0] })
  syncMusic(true)
}
export async function addLink(text) {
  const link = parseMusicLink(text)
  if (!link) { emit({ error: 'That does not look like a Spotify or YouTube link. Open the song, playlist or video, copy its share link and paste it here.' }); return false }
  if (state.tracks.some(t => t.kind === 'link' && t.url === link.url)) { emit({ error: 'That link is already in your list.' }); return false }
  const id = `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
  try { await tx('readwrite', s => s.put({ id, kind: 'link', name: link.label, url: link.url, provider: link.provider, size: 0, added: Date.now(), synced: false })) }
  catch { emit({ error: 'Could not save that link in this browser.' }); return false }
  await refreshTracks(); emit({ error: '' }); playTrack(id)
  fetchTitle(link).then(async title => { if (title) await renameTrack(id, title) })
  syncMusic(true)
  return true
}
export async function removeTrack(id) {
  const row = await tx('readonly', s => s.get(id)).catch(() => null)
  try { await tx('readwrite', s => s.delete(id)) } catch { /* already gone */ }
  const tracks = state.tracks.filter(t => t.id !== id); saveOrder(tracks)
  if (state.current === id) { audio?.pause(); if (audio) { audio.removeAttribute('src'); audio.load() } loadedId = ''; emit({ tracks, current: tracks[0]?.id || '', playing: false, time: 0, duration: 0, embedOn: false }) } else emit({ tracks })
  if (row?.synced) cloud(async user => { if (row.path) await supabase.storage.from(BUCKET).remove([row.path]); await supabase.from('music_tracks').delete().eq('id', id).eq('user_id', user.id) })
}
export function moveTrack(id, dir) {
  const tracks = [...state.tracks]; const i = tracks.findIndex(t => t.id === id); const j = i + dir
  if (i < 0 || j < 0 || j >= tracks.length) return
  ;[tracks[i], tracks[j]] = [tracks[j], tracks[i]]; saveOrder(tracks); emit({ tracks }); pushOrder()
}
export async function renameTrack(id, name) {
  const clean = name.trim(); if (!clean) return
  let synced = false
  try { const row = await tx('readonly', s => s.get(id)); if (row) { synced = !!row.synced; await tx('readwrite', s => s.put({ ...row, name: clean })) } } catch { /* optional */ }
  emit({ tracks: state.tracks.map(t => t.id === id ? { ...t, name: clean } : t) })
  if (synced) cloud(async user => { await supabase.from('music_tracks').update({ name: clean, updated_at: new Date().toISOString() }).eq('id', id).eq('user_id', user.id) })
}

// ---- cloud sync (Supabase). Everything here is best effort: music always works locally, even offline.
const BUCKET = 'music'
const getUser = async () => { if (!supabaseConfigured) return null; try { const { data } = await supabase.auth.getSession(); return data?.session?.user || null } catch { return null } }
async function cloud(fn) { const user = await getUser(); if (!user) return; try { await fn(user) } catch { /* retried on the next sync */ } }
const rowFor = (user, r, position) => ({ id: r.id, user_id: user.id, kind: r.kind === 'link' ? 'link' : 'file', name: r.name, provider: r.provider || null, url: r.url || null, storage_path: r.path || null, size: r.size || 0, mime: r.type || null, position, updated_at: new Date().toISOString() })
let orderTimer = 0
function pushOrder() {
  window.clearTimeout(orderTimer)
  orderTimer = window.setTimeout(() => cloud(async user => {
    const rows = await allRows(); const byId = new Map(rows.map(r => [r.id, r]))
    const list = state.tracks.map((t, i) => ({ t, i, r: byId.get(t.id) })).filter(x => x.r?.synced)
    if (list.length) await supabase.from('music_tracks').upsert(list.map(({ r, i }) => rowFor(user, r, i)))
  }), 700)
}
let syncing = false, syncAgain = false, lastSync = 0
export async function syncMusic(force = false) {
  if (syncing) { syncAgain = true; return }
  if (!force && Date.now() - lastSync < 20000) return
  const user = await getUser(); if (!user) { emit({ cloud: 'off' }); return }
  syncing = true; lastSync = Date.now(); emit({ cloud: 'syncing', syncNote: '' })
  const notes = []
  try {
    // a different account used this browser before: that list is not ours
    const owner = load('ip-music-owner', '')
    if (owner && owner !== user.id) { for (const r of await allRows()) await tx('readwrite', s => s.delete(r.id)); store('ip-music-order', '[]'); audio?.pause(); loadedId = ''; emit({ embedOn: false, playing: false }) }
    store('ip-music-owner', user.id)

    const { data: remote, error } = await supabase.from('music_tracks').select('*').eq('user_id', user.id).order('position', { ascending: true })
    if (error) { emit({ cloud: 'error', syncNote: /does not exist|schema cache|relation/i.test(error.message) ? 'Cloud sync is not set up yet. Run the new music section of supabase_sync.sql in Supabase.' : 'Could not sync music right now.' }); return }
    const remoteIds = new Set(remote.map(r => r.id))
    let rows = await allRows()

    // deleted on another device -> remove here
    for (const r of rows) if (r.synced && !remoteIds.has(r.id)) await tx('readwrite', s => s.delete(r.id))
    rows = await allRows(); const localIds = new Set(rows.map(r => r.id))

    // new on another device -> add the entry (the song streams from the cloud when played)
    for (const rr of remote) if (!localIds.has(rr.id)) await tx('readwrite', s => s.put({ id: rr.id, kind: rr.kind, name: rr.name, url: rr.url || '', provider: rr.provider || '', path: rr.storage_path || '', size: Number(rr.size) || 0, type: rr.mime || '', synced: true, added: Date.parse(rr.updated_at) || Date.now() }))

    // new on this device -> upload
    for (const r of rows) {
      if (remoteIds.has(r.id) || r.synced) continue
      let path = ''
      if (r.kind !== 'link') {
        if (!r.blob) continue
        path = `${user.id}/${r.id}`
        const up = await supabase.storage.from(BUCKET).upload(path, r.blob, { contentType: r.type || 'audio/mpeg', upsert: true })
        if (up.error) { notes.push(/exceed|too large|size/i.test(up.error.message) ? `“${r.name}” is too large to sync (limit is usually 50 MB). It stays on this device.` : /not found|bucket/i.test(up.error.message) ? 'Cloud sync is not set up yet. Create the “music” storage bucket (see supabase_sync.sql).' : `Could not sync “${r.name}”.`); continue }
      }
      const pos = state.tracks.findIndex(t => t.id === r.id)
      const ins = await supabase.from('music_tracks').upsert(rowFor(user, { ...r, path }, pos < 0 ? 9999 : pos))
      if (ins.error) { notes.push('Could not save your music list to the cloud.'); continue }
      await tx('readwrite', s => s.put({ ...r, path, synced: true }))
    }

    // cloud order wins for everything that is in the cloud; anything local-only goes after it
    const fresh = await allRows(); const byId = new Map(fresh.map(r => [r.id, r]))
    const order = [...remote.map(r => r.id).filter(id => byId.has(id))]
    fresh.forEach(r => { if (!order.includes(r.id)) order.push(r.id) })
    store('ip-music-order', JSON.stringify(order))
    await refreshTracks()
    emit({ cloud: notes.length ? 'error' : 'ok', syncNote: [...new Set(notes)].join(' ') })
  } catch { emit({ cloud: 'error', syncNote: 'Could not sync music right now.' }) }
  finally { syncing = false; if (syncAgain) { syncAgain = false; syncMusic(true) } }
}
if (typeof window !== 'undefined') {
  try { supabase.auth.onAuthStateChange((_e, session) => { if (session) syncMusic(true); else emit({ cloud: 'off' }) }) } catch { /* not configured */ }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncMusic() })

  // YouTube tells the page when a video ends (and starts/pauses) so the playlist can move on by itself.
  window.addEventListener('message', e => {
    if (!/(^|\.)youtube(-nocookie)?\.com$/.test((() => { try { return new URL(e.origin).hostname } catch { return '' } })())) return
    let d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d) } catch { return } }
    if (d?.event !== 'onStateChange' && !(d?.event === 'infoDelivery' && d.info && 'playerState' in d.info)) return
    const code = d.event === 'onStateChange' ? d.info : d.info.playerState
    if (code === 1) emit({ playing: true }); else if (code === 2) emit({ playing: false })
    else if (code === 0) {
      emit({ playing: false })
      if (state.loop === 'one') { const f = document.getElementById('ip-embed-frame'); f?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*'); return }
      const next = pickNext(1, true); if (next && next !== state.current) playTrack(next)
    }
  })
}
export function clearError() { emit({ error: '' }) }
