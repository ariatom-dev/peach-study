import TimeSelect from './TimeSelect.jsx'
import Select from './Select.jsx'
import DraftTimeline from './DraftTimeline.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import Glyph from './Glyph.jsx'
import { PeachMark } from './Logo.jsx'
import { useKV } from './synced.js'
import { addDays, buzz, fmt12, minToTime, todayKey } from './lib.js'
import { motivate } from './notify.js'
import { happensOn, parseEntry } from './DayPlan.jsx'
import { CATEGORY_COLORS } from './CalendarOptions.jsx'

// Peach chat: a small, kind conversation that lives next to the notification bell. It is not AI: it is a set of
// scripted paths with tappable replies (and a text box that listens for a few key words). It reads your tasks,
// due cards and focus time so what it suggests is real, and it can start Focus or add blocks to the Day plan.
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const pick = list => list[Math.floor(Math.random() * list.length)]

const FEELINGS = {
  tired: ['Being tired is information, not failure. Your brain is asking for something gentler.', 'Try a glass of water, a short walk, and then only ten minutes of the easiest thing.', 'Low energy days still count when you do something small.'],
  stressed: ['That sounds like a lot. Breathe out slowly, longer than you breathe in. Do that three times.', 'Stress shrinks when a vague pile becomes one named step. We can find that step together.', 'You do not have to solve the whole week right now. Only the next ten minutes.'],
  behind: ['Behind is a feeling, and it is fixable. Lists get shorter one item at a time.', 'Nobody catches up all at once. They pick the most important thing and begin.', 'Today you only need to move one thing forward. That already changes the week.'],
  unmotivated: ['Motivation usually follows action, not the other way round. Start tiny and it shows up.', 'Make it almost too easy: two minutes, one page, three cards. Then decide if you want more.', 'You do not need to feel like it. You only need to open it.'],
  sad: ['I am sorry it feels heavy right now. You do not have to fix anything this minute.', 'Be as kind to yourself as you would be to a friend. One small, gentle thing is plenty today.', 'If it stays heavy for a while, talking to someone you trust can really help. You are not a burden.'],
  fine: ['Lovely. Let us use that. A good mood is a great time for something that has been hanging around.', 'Nice. Ride it. Pick something you have been putting off and give it one focused block.', 'Good days are for getting ahead. Even one small thing counts.'],
}
const BLOCKERS = {
  distracted: ['Distraction is normal. Put your phone in another room and set a 15-minute timer.', 'Close every tab you do not need. A smaller screen is a calmer mind.'],
  big: ['Big tasks feel heavy because they have no first step. Write down just the first action.', 'Shrink it: what could you finish in 10 minutes? Do that part.'],
  tired: ['Then protect your energy. One light task, then rest guilt-free.', 'Pick the easiest thing on the list. A small win can give you a little push.'],
  lost: ['Not knowing where to start is the most common blocker of all. I will pick for you.', 'Start with whatever is due soonest. Do not decide anything else yet.'],
}

const STUDY_TIPS = [
  'Test yourself instead of rereading. Close the notes and try to say it from memory; the struggle is what makes it stick.',
  'Space it out. Ten minutes on three different days beats thirty minutes in one sitting.',
  'Explain it out loud as if teaching a friend. Wherever you stumble is exactly what to review.',
  'Mix topics in one session (interleaving). It feels harder and works better than doing one topic for hours.',
  'Start with the hardest subject while you are fresh, and keep the easy one for when you are tired.',
  'Take a real break every 25 to 50 minutes. Stand up, drink water, look at something far away.',
  'Sleep is part of studying. Memory gets filed overnight, so a late cram often costs more than it gives.',
  'Write the question you expect on the exam, then answer it. Predicting questions is great practice.',
]
const BREATH = ['Let us slow down for one minute. Sit back and drop your shoulders.', 'Breathe in through your nose... 1, 2, 3, 4.', 'Hold gently... 1, 2, 3, 4.', 'Out through your mouth, slowly... 1, 2, 3, 4, 5, 6.', 'Again. In... 2, 3, 4.', 'Hold... 2, 3, 4.', 'Out... 2, 3, 4, 5, 6.', 'One more. In... hold... and a long, slow breath out.', 'Nicely done. Notice how your body feels compared to a minute ago.']
const normT = t => String(t || '').toLowerCase().replace(/^(start|begin):?\s*/, '').replace(/[^a-z0-9 ]/g, '').trim()
// Free-text routing: each intent has words/phrases; the best score wins.
// Sensible default lengths (and usual times for meals) so a quick list can be placed without asking for each one.
const HABITS = [
  [/vitamin|supplement|\bmeds?\b|medicine|pill/i, 5], [/shower|bath\b/i, 15], [/breakfast/i, 25, 8 * 60], [/brush|teeth|skincare|get dressed|get ready/i, 10],
  [/lunch/i, 40, 12 * 60 + 30], [/dinner|supper/i, 45, 18 * 60 + 30], [/snack/i, 10], [/coffee|\btea\b/i, 10], [/make (?:my )?bed|tidy|laundry|dishes|chores?|clean/i, 20],
  [/commute|drive|bus\b|train\b/i, 30], [/walk|stroll/i, 30], [/gym|workout|exercise|\brun\b|yoga|swim/i, 60], [/meditat|journal|stretch|breath/i, 15],
  [/\bread\b|reading/i, 30], [/e-?mails?|inbox/i, 20], [/\bcall\b|meeting/i, 30], [/study|homework|revis|assignment|essay|lab report|practice|flashcard/i, 45], [/\bnap\b/i, 25], [/feed|walk the dog|pets?\b/i, 15],
]
const habit = title => { for (const [re, dur, at] of HABITS) if (re.test(title)) return { dur, at }; return { dur: 30 } }
const PERIOD_AT = { morning: 8 * 60, afternoon: 13 * 60, evening: 18 * 60, night: 20 * 60 }
const FEEL_RE = /\b(tired|stress|overwhelm|behind|anxious|sad|lonely|unmotivated|help|feel|why|how|what|who|when|thanks?|hello|hi)\b/i
// Split "vitamins, shower and breakfast" into separate things.
const splitItems = v => String(v).split(/\s*[;\n,]\s*|\s+(?:and\s+)?then\s+|\s+&\s+/i).flatMap(x => { const t = x.trim(); const m = t.match(/^(.+?)\s+and\s+(.+)$/i); return m && m[1].split(/\s+/).length <= 3 && m[2].split(/\s+/).length <= 4 ? [m[1], m[2]] : [t] }).map(x => x.trim()).filter(Boolean)
const ADD_RE = /^(?:please\s+)?(?:add|put|remind me to|block out)\s+(.+?)(?:\s+(?:to|on|in|into)\s+(?:my\s+)?(?:peach\s+|day\s+)?(?:plan|calendar))?\s*$/i
const INTENTS = [
  ['plantomorrow', ['plan tomorrow', 'plan my tomorrow', "tomorrow's plan", 'plan for tomorrow', 'tomorrow plan']],
  ['myplan', ['my plan', 'peach plan', "what's next", 'whats next', 'up next', "what's on", 'whats on', 'agenda', 'my schedule', 'what is next']],
  ['greet', ['hello', 'hi ', 'hey', 'good morning', 'good evening', 'sup']],
  ['sad', ['sad', 'lonely', 'down today', 'feeling low', 'upset', 'crying', 'hopeless', 'miserable']],
  ['tired', ['tired', 'exhaust', 'sleepy', 'drained', 'no energy', 'burnt', 'burned out']],
  ['stress', ['stress', 'anxi', 'panic', 'overwhelm', 'too much', 'freaking', 'worried', 'nervous']],
  ['behind', ['behind', 'procrast', 'lazy', 'off track', 'back on track', 'putting off', 'avoiding', 'falling']],
  ['unmotivated', ['motivat', "can't start", 'cannot start', 'bored', 'no drive', 'cannot focus', "can't focus", 'distract']],
  ['plan', ['plan', 'schedule', 'organi', 'what should i do', 'what do i do', 'where do i start', 'what next', 'prioriti']],
  ['recap', ['how am i doing', 'progress', 'recap', 'summary', 'how did i do', 'what did i do', 'my day', 'stats']],
  ['study', ['study', 'flashcard', 'exam', 'test', 'quiz', 'memoriz', 'revise', 'revision', 'learn']],
  ['breathe', ['breath', 'calm', 'relax', 'anxiety', 'break', 'rest']],
  ['joke', ['joke', 'funny', 'laugh', 'cheer me up']],
  ['thanks', ['thank', 'thx', 'bye', 'goodnight', 'good night', 'later']],
  ['focus', ['focus', 'timer', 'pomodoro', 'start now', 'deep work']],
]
const route = v => { const l = ` ${v.toLowerCase()} `; let best = ''; let top = 0; for (const [k, words] of INTENTS) { const sc = words.reduce((a, w) => a + (l.includes(w) ? w.length : 0), 0); if (sc > top) { top = sc; best = k } } return best }
const JOKES = ['Why did the student eat their homework? The teacher said it was a piece of cake.', 'I told my brain we should study. It said, “Let me think about it,” and then thought about snacks for an hour.', 'Flashcards walked into a bar. They were told to come back when they were due.', 'Procrastination is just your future self doing a surprise group project with you.']

