// Sound effects, all made with the Web Audio API (no audio files). Every effect is a short list of notes
// built from soft "voices" (a few harmonics with a gentle attack and a smooth fade), so nothing buzzes or clicks.
// You choose which effect plays for each action; the choice is saved in this browser.

export const sound = { on: false, vol: 0.6 }

// n(freq, start, length, voice, gain)  voices: bell, marimba, soft, pluck, glass, pop
const n = (f, t, d, v, g = 1) => ({ f, t, d, v, g })
const VOICES = {
  soft:    { partials: [[1, 1], [2, 0.18]], type: 'sine', attack: 0.012 },
  bell:    { partials: [[1, 1], [2.76, 0.32], [5.4, 0.1]], type: 'sine', attack: 0.004 },
  marimba: { partials: [[1, 1], [4, 0.22], [10, 0.05]], type: 'sine', attack: 0.003 },
  pluck:   { partials: [[1, 1], [2, 0.45], [3, 0.2]], type: 'triangle', attack: 0.003 },
  glass:   { partials: [[1, 1], [3, 0.2], [6.1, 0.07]], type: 'sine', attack: 0.006 },
  pop:     { partials: [[1, 1]], type: 'sine', attack: 0.004, slide: 0.55 },
}
const C5 = 523.25, E5 = 659.25, G5 = 783.99, A5 = 880, C6 = 1046.5, E6 = 1318.5

export const EFFECTS = [
  { id: 'none', label: 'Silent', notes: [] },
  { id: 'pop', label: 'Soft pop', notes: [n(520, 0, 0.12, 'pop', 0.9)] },
  { id: 'paper', label: 'Paper swish', swish: { d: 0.16, from: 1800, to: 5200, g: 0.55 }, notes: [] },
  { id: 'tick', label: 'Gentle tick', notes: [n(1500, 0, 0.06, 'marimba', 0.7)] },
  { id: 'wood', label: 'Wood block', notes: [n(330, 0, 0.14, 'marimba', 1), n(660, 0, 0.06, 'marimba', 0.4)] },
  { id: 'bell', label: 'Little bell', notes: [n(G5, 0, 1.1, 'bell', 0.9)] },
  { id: 'chime', label: 'Three chimes', notes: [n(G5, 0, 0.9, 'bell', 0.8), n(988, 0.16, 0.9, 'bell', 0.8), n(1175, 0.32, 1.1, 'bell', 0.8)] },
  { id: 'sparkle', label: 'Sparkle', notes: [n(C6, 0, 0.5, 'glass', 0.7), n(E6, 0.07, 0.5, 'glass', 0.7), n(G5 * 2, 0.14, 0.7, 'glass', 0.7)] },
  { id: 'harp', label: 'Harp lift', notes: [n(C5, 0, 0.7, 'pluck', 0.9), n(E5, 0.07, 0.7, 'pluck', 0.9), n(G5, 0.14, 0.9, 'pluck', 0.9)] },
  { id: 'success', label: 'Bright yes', notes: [n(E5, 0, 0.35, 'marimba', 0.9), n(A5, 0.09, 0.5, 'marimba', 0.9)] },
  { id: 'ding', label: 'Soft ding', notes: [n(A5, 0, 0.8, 'glass', 0.9)] },
  { id: 'low', label: 'Low hum', notes: [n(196, 0, 0.35, 'soft', 1)] },
  { id: 'nope', label: 'Soft nope', notes: [n(311, 0, 0.18, 'soft', 0.9), n(247, 0.13, 0.3, 'soft', 0.9)] },
  { id: 'drop', label: 'Water drop', notes: [n(900, 0, 0.18, 'pop', 0.9)], dropDown: true },
  // Recorded effects (files in public/audio/fx)
  { id: 'f-app', label: 'App ping', file: 'app', notes: [] },
  { id: 'f-bigbell', label: 'Big bell', file: 'bigbell', notes: [] },
  { id: 'f-bright', label: 'Bright notify', file: 'bright', notes: [] },
  { id: 'f-ui73', label: 'Bubble tap', file: 'ui73', notes: [] },
  { id: 'f-harp2', label: 'Cheerful harp', file: 'harp2', notes: [] },
  { id: 'f-count', label: 'Counting up', file: 'count', notes: [] },
  { id: 'f-levelup', label: 'Cute level up', file: 'levelup', notes: [] },
  { id: 'f-err', label: 'Gentle error', file: 'err', notes: [] },
  { id: 'f-ui70', label: 'Glass tap', file: 'ui70', notes: [] },
  { id: 'f-ui72', label: 'Light tap', file: 'ui72', notes: [] },
  { id: 'f-bloop1', label: 'Marimba bloop 1', file: 'bloop1', notes: [] },
  { id: 'f-bloop3', label: 'Marimba bloop 2', file: 'bloop3', notes: [] },
  { id: 'f-msg1', label: 'Message 1', file: 'msg1', notes: [] },
  { id: 'f-msg2', label: 'Message 2', file: 'msg2', notes: [] },
  { id: 'f-dbell', label: 'Notification bell', file: 'dbell', notes: [] },
  { id: 'f-n13', label: 'Notify 1', file: 'n13', notes: [] },
  { id: 'f-n14', label: 'Notify 2', file: 'n14', notes: [] },
  { id: 'f-n09', label: 'Notify 3', file: 'n09', notes: [] },
  { id: 'f-n20', label: 'Notify 4', file: 'n20', notes: [] },
  { id: 'f-n07', label: 'Notify 5', file: 'n07', notes: [] },
  { id: 'f-n17', label: 'Notify 6', file: 'n17', notes: [] },
  { id: 'f-n02', label: 'Notify 7', file: 'n02', notes: [] },
  { id: 'f-pos', label: 'Positive', file: 'pos', notes: [] },
  { id: 'f-blip', label: 'Quick blip', file: 'blip', notes: [] },
  { id: 'f-rev', label: 'Reverse swell', file: 'rev', notes: [] },
  { id: 'f-ring', label: 'Ringtone', file: 'ring', notes: [] },
  { id: 'f-servant1', label: 'Servant bell 1', file: 'servant1', notes: [] },
  { id: 'f-servant2', label: 'Servant bell 2', file: 'servant2', notes: [] },
  { id: 'f-digital', label: 'Short digital', file: 'digital', notes: [] },
  { id: 'f-click', label: 'Soft click', file: 'click', notes: [] },
  { id: 'f-glassping', label: 'Soft glass ping', file: 'glassping', notes: [] },
  { id: 'f-ui22', label: 'Soft tap', file: 'ui22', notes: [] },
  { id: 'f-off', label: 'Switch off', file: 'off', notes: [] },
]
const BY_ID = Object.fromEntries(EFFECTS.map(e => [e.id, e]))