function useRanked(tasks, meta) {
  return useMemo(() => {
    const today = todayKey()
    return tasks.filter(t => !t.completed).map(t => {
      const m = meta[String(t.id)] || {}; const due = m.due || ''
      const days = due ? Math.round((new Date(`${due}T12:00:00`) - new Date(`${today}T12:00:00`)) / 86400000) : null
      let score = 0; const why = []
      if (days !== null && days < 0) { score += 40; why.push('overdue') } else if (days === 0) { score += 30; why.push('due today') } else if (days !== null && days <= 3) { score += 14; why.push(`due in ${days} day${days === 1 ? '' : 's'}`) }
      if (m.priority === 'urgent') { score += 35; why.push('urgent') } else if (m.priority === 'high') { score += 25; why.push('high priority') } else if (m.priority === 'low') score -= 6
      if (String(t.text || '').length > 70) score += 3
      return { t, score, why, short: String(t.text || '').length }
    }).sort((a, b) => b.score - a.score)
  }, [tasks, meta])
}

function TimeChip({ value, onChange, disabled, open, onToggle }) {
  const shift = d => { const [h, m] = String(value || '9:00').split(':').map(Number); onChange(minToTime(Math.max(0, Math.min(23 * 60 + 55, h * 60 + m + d)))) }
  return (
    <div className={`pc-time ${open ? 'open' : ''}`}>
      <button type="button" className="pc-step" disabled={disabled} aria-label="15 minutes earlier" onClick={() => shift(-15)}><Glyph name="minus" size={14} /></button>
      <button type="button" className="pc-chip" disabled={disabled} aria-expanded={!!open} aria-label={`Start time ${fmt12(value)}. Tap to set an exact time`} onClick={onToggle}>{fmt12(value)}</button>
      <button type="button" className="pc-step" disabled={disabled} aria-label="15 minutes later" onClick={() => shift(15)}><Glyph name="plus" size={14} /></button>
    </div>
  )
}

export default function PeachChat({ onToggleTask, onCreateTask, open, onClose, name = '', tasks = [], meta = {}, dueCards = 0, focusToday = 0, events = [], dayStart = 8, seed = null, onStartFocus, onGo, onPlanned, onOpenPlan }) {
  const [msgs, setMsgs] = useState([])
  const [choices, setChoices] = useState([])
  const [typing, setTyping] = useState(false)
  const [text, setText] = useState('')
  const [sel, setSel] = useState(null)          // the draft block being edited
  const [pickOpen, setPickOpen] = useState(false) // 'from your tasks' list
  const [plan, setPlan] = useKV('ip-dayplan', { items: [], done: {}, skips: {}, hideEvents: false, hideTasks: false })
  const [answers] = useKV('ip-prompts', {})
  const [, setBars] = useKV('ip-progress', [])
  const ranked = useRanked(tasks, meta)
  const ctx = useRef({}); const timers = useRef([]); const scroller = useRef(null); const started = useRef(false)
  const live = useRef({}); live.current = { tasksNow: tasks, ranked, dueCards, focusToday, name, answers, plan, events, msgs, dayStart }
  const seeded = useRef(0)

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => () => clearTimers(), [])
  useEffect(() => { const el = scroller.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }) }, [msgs.length, choices, typing]) // eslint-disable-line react-hooks/exhaustive-deps

  // Peach says several things, one after another, then shows the reply buttons.
  const say = (lines, next = [], delay = 640) => {
    clearTimers(); setChoices([]); setTyping(true)
    lines.forEach((line, i) => {
      timers.current.push(setTimeout(() => {
        setMsgs(m => [...m, { id: uid(), from: 'peach', ...(typeof line === 'string' ? { text: line } : line) }])
        if (i < lines.length - 1) return
        setTyping(false); setChoices(next)
      }, delay * (i + 1)))
    })
  }
  const user = label => setMsgs(m => [...m, { id: uid(), from: me, text: label }])
  const me = 'me'
  const go = (label, fn) => { buzz(6); user(label); fn() }

  const slot = () => { const d = new Date(); let m = d.getHours() * 60 + Math.ceil((d.getMinutes() + 1) / 15) * 15; if (m > 22 * 60) m = 22 * 60; return m }
  const toM = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0) }
  const tomorrowKey = () => addDays(todayKey(), 1)
  // Everything already on a given day (Peach plan items + calendar events), as [start, end, title] spans.
  const spans = (date, skipIds = []) => {
    const cur = live.current.plan || {}; const sk = cur.skips || {}
    const a = (cur.items || []).filter(i => i.time && happensOn(i, date) && !(sk[i.id] || []).includes(date) && !skipIds.includes(i.id)).map(i => [toM(i.time), toM(i.time) + (i.dur || 25), i.title])
    const b = (live.current.events || []).filter(e => e.date === date && e.time).map(e => [toM(e.time), toM(e.time) + (e.duration || 60), e.title])
    return [...a, ...b].sort((x, y) => x[0] - y[0])
  }
  const nextFree = (t, dur, date = todayKey()) => { for (const [st, en] of spans(date)) { if (t + dur + 5 <= st) break; if (t < en) t = Math.ceil((en + 5) / 5) * 5 } return Math.min(t, 23 * 60) }
  // Blocks go on the Peach plan. `exact` keeps the times the person set in the editable draft; otherwise they are nudged into free time.
  const addBlocks = (blocks, exact = false) => {
    const cur = live.current.plan || {}; const items = [...(cur.items || [])]; let added = 0; const idMap = {}
    for (const b of blocks) {
      const date = b.date || todayKey()
      if (items.some(i => i.date === date && (normT(i.title) === normT(b.title) || (b.taskId && String(i.taskId) === String(b.taskId))))) continue
      const t = exact ? toM(b.time) : nextFree(Math.max(toM(b.time), date === todayKey() ? slot() : 0), b.dur, date)
      const nid = uid(); idMap[b.id] = nid
      items.push({ id: nid, ...(b.taskId ? { taskId: b.taskId } : {}), title: b.title.slice(0, 120), time: minToTime(Math.min(t, 23 * 60)), dur: b.dur, repeat: b.repeat || 'none', date, color: '' }); added++
    }
    setPlan({ items: [], done: {}, skips: {}, ...cur, items })
    live.current.addMap = idMap
    if (added) onPlanned?.()
    return added
  }

  // ---- editable drafts: whatever Peach proposes shows up as a card you can change before anything is added
  const propose = (blocks, lines, extra = [], track = false) => {
    const id = uid()
    say([...lines, { id, draft: { state: 'open', track: !!track, blocks: blocks.map(b => ({ ...b, id: uid() })) } }, 'Want more in it? Just type it below, like “laundry, call mom 4pm”, and I will update this draft.'], [
      ['Add to my Peach plan', () => go('Add to my Peach plan', () => commitDraft(id))],
      ...extra,
      ['Never mind', () => go('Never mind', () => { setMsgs(ms => ms.map(x => x.id === id ? { ...x, draft: { ...x.draft, state: 'closed' } } : x)); bye() })],
    ])
  }
  const commitDraft = async id => {
    const m = live.current.msgs.find(x => x.id === id); if (!m?.draft || m.draft.state !== 'open') return
    let blocks = m.draft.blocks.filter(b => b.title.trim())
    if (m.draft.asTasks && onCreateTask) {      // "also add them to my Tasks": each block becomes a real task, linked to its plan block
      const out = []; for (const b of blocks) { if (b.taskId) { out.push(b); continue } const tid = await onCreateTask(b.title.trim(), b.date || todayKey()); out.push(tid ? { ...b, taskId: tid } : b) }
      blocks = out
    }
    if (!blocks.length) return say(['That draft is empty now. Add a block above, or tell me what to plan.'], [['Plan my day', () => go('Plan my day', planDay)], ['Back', () => go('Back', menu)]])
    const n = addBlocks(blocks.map(b => ({ ...b, title: b.title.trim() })), true)
    let tracked = false
    if (n && m.draft.track) { const map = live.current.addMap || {}; const secs = blocks.filter(b => map[b.id]).map(b => ({ id: uid(), name: b.title.trim().slice(0, 60), size: 1, done: 0, planId: map[b.id] })); const dk = blocks[0].date || todayKey()
      if (secs.length) { setBars(cur => [...(Array.isArray(cur) ? cur : []), { id: uid(), name: `Plan for ${dayWord(dk)}`, unit: '', target: '100', color: CATEGORY_COLORS[7], icon: 'target', due: dk, outline: '', sections: secs }]); tracked = true } }
    setMsgs(ms => ms.map(x => x.id === id ? { ...x, draft: { ...x.draft, state: 'added' } } : x))
    const tid = blocks.find(b => b.taskId)?.taskId
    say([n ? `Added ${n} ${n === 1 ? 'block' : 'blocks'} to your Peach plan, at the times you set.${tracked ? ' A progress bar for it is in Insights, under Progress. It fills as you tick the blocks.' : ''}` : 'Those are already on your Peach plan.'], [
      ['Open Peach plan', () => go('Open Peach plan', () => { onOpenPlan?.(); onClose?.() })],
      ...(tid ? [['Start the first one now', () => go('Start the first one now', () => { onStartFocus?.(tid); onClose?.() })]] : []),
      ['Thanks', () => go('Thanks', bye)],
    ])
  }

  // ---- what is on the Peach plan today
  const planToday = () => {
    const today = todayKey(); const p = live.current.plan || {}; const dn = (p.done || {})[today] || []; const sk = p.skips || {}
    const tl = tasks || []; const taskOf = id => tl.find(t => String(t.id) === String(id))
    const a = (p.items || []).filter(i => happensOn(i, today) && !(sk[i.id] || []).includes(today) && !(i.taskId && tl.length && !taskOf(i.taskId))).map(i => { const tk = i.taskId ? taskOf(i.taskId) : null; return { key: `p:${i.id}`, id: i.id, taskId: tk ? tk.id : '', rep: i.repeat && i.repeat !== 'none', title: tk ? tk.text : i.title, time: i.time || '', dur: i.dur || 0, done: tk ? !!tk.completed : dn.includes(`p:${i.id}`) } })
    const have = new Set(a.map(x => String(x.taskId)).filter(Boolean))
    const evs = (live.current.events || []).filter(e => e.date === today)
    const b = evs.map(e => { const tk = e.taskId ? taskOf(e.taskId) : null; if (tk) have.add(String(tk.id)); return { key: `e:${e.id}`, taskId: tk ? tk.id : '', title: e.title, time: e.time || '', dur: e.time ? (e.duration || 60) : 0, done: tk ? !!tk.completed : dn.includes(`e:${e.id}`) } })
    const c = tl.filter(t => (meta[String(t.id)]?.due || '') === today && !have.has(String(t.id))).map(t => ({ key: `t:${t.id}`, taskId: t.id, title: t.text, time: '', dur: 0, done: !!t.completed }))   // tasks due today with no block yet
    return [...a, ...b, ...c].sort((x, y) => (x.time ? toM(x.time) : 9999) - (y.time ? toM(y.time) : 9999))
  }

  // ---- paths
  const todayAns = () => (live.current.answers || {})[todayKey()] || []
  const energyNow = () => { const e = [...todayAns()].reverse().find(x => /energy/i.test(x.q || '') && /^\d\/5/.test(x.a || '')); return e ? Number(e.a[0]) : 0 }
  const putOff = () => [...todayAns()].reverse().find(x => x.kind === 'avoid')
  // Staged options: a calm first step with the few things that fit right now, and "More ways I can help" for the rest.
  const allOptions = () => [['Encourage me', encourage], ['Get me back on track', backOnTrack], ['Plan my day', planDay], ['Plan tomorrow', planTomorrow], ['My Peach plan', myPlan], ['Add to my plan', addPrompt], ['I feel overwhelmed', overwhelmed], ['Study help', studyHelp], ['How am I doing?', recap], ['A one-minute breather', breather]].map(([l, f]) => [l, () => go(l, f)])
  const suggested = () => {
    const h = new Date().getHours(); const en = energyNow(); const pe = planToday().filter(x => !x.done); const top = live.current.ranked[0]
    const late = top && top.why.includes('overdue'); const cards = live.current.dueCards > 0
    const c = [[en && en <= 2 ? 10 : 2, 'Encourage me', encourage], [late ? 9 : 3, 'Get me back on track', backOnTrack], [h < 11 && !pe.length ? 8 : h < 17 ? 4 : 1, 'Plan my day', planDay], [h >= 17 ? 8 : 1, 'Plan tomorrow', planTomorrow], [pe.length ? 7 : 0, 'My Peach plan', myPlan], [cards ? 6 : 1, 'Study help', studyHelp], [en && en <= 2 ? 9 : 1, 'A one-minute breather', breather]]
    return c.sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, l, f]) => [l, () => go(l, f)])
  }
  const staged = () => [...suggested(), ['More ways I can help', () => go('More ways I can help', () => { clearTimers(); setChoices([...allOptions(), ['Back', () => go('Back', () => say(['Sure. Take your time.'], staged()))]]) })]]
  const menu = (first = false) => {
    const h = new Date().getHours(); const hi = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; const en = energyNow(); const po = putOff(); const pe = planToday().filter(x => !x.done)
    const opener = first
      ? [`${hi}${live.current.name ? `, ${live.current.name}` : ''}. I am Peach. No rush at all, we can go as slowly as you like.`,
        en && en <= 2 ? 'You told me your energy was low today, so I will keep everything gentle.' : en >= 4 ? 'Your energy sounded good earlier. A nice time for something that matters.' : po ? `You mentioned putting off “${String(po.a).split('. First step')[0].slice(0, 50)}”. We can look at it whenever you feel ready.` : 'What would feel helpful right now?']
      : ['Take your time. What would help next?']
    if (pe.length) opener.push(`You have ${pe.length} ${pe.length === 1 ? 'thing' : 'things'} left on your Peach plan today.`)
    say(opener, staged())
  }
  const encourage = () => say(['Of course. How are you feeling right now?'], [['Tired', () => feeling('tired')], ['Stressed', () => feeling('stressed')], ['Behind', () => feeling('behind')], ['Not motivated', () => feeling('unmotivated')], ['Pretty good', () => feeling('fine')]].map(([l, f]) => [l, () => go(l, f)]))
  const feeling = key => {
    const lines = FEELINGS[key]; ctx.current.feeling = key
    say([pick(lines), motivate('hello')], [['Another one', () => go('Another one', () => feeling(key))], ['Make a tiny plan', () => go('Make a tiny plan', tinyPlan)], ['Thanks, I am okay', () => go('Thanks, I am okay', bye)]])
  }
  const smallest = () => { const r = live.current.ranked; if (!r.length) return null; return [...r].sort((a, b) => a.short - b.short)[0] }
  const lead = () => live.current.ranked[0] || null
  const tinyPlan = () => {
    const t = smallest()
    if (!t) return say(['Your list is empty, which is its own kind of win.', 'If you want, add one task so tomorrow starts easy.'], [['Open Tasks', () => go('Open Tasks', () => { onGo?.('tasks'); onClose?.() })], ['That is all', () => go('That is all', bye)]])
    say([`Here is a tiny one: “${t.t.text}”. Give it ten minutes. If it flows, keep going. If not, stop with no guilt.`], [
      ['Start 10 minutes', () => go('Start 10 minutes', () => { onStartFocus?.(t.t.id); onClose?.() })],
      ['Add to my Peach plan', () => go('Add to my Peach plan', () => propose([{ title: t.t.text, taskId: t.t.id, time: minToTime(nextFree(slot(), 15)), dur: 15 }], ['Here is the block. Change the time, length or name before it goes on your plan.']))],
      ['Pick another', () => go('Pick another', backOnTrack)],
    ])
  }
  const backOnTrack = () => {
    const r = live.current.ranked; const late = r.filter(x => x.why.includes('overdue')).length; const today = r.filter(x => x.why.includes('due today')).length
    const facts = r.length ? `You have ${r.length} open ${r.length === 1 ? 'task' : 'tasks'}${late ? `, ${late} overdue` : ''}${today ? `, ${today} due today` : ''}.` : 'Your task list is clear.'
    say(['No guilt. Getting back is a skill, and you are doing it right now.', facts, 'What got in the way?'], [['Got distracted', 'distracted'], ['Too big to start', 'big'], ['I was tired', 'tired'], ['Not sure where to start', 'lost']].map(([l, k]) => [l, () => go(l, () => blocker(k))]))
  }
  const blocker = key => {
    const t = key === 'big' || key === 'tired' ? smallest() : lead()
    const lines = [...BLOCKERS[key]]
    if (t) lines.push(`${key === 'tired' || key === 'big' ? 'Smallest step' : 'First up'}: “${t.t.text}”${t.why[0] ? ` (${t.why[0]})` : ''}.`)
    say(lines, t ? [['Start 15 minutes', () => go('Start 15 minutes', () => { onStartFocus?.(t.t.id); onClose?.() })], ['Plan it for later', () => go('Plan it for later', () => propose([{ title: t.t.text, taskId: t.t.id, time: minToTime(nextFree(slot(), 25)), dur: 25 }], ['Here is the block. Move it wherever it fits your day.']))], ['Show me a different one', () => go('Show me a different one', () => { const r = live.current.ranked; const o = r[1 + Math.floor(Math.random() * Math.max(1, Math.min(3, r.length - 1)))] || r[0]; ctx.current.alt = o; say([`How about “${o.t.text}”?`], [['Start it', () => go('Start it', () => { onStartFocus?.(o.t.id); onClose?.() })], ['Back', () => go('Back', backOnTrack)]]) })]] : [['Open Tasks', () => go('Open Tasks', () => { onGo?.('tasks'); onClose?.() })], ['Thanks', () => go('Thanks', bye)]])
  }
  const overwhelmed = () => {
    const r = live.current.ranked.slice(0, 3)
    say(['Okay. Let us make the pile smaller. Breathe out slowly first.', r.length ? 'If you could finish only one of these today, which would feel best?' : 'You have nothing open, so the pile is smaller than it feels.'],
      r.length ? [...r.map(x => [x.t.text.length > 34 ? `${x.t.text.slice(0, 32)}…` : x.t.text, () => go(x.t.text.slice(0, 40), () => oneThing(x))]), ['None of these', () => go('None of these', () => say(['Then forget the list for a minute. Stand up, drink water, and look out a window for one minute. I will be here.'], [['Okay, I am back', () => go('Okay, I am back', menu)]]))]] : [['Back', () => go('Back', menu)]])
  }
  const oneThing = x => say([`Good choice. Now the first two minutes of “${x.t.text}”: open it, and write down the very first thing you would do.`, 'You do not have to finish. You only have to start. That is all.'], [['Start focus', () => go('Start focus', () => { onStartFocus?.(x.t.id); onClose?.() })], ['Plan 25 minutes', () => go('Plan 25 minutes', () => propose([{ title: x.t.text, taskId: x.t.id, time: minToTime(nextFree(slot(), 25)), dur: 25 }], ['Here is the block. One thing is enough for today.']))]])

  const dayWord = k => k === todayKey() ? 'today' : k === tomorrowKey() ? 'tomorrow' : new Date(`${k}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
  const planTime = () => { const k = ctx.current.dayKey || todayKey(); say([k === todayKey() ? 'Let us plan it. How much time do you realistically have?' : `Let us plan ${dayWord(k)}. How much time do you want to give it?`], [['About an hour', 60], ['A few hours', 180], ['Most of the day', 360], ['All day', 480]].map(([l, mins]) => [l, () => go(l, () => { ctx.current.mins = mins; planEnergy() })])) }
  const planDay = () => {
    if (new Date().getHours() >= 17) return say(['It is getting late. Which day should I plan?'], [['Tomorrow', tomorrowKey()], ['The rest of today', todayKey()]].map(([l, k]) => [l, () => go(l, () => { ctx.current.dayKey = k; planTime() })]))
    ctx.current.dayKey = todayKey(); planTime()
  }
  const planTomorrow = () => { ctx.current.dayKey = tomorrowKey(); planTime() }
  const planEnergy = () => say(['And how is your energy?'], [['Low', 1], ['Okay', 2], ['High', 3]].map(([l, e]) => [l, () => go(l, () => buildPlan(e))]))
  const buildPlan = energy => {
    const { ranked: r, dueCards: cards } = live.current; const mins = ctx.current.mins || 60
    const day = ctx.current.dayKey || todayKey(); const onToday = day === todayKey()
    const startAt = onToday ? Math.max(slot(), (live.current.dayStart || 8) * 60) : (live.current.dayStart || 8) * 60
    const dayEnd = 22 * 60; const span = Math.max(30, Math.min(mins, dayEnd - startAt))
    // How many tasks make sense: a couple per few hours, fewer when energy is low. Never "everything".
    const per = energy === 1 ? 130 : energy === 2 ? 100 : 80
    const n = Math.max(1, Math.min(6, Math.round(span / per), r.length))
    // Most important first; with low energy, pick the easier ones out of the top few.
    const pool = r.slice(0, Math.max(n, Math.min(r.length, n * 2)))
    const chosen = (energy === 1 ? [...pool].sort((x, y) => x.short - y.short).slice(0, n) : pool.slice(0, n))
    const blocks = []
    const slotLen = span / Math.max(1, n + (cards > 0 && span >= 180 ? 1 : 0))
    const hard = energy === 3 ? 50 : energy === 2 ? 40 : 25
    const len = Math.max(hard, Math.min(90, Math.round((slotLen * 0.6) / 5) * 5))
    const meals = (t, dur) => { if (span < 240) return t; if (t < 13 * 60 && t + dur > 12 * 60) t = 13 * 60; if (span >= 360 && t < 19 * 60 && t + dur > 18 * 60) t = 19 * 60; return t }
    const items = []
    if (cards > 0 && span >= 180) items.push({ title: `Review ${cards} flashcards`, dur: Math.min(15, Math.max(10, Math.round(len / 3 / 5) * 5)), early: true })
    chosen.forEach(x => items.push({ title: x.t.text, taskId: x.t.id, dur: Math.min(len, Math.max(15, Math.round((slotLen - 10) / 5) * 5)), why: x.why[0] }))
    items.forEach((it, i) => {
      // each item gets its own part of the day: block i starts near the start of slot i, nudged out of meals and busy times
      let t = Math.ceil((startAt + i * slotLen) / 5) * 5
      t = meals(t, it.dur); t = freeFor(day, blocks, it.dur, t); t = meals(t, it.dur); t = freeFor(day, blocks, it.dur, t)
      if (t + it.dur > dayEnd) return
      blocks.push({ title: it.title, taskId: it.taskId, date: day, time: minToTime(t), dur: it.dur, why: it.why })
    })
    if (!blocks.length && cards > 0) blocks.push({ title: `Review ${cards} flashcards`, date: day, time: minToTime(freeFor(day, [], 15, startAt)), dur: 15 })
    if (!blocks.length) return say(['There is nothing open to plan. Add a task or two and ask me again.'], [['Open Tasks', () => go('Open Tasks', () => { onGo?.('tasks'); onClose?.() })], ['Back', () => go('Back', menu)]])
    const tip = energy === 1 ? 'Few and short, with room to breathe, because your energy is low. The easier ones come first.' : energy === 3 ? 'I picked the most important ones and spread them out, so you are not grinding all day.' : 'A steady rhythm: a few focused blocks with real gaps between them.'
    const more = r.length - chosen.length
    propose(blocks, [tip, `Here is a draft for ${dayWord(day)}, spread through the time you gave me and built around what is already on your calendar.${more > 0 ? ` I left ${more} other ${more === 1 ? 'task' : 'tasks'} out on purpose. You can add them from your task list in the draft.` : ''}`], [['Make it shorter', () => go('Make it shorter', () => { ctx.current.mins = Math.max(30, mins - 60); buildPlan(Math.max(1, energy - 1)) })]])
  }
  const myPlan = () => {
    const list = planToday(); const nowM = new Date().getHours() * 60 + new Date().getMinutes()
    if (!list.length) return say(['Your Peach plan is clear today.', 'Want me to build something around your day, or add one thing?'], [['Plan my day', () => go('Plan my day', planDay)], ['Add something', () => go('Add something', addPrompt)], ['Back', () => go('Back', menu)]])
    const doneN = list.filter(x => x.done).length; const next = list.find(x => !x.done && x.time && toM(x.time) + (x.dur || 0) > nowM)
    const lines = list.map(x => `${x.time ? fmt12(x.time) : 'Anytime'}  ${x.title}${x.done ? '  ✓' : ''}`)
    say([`${list.length} ${list.length === 1 ? 'thing' : 'things'} on your plan today, ${doneN} done.`, { text: 'Today so far:', list: lines }, next ? `Up next: ${next.title} at ${fmt12(next.time)}.` : 'Nothing else is timed for the rest of today.'], [
      ...(next ? [['Mark it done', () => go('Mark it done', () => { if (next.taskId) { const tk = (live.current.tasksNow || []).find(t => String(t.id) === String(next.taskId)); if (tk && !tk.completed) onToggleTask?.(tk) } setPlan(cur => { const c = { items: [], done: {}, skips: {}, ...cur }; const d = { ...(c.done || {}) }; d[todayKey()] = [...new Set([...(d[todayKey()] || []), next.key])]; return { ...c, done: d } }); say(['Nice. Ticked off.'], [['What is next?', () => go('What is next?', myPlan)], ['Thanks', () => go('Thanks', bye)]]) })]] : []),
      ['Move the rest to tomorrow', () => go('Move the rest to tomorrow', moveRest)],
      ['Add something', () => go('Add something', addPrompt)], ['Open Peach plan', () => go('Open Peach plan', () => { onOpenPlan?.(); onClose?.() })],
    ])
  }
  const moveRest = () => {
    const today = todayKey(); const tm = tomorrowKey(); const p = live.current.plan || {}; const dn = (p.done || {})[today] || []; let n = 0
    const items = (p.items || []).map(i => { if (i.date === today && (!i.repeat || i.repeat === 'none') && !dn.includes(`p:${i.id}`)) { n++; return { ...i, date: tm } } return i })
    if (n) setPlan({ items: [], done: {}, skips: {}, ...p, items })
    say([n ? `Moved ${n} unfinished ${n === 1 ? 'item' : 'items'} to tomorrow. Today is lighter now. Calendar events stay where they are.` : 'There is nothing unfinished of yours to move. Repeating items and calendar events stay put.'], [['Thanks', () => go('Thanks', bye)], ['Back', () => go('Back', menu)]])
  }
  const addPrompt = () => { ctx.current.awaitAdd = true; say(['Type whatever you want to add, as many things as you like: “tomorrow morning: take vitamins, shower, breakfast” or “gym 5pm 1h, read chapter 4 3pm”. I will guess times and lengths for anything without them, and show you a draft to drag around before it goes on your Peach plan.'], [['Never mind', () => go('Never mind', () => { ctx.current.awaitAdd = false; menu() })]]) }
  // Typed lists: "tomorrow morning: take vitamins, shower, breakfast". Times and lengths are assumed unless you give them.
  const addFromText = v => {
    const prevMsg = [...live.current.msgs].reverse().find(x => x.draft?.state === 'open'); const prev = prevMsg ? prevMsg.draft.blocks.filter(b => b.title.trim()) : []
    let src = String(v).trim().replace(/^(?:please\s+)?(?:add|put|plan|schedule|remind me to|block out)\s+/i, '').replace(/\s+(?:to|on|in|into)\s+(?:my\s+)?(?:peach\s+|day\s+)?(?:plan|calendar)\s*$/i, '')
    const lower = src.toLowerCase(); const today = todayKey()
    const dayW = (lower.match(/\b(tomorrow|tmrw|today|tonight)\b/) || [])[1]
    const period = (lower.match(/\b(?:this\s+)?(morning|afternoon|evening|night|tonight)\b/) || [])[1]
    // No day named: stay on the day of the draft you are adding to otherwise today.
    const base = dayW === 'tomorrow' || dayW === 'tmrw' ? tomorrowKey() : dayW ? today : (prev[0]?.date || today)
    src = src.replace(/\b(?:for|in|during|on)\s+(?:the\s+|my\s+)?(?:tomorrow\s+|this\s+)?(?:morning|afternoon|evening|night)\b/gi, ' ').replace(/\b(?:this\s+)?(?:tomorrow|tmrw|today|tonight|morning|afternoon|evening)\b/gi, ' ').replace(/^[\s:,\-–]+|[\s:]+$/g, '').replace(/\s{2,}/g, ' ')
    const parts = splitItems(src).slice(0, 12)
    const blocks = []; let timed = 0; let assumed = 0
    const key = period === 'tonight' ? 'night' : period
    let anchor = key ? PERIOD_AT[key] : null
    if (anchor && key === 'morning') anchor = Math.min(anchor, (live.current.dayStart || 8) * 60)
    let cursor = anchor ?? (base === today ? slot() : (live.current.dayStart || 8) * 60)
    if (base === today) cursor = Math.max(cursor, slot())
    for (const part of parts) {
      const p = parseEntry(part.replace(/\bfor\s+(\d+(?:\.\d+)?)\s*(hours?|hrs?|h)\b/i, '$1h').replace(/\bfor\s+(\d+)\s*(minutes?|mins?|m)\b/i, '$1m'), base)
      if (!p.title) continue
      const title = p.title.charAt(0).toUpperCase() + p.title.slice(1)
      const h = habit(p.title); const dur = p.dur || h.dur; const date = p.date || base
      let t
      if (p.time) { timed++; t = toM(p.time) } else { assumed++; t = cursor; if (h.at && h.at > t) t = h.at; t = freeFor(date, [...prev, ...blocks], dur, t) }
      t = Math.min(23 * 60, t); cursor = t + dur + 5
      blocks.push({ title, time: minToTime(t), dur, date, repeat: p.repeat })
    }
    if (!blocks.length) return say(['I could not find anything to add in that. Try “vitamins, shower, breakfast” or “gym 5pm 1h”.'], [['Back', () => go('Back', menu)]])
    const first = fmt12(blocks[0].time)
    if (prevMsg) { setMsgs(ms => ms.map(x => x.id === prevMsg.id ? { ...x, draft: { ...x.draft, state: 'replaced' } } : x)); return propose([...prev, ...blocks], [`Added ${blocks.length === 1 ? 'it' : `those ${blocks.length}`} to your draft. Here is the updated version.`], [], prevMsg.draft.track) }
    propose(blocks, [timed === blocks.length ? 'Here is what I understood. Fix anything before it goes on your plan.' : `I put ${assumed === 1 ? 'it' : 'them'} in order from ${first}${anchor ? '' : ', the next free spot'}, and guessed how long each takes. Drag, stretch or rename anything, then add it.`])
  }
  const runSeed = (k, d) => { if (k === 'plan') { if (d && d !== todayKey()) { ctx.current.dayKey = d; return planTime() } return planDay() }; if (k === 'add') return addPrompt(); return myPlan() }

  const recap = () => {
    const { ranked: r, dueCards: cards, focusToday: f } = live.current; const late = r.filter(x => x.why.includes('overdue')).length; const ans = todayAns(); const en = energyNow()
    const wins = ans.filter(x => x.kind === 'win' || (x.kind === 'text' && /finish/i.test(x.q || ''))).map(x => x.a).slice(-2)
    const lines = [`Here is where today stands. ${f ? `${f} focus ${f === 1 ? 'session' : 'sessions'} done.` : 'No focus sessions yet.'} ${r.length ? `${r.length} open ${r.length === 1 ? 'task' : 'tasks'}${late ? `, ${late} overdue` : ''}.` : 'Your task list is clear.'} ${cards ? `${cards} flashcards are due.` : 'No flashcards due.'}`]
    if (wins.length) lines.push(`You wrote down: “${wins.join('” and “')}”. That counts.`)
    if (en) lines.push(en <= 2 ? 'Energy has been low, so a short, easy win is plenty.' : en >= 4 ? 'Energy has been good, a great moment for your hardest task.' : 'Energy has been steady.')
    lines.push(f >= 2 ? 'You have put real work in today. Be proud of that.' : r.length ? 'One focused block would change how the day feels.' : 'Enjoy the clear list.')
    say(lines, [['Plan my next block', () => go('Plan my next block', planDay)], ['Study now', () => go('Study now', studyHelp)], ['Thanks', () => go('Thanks', bye)]])
  }
  const studyHelp = () => {
    const cards = live.current.dueCards
    say([cards ? `You have ${cards} ${cards === 1 ? 'flashcard' : 'flashcards'} due. A short round now keeps them from piling up.` : 'No flashcards are due right now, which is a good place to be.', pick(STUDY_TIPS)],
      [...(cards ? [['Study now', () => go('Study now', () => { onGo?.('flashcards'); onClose?.() })], ['Plan a review block', () => go('Plan a review block', () => propose([{ title: `Review ${cards} flashcards`, time: minToTime(nextFree(slot(), 15)), dur: 15 }], ['Here is a review block. Change it if you like.']))]] : [['Open Study', () => go('Open Study', () => { onGo?.('flashcards'); onClose?.() })]]),
        ['Another tip', () => go('Another tip', studyHelp)], ['Back', () => go('Back', menu)]])
  }
  const breather = () => say(BREATH, [['I feel better', () => go('I feel better', bye)], ['Plan something small', () => go('Plan something small', tinyPlan)]], 2200)
  const joke = () => say([pick(JOKES)], [['Another', () => go('Another', joke)], ['Back to it', () => go('Back to it', backOnTrack)]])
  const startFocusNow = () => { const t = lead(); if (!t) return say(['Nothing is waiting on your list. Add a task and I will help you start it.'], [['Open Tasks', () => go('Open Tasks', () => { onGo?.('tasks'); onClose?.() })]]); say([`Let us start with “${t.t.text}”${t.why[0] ? ` (${t.why[0]})` : ''}. One focused block, then a break.`], [['Start focus', () => go('Start focus', () => { onStartFocus?.(t.t.id); onClose?.() })], ['Pick another', () => go('Pick another', tinyPlan)]]) }
  const bye = () => say([pick(['You are doing better than you think.', 'I am here whenever you want to talk.', 'Go gently. You have got this.', 'Rest counts too. See you soon.'])], [['Talk about something else', () => go('Talk about something else', menu)]])

  // ---- free text: listens for a few words
  const send = e => {
    e?.preventDefault(); const v = text.trim(); if (!v) return; setText(''); user(v)
    if (ctx.current.awaitAdd) { ctx.current.awaitAdd = false; return addFromText(v) }
    const am = v.match(ADD_RE); if (am && !/^(my|the|a|an)\s+(day|plan|week)\b/i.test(am[1])) return addFromText(am[1])
    const openDraft = live.current.msgs.some(x => x.draft?.state === 'open')
    const items = splitItems(v); if (!v.includes('?') && !FEEL_RE.test(v) && (items.length >= 2 || (openDraft && v.split(/\s+/).length <= 10))) return addFromText(v)
    const k = route(v)
    const map = { greet: () => menu(false), tired: () => feeling('tired'), sad: () => feeling('sad'), stress: overwhelmed, behind: backOnTrack, unmotivated: () => feeling('unmotivated'), plan: planDay, recap, study: studyHelp, breathe: breather, joke, thanks: bye, focus: startFocusNow, myplan: myPlan, plantomorrow: planTomorrow }
    if (map[k]) return map[k]()
    if (!v.includes('?') && v.split(/\s+/).length <= 8 && !FEEL_RE.test(v)) return say([`Do you want me to add “${v}” to your Peach plan?`], [['Yes, draft it', () => go('Yes, draft it', () => addFromText(v))], ['No thanks', () => go('No thanks', menu)]])
        say(['I did not quite catch that, and that is okay. I listen for things like tired, stressed, behind, plan, study, focus, “what is next” or “add gym 5pm”.', 'Or pick something that fits right now:'], staged())
  }

  useEffect(() => {
    if (!open) return
    const fresh = seed && seed.n !== seeded.current
    if (fresh) seeded.current = seed.n
    if (!started.current) { started.current = true; if (fresh) runSeed(seed.k, seed.d); else menu(true) } else if (fresh) runSeed(seed.k, seed.d)
  }, [open, seed]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!open) return; const k = e => { if (e.key === 'Escape') onClose?.() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [open, onClose])
  if (!open) return null
  const upd = (id, fn) => setMsgs(ms => ms.map(x => x.id === id ? { ...x, draft: fn(x.draft) } : x))
  const clash = (b, d) => {
    const date = b.date || todayKey(); const s0 = toM(b.time); const e0 = s0 + Math.max(b.dur || 0, 15)
    const hit = [...spans(date), ...d.blocks.filter(o => o.id !== b.id && o.title.trim() && (o.date || todayKey()) === date).map(o => [toM(o.time), toM(o.time) + Math.max(o.dur || 0, 15), o.title])].find(([st, en]) => s0 < en && st < e0)
    return hit ? hit[2] : ''
  }
  const DUR = [5, 10, 15, 20, 25, 30, 45, 60, 90, 120]
  const durLabel = v => v >= 60 ? `${Math.floor(v / 60)}h${v % 60 ? ` ${v % 60}m` : ''}` : `${v} min`
  const freeFor = (date, blocks, dur, from) => {
    const base = (live.current.dayStart || 8) * 60; let t = Math.ceil((from ?? (date === todayKey() ? Math.max(slot(), base) : base)) / 5) * 5
    const taken = [...spans(date), ...blocks.filter(b => b.title.trim() && (b.date || todayKey()) === date).map(b => [toM(b.time), toM(b.time) + Math.max(b.dur || 0, 15)])].sort((p, q) => p[0] - q[0])
    for (const [st, en] of taken) { if (t + dur + 5 <= st) break; if (t < en) t = Math.ceil((en + 5) / 5) * 5 }
    return Math.min(t, 23 * 60)
  }
  // The middle of the biggest free stretch of the day, so extra tasks are spread out instead of stacked.
  const bestGap = (date, blocks, dur) => {
    const base = (live.current.dayStart || 8) * 60; const from = date === todayKey() ? Math.max(slot(), base) : base; const to = 21 * 60 + 30
    const taken = [...spans(date), ...blocks.filter(b => b.title.trim() && (b.date || todayKey()) === date).map(b => [toM(b.time), toM(b.time) + Math.max(b.dur || 0, 15)])].sort((p, q) => p[0] - q[0])
    let cur = from; let best = null
    const eat = (e) => { if (e - cur >= dur + 10 && (!best || e - cur > best[1] - best[0])) best = [cur, e] }
    for (const [st, en] of taken) { if (st > cur) eat(Math.min(st, to)); cur = Math.max(cur, en) }
    if (to > cur) eat(to)
    if (!best) return null
    return Math.ceil((best[0] + Math.floor((best[1] - best[0] - dur) / 2)) / 5) * 5
  }
  const draftCard = m => {
    const d = m.draft; const isOpen = d.state === 'open'
    const dk = d.blocks[0]?.date || todayKey(); const total = d.blocks.reduce((n, b) => n + (b.title.trim() ? b.dur : 0), 0)
    const setBlock = (id, pt) => upd(m.id, x => ({ ...x, blocks: x.blocks.map(o => o.id === id ? { ...o, ...pt } : o) }))
    const setDay = k => upd(m.id, x => ({ ...x, blocks: x.blocks.map(o => ({ ...o, date: k })) }))
    return (
      <div className={`pc-draft ${d.state}`}>
        <div className="pc-dhead">
          <div><strong>{isOpen ? 'Draft plan' : d.state === 'added' ? 'Added to your Peach plan' : d.state === 'replaced' ? 'Replaced by the updated draft below' : 'Not added'}</strong><small>{dayWord(dk)}{total ? ` · ${durLabel(total)} planned` : ''}</small></div>
          {isOpen && <div className="pc-dseg" role="radiogroup" aria-label="Day">{[[todayKey(), 'Today'], [tomorrowKey(), 'Tomorrow']].map(([k, l]) => <button type="button" role="radio" aria-checked={dk === k} key={k} className={dk === k ? 'on' : ''} onClick={() => setDay(k)}>{l}</button>)}</div>}
        </div>
        {d.state === 'replaced' ? null : isOpen ? (() => {
          const ok = d.blocks.filter(o => o.title.trim())
          const busy = spans(dk)
          const lo = Math.floor(Math.min(dayStart * 60, ...ok.map(o => toM(o.time))) / 60) * 60
          const hi = Math.min(24 * 60, Math.ceil(Math.max(22 * 60, ...ok.map(o => toM(o.time) + (o.dur || 30))) / 60) * 60)
          const merged = []; busy.map(x => [Math.max(lo, x[0]), Math.min(hi, x[1])]).filter(x => x[1] > x[0]).sort((p, q) => p[0] - q[0]).forEach(x => { const l = merged[merged.length - 1]; if (l && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else merged.push([...x]) })
          const free = Math.max(0, hi - lo - merged.reduce((n, x) => n + (x[1] - x[0]), 0)); const tight = total > free
          const cur = d.blocks.find(o => o.id === sel)
          const used = new Set(d.blocks.map(o => o.taskId).filter(Boolean)); const avail = ranked.filter(x => !used.has(x.t.id))
          const addTask = x => { const id = uid(); upd(m.id, dd => ({ ...dd, blocks: [...dd.blocks, { id, title: x.t.text, taskId: x.t.id, date: dk, time: minToTime(bestGap(dk, dd.blocks, 30) ?? freeFor(dk, dd.blocks, 30)), dur: 30, why: x.why[0] }] })); setSel(id) }
          const fillDay = () => upd(m.id, dd => { const bl = [...dd.blocks]; const u = new Set(bl.map(o => o.taskId).filter(Boolean)); let added = 0; for (const x of ranked) { if (added >= 2) break; if (u.has(x.t.id)) continue; const t = bestGap(dk, bl, 40); if (t == null) break; bl.push({ id: uid(), title: x.t.text, taskId: x.t.id, date: dk, time: minToTime(t), dur: 40, why: x.why[0] }); added++ } return { ...dd, blocks: bl } })
          return <>
            <div className="pc-dsum"><span className={tight ? 'warn' : ''}>{durLabel(total)} planned · about {durLabel(free)} free</span><button type="button" className="pc-dfill" disabled={!avail.length} onClick={fillDay} title="Add two more of your tasks, placed in the biggest free gaps">Add a couple more</button></div>
            <DraftTimeline blocks={d.blocks} busy={busy} lo={lo} hi={hi} sel={sel} onSel={setSel} onChange={setBlock} onRemove={id => { upd(m.id, x => ({ ...x, blocks: x.blocks.filter(o => o.id !== id) })); setSel(null) }} fmt12={fmt12} minToTime={minToTime} toM={toM} clashOf={b => clash(b, d)} />
            {cur ? <div className="pc-dedit">
              <input className="pc-dtitle" value={cur.title} maxLength={120} placeholder="Name this block" aria-label="Block name" onChange={e => setBlock(cur.id, { title: e.target.value })} />
              <TimeSelect label="Start" value={cur.time} onChange={t => setBlock(cur.id, { time: t })} />
              <Select className="pc-dsel" value={cur.dur} aria-label="Length" onChange={e => setBlock(cur.id, { dur: Number(e.target.value) })}>{[...new Set([...DUR, cur.dur])].sort((p, q) => p - q).map(v => <option key={v} value={v}>{durLabel(v)}</option>)}</Select>
              <button type="button" className="pc-dx" aria-label="Remove this block" title="Remove" onClick={() => { upd(m.id, x => ({ ...x, blocks: x.blocks.filter(o => o.id !== cur.id) })); setSel(null) }}><Glyph name="trash" size={15} /></button>
              {clash(cur, d) && <span className="pc-dwarn">Overlaps {clash(cur, d).slice(0, 22)}</span>}
            </div> : <p className="pc-dhint">Drag a block to move it. Drag its bottom edge to make it longer or shorter. Tap one to rename it.</p>}
            <div className="pc-pick">
              <button type="button" className="pc-pick-t" aria-expanded={pickOpen} onClick={() => setPickOpen(v => !v)}><Glyph name="list" size={15} /> Add from your tasks <em>{avail.length}</em><Glyph name={pickOpen ? 'chevup' : 'chevdown'} size={14} /></button>
              {pickOpen && (avail.length ? <ul className="pc-pick-l">{avail.map(x => <li key={x.t.id}><span><b>{x.t.text}</b>{x.why[0] && <small>{x.why[0]}</small>}</span><button type="button" aria-label={`Add ${x.t.text}`} onClick={() => addTask(x)}><Glyph name="plus" size={15} /></button></li>)}</ul> : <p className="pc-dhint">Every open task is already in this draft.</p>)}
            </div>
          </>
        })() : <ul className="pc-dro">{[...d.blocks].filter(o => o.title.trim()).sort((p, q) => toM(p.time) - toM(q.time)).map(o => <li key={o.id}><span>{fmt12(o.time)}</span>{o.title}<em>{durLabel(o.dur)}</em></li>)}</ul>}
        {isOpen && onCreateTask && d.blocks.some(b => !b.taskId) && <label className="pc-dtrack"><input type="checkbox" checked={!!d.asTasks} onChange={() => upd(m.id, x => ({ ...x, asTasks: !x.asTasks }))} />Also add them to my Tasks</label>}
        {isOpen && d.blocks.length >= 2 && <label className="pc-dtrack"><input type="checkbox" checked={!!d.track} onChange={() => upd(m.id, x => ({ ...x, track: !x.track }))} />Also track it as a progress bar</label>}
        {isOpen && <button type="button" className="pc-dadd" onClick={() => { const id = uid(); upd(m.id, x => ({ ...x, blocks: [...x.blocks, { id, title: 'New block', time: minToTime(freeFor(dk, x.blocks, 30)), dur: 30, date: dk }] })); setSel(id) }}>+ Add your own block</button>}
      </div>
    )
  }
  const reset = () => { clearTimers(); setMsgs([]); setChoices([]); started.current = true; ctx.current = {}; menu(true) }
  return (
    <aside className="pc" role="dialog" aria-label="Peach chat">
      <header className="pc-head"><span className="pc-av"><PeachMark className="peach-mark-svg" /></span><div><strong>Peach</strong><small>A gentle study buddy. Not AI.</small></div><button type="button" className="quiet-button" onClick={reset}>Restart</button><button type="button" className="pc-x" aria-label="Close chat" onClick={onClose}>×</button></header>
      <div className="pc-body" ref={scroller}>
        {msgs.map(m => <div key={m.id} className={`pc-msg ${m.from === 'me' ? 'me' : 'peach'} ${m.draft ? 'wide' : ''}`}>{m.text}{m.list && <ul>{m.list.map((x, i) => <li key={i}>{x}</li>)}</ul>}{m.draft && draftCard(m)}</div>)}
        {typing && <div className="pc-msg peach pc-typing" aria-label="Peach is typing"><i /><i /><i /></div>}
        {choices.length > 0 && (() => {
        const btn = ([label, fn]) => <button type="button" key={label} onClick={() => (typeof fn === 'function' ? fn() : null)}>{label}</button>
        const groups = [['Feel better', ['Encourage me', 'I feel overwhelmed', 'A one-minute breather']], ['Plan', ['Plan my day', 'My Peach plan', 'Add to my plan']], ['Focus and study', ['Get me back on track', 'Study help', 'How am I doing?']]]
        const labels = choices.map(c => c[0])
        if (!groups.flatMap(g => g[1]).every(l => labels.includes(l))) return <div className="pc-choices">{choices.map(btn)}</div>
        return <div className="pc-choices grouped">{groups.map(([h, ls]) => <div className="pc-group" key={h}><small>{h}</small><div className="pc-group-btns">{ls.map(l => btn(choices.find(c => c[0] === l)))}</div></div>)}{choices.filter(c => !groups.some(g => g[1].includes(c[0]))).map(btn)}</div>
      })()}
      </div>
      <form className="pc-form" onSubmit={send}><input value={text} onChange={e => setText(e.target.value)} placeholder="Type things to add (“morning: vitamins, shower, breakfast”) or ask for help…" aria-label="Message Peach" /><button type="submit" className="primary-button" aria-label="Send" disabled={!text.trim()}><Glyph name="arrow" size={16} /></button></form>
    </aside>
  )
}