export const ACTIONS = [
  { id: 'flip', label: 'Flip a card', hint: 'When you turn a flashcard over', def: 'paper' },
  { id: 'rate', label: 'Rate a card', hint: 'When you pick Again, Hard, Good or Easy', def: 'tick' },
  { id: 'correct', label: 'Right answer', hint: 'Typed or multiple choice answers you got right', def: 'success' },
  { id: 'wrong', label: 'Wrong answer', hint: 'Answers you missed', def: 'nope' },
  { id: 'add', label: 'Add a task', hint: 'When you add a new task', def: 'pop' },
  { id: 'done', label: 'Finish a task', hint: 'When you tick a task off', def: 'harp' },
  { id: 'chime', label: 'Timer or reminder', hint: 'End of a focus session or writing timer, and reminders', def: 'chime' },
]
const MAP_KEY = 'ip-sound-map'
const readMap = () => { try { return JSON.parse(window.localStorage.getItem(MAP_KEY)) || {} } catch { return {} } }
export const getMap = () => { const saved = readMap(); return Object.fromEntries(ACTIONS.map(a => [a.id, BY_ID[saved[a.id]] ? saved[a.id] : a.def])) }
export const setEffect = (action, effect) => { try { window.localStorage.setItem(MAP_KEY, JSON.stringify({ ...readMap(), [action]: effect })) } catch { /* optional */ } }
export const resetMap = () => { try { window.localStorage.removeItem(MAP_KEY) } catch { /* optional */ } }

let ctx, master, noiseBuf
const audio = () => {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
  if (ctx.state === 'suspended') ctx.resume()
  if (!master) { master = ctx.createDynamicsCompressor(); master.threshold.value = -18; master.ratio.value = 3; master.connect(ctx.destination) }
  return ctx
}
function note(c, nt, base, vol, dropDown) {
  const v = VOICES[nt.v]; const t0 = c.currentTime + 0.01 + nt.t; const out = c.createGain()
  const peak = 0.16 * vol * nt.g
  out.gain.setValueAtTime(0.0001, t0); out.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + v.attack); out.gain.exponentialRampToValueAtTime(0.0001, t0 + nt.d)
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000
  out.connect(lp).connect(master)
  v.partials.forEach(([mult, g]) => {
    const o = c.createOscillator(); const pg = c.createGain(); o.type = v.type
    const f = nt.f * mult; o.frequency.setValueAtTime(f, t0)
    if (v.slide) o.frequency.exponentialRampToValueAtTime(dropDown ? f * v.slide : f * 1.5, t0 + nt.d * 0.8)
    pg.gain.value = g; o.connect(pg).connect(out); o.start(t0); o.stop(t0 + nt.d + 0.05)
  })
}
function swish(c, s, vol) {
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  const t0 = c.currentTime + 0.01; const src = c.createBufferSource(); src.buffer = noiseBuf
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9
  bp.frequency.setValueAtTime(s.from, t0); bp.frequency.exponentialRampToValueAtTime(s.to, t0 + s.d)
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.22 * vol * s.g, t0 + s.d * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t0 + s.d)
  src.connect(bp).connect(g).connect(master); src.start(t0); src.stop(t0 + s.d + 0.02)
}
const FX_BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '/'
const fileBufs = {}
function playFile(c, fx, vol) {
  const go = buf => { const src = c.createBufferSource(); src.buffer = buf; const g = c.createGain(); g.gain.value = Math.min(1, 0.9 * vol); src.connect(g).connect(master); src.start() }
  if (fileBufs[fx.file]) return go(fileBufs[fx.file])
  fetch(`${FX_BASE}audio/fx/${fx.file}.mp3`).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(buf => { fileBufs[fx.file] = buf; go(buf) }).catch(() => { /* sound is optional */ })
}
function play(effectId, force) {
  if (!force && !sound.on) return
  const fx = BY_ID[effectId]; if (!fx) return
  try { const c = audio(); if (fx.file) playFile(c, fx, sound.vol); if (fx.swish) swish(c, fx.swish, sound.vol); fx.notes.forEach(nt => note(c, nt, nt.f, sound.vol, fx.dropDown)) } catch { /* sound is optional */ }
}
export const playSound = action => play(getMap()[action] || action)
export const previewEffect = effectId => play(effectId, true)
