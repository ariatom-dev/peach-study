// Smart messages: notices built from what is really going on (exams, streaks, overdue pile-ups, busy days, recaps),
// not just a random kind word. Pure functions. App.jsx gathers the facts (ctx) and calls these.
// Every line comes in three styles (calm / playful / coach) and the engine remembers what it said recently so it does not repeat itself.
import { getPrefs } from './notify.js'

const SEEN = 'ip-smart-seen'
const readSeen = () => { try { return JSON.parse(window.localStorage.getItem(SEEN)) || {} } catch { return {} } }
const mark = key => { try { const s = readSeen(); s[key] = Date.now(); const keys = Object.keys(s); if (keys.length > 160) keys.sort((a, b) => s[a] - s[b]).slice(0, keys.length - 120).forEach(k => delete s[k]); window.localStorage.setItem(SEEN, JSON.stringify(s)) } catch { /* optional */ } }
const recent = (key, days) => { const t = readSeen()[key]; return !!t && Date.now() - t < days * 864e5 }

const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''))
const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
// pick a line for the current style that has not been used lately; the style's own lines come first, calm lines fill in
function say(variants, vars = {}) {
  const tone = getPrefs().tone || 'calm'
  const own = variants[tone] || []; const pool = own.length >= 2 ? own : [...own, ...(variants.calm || [])]
  const fresh = pool.filter(l => !recent(`line:${hash(l)}`, 12))
  const list = fresh.length ? fresh : pool
  const line = list[Math.floor(Math.random() * list.length)]
  mark(`line:${hash(line)}`)
  return fill(line, vars)
}
const fmt12 = t => { const [h, m] = (t || '00:00').split(':').map(Number); return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}` }
const toMin = t => { const [h, m] = (t || '00:00').split(':').map(Number); return h * 60 + (m || 0) }
const whenWord = d => (d <= 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`)
const EXAM_RE = /\b(exam|test|quiz|midterm|final|finals|presentation|deadline|due)\b/i
export const isExam = e => e && (e.kind === 'exam' || EXAM_RE.test(e.title || ''))

// ctx = { now, name, dk, open, late, dueToday, dueTitle, cardsDue, streak, studiedToday, focusToday, focusLog, studyDays, events, tomorrowKey, lastActiveDays }
const nextExam = ctx => {
  const out = ctx.events.filter(e => isExam(e) && e.date >= ctx.dk).map(e => ({ e, d: Math.round((new Date(`${e.date}T12:00:00`) - new Date(`${ctx.dk}T12:00:00`)) / 864e5) })).filter(x => x.d <= 7).sort((a, b) => a.d - b.d)
  return out[0] || null
}
const MILESTONES = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365]
const FOCUS_MILESTONES = [10, 25, 50, 100, 250, 500, 1000]
const pickBest = list => list.filter(Boolean).sort((a, b) => b.w - a.w)[0] || null

export function smartMorning(ctx) {
  const name = ctx.name ? `, ${ctx.name}` : ''; const v = { name: ctx.name, n: ctx.open.length, late: ctx.late, due: ctx.dueToday, cards: ctx.cardsDue }
  const c = []
  const ex = nextExam(ctx)
  if (ex && !recent(`exam:${ex.e.id}:${ex.d}`, 0.8)) {
    const facts = [ctx.cardsDue ? `${plural(ctx.cardsDue, 'card')} ready to review` : '', ctx.open.length ? `${plural(ctx.open.length, 'task')} open` : ''].filter(Boolean).join(' · ')
    c.push({ w: ex.d <= 2 ? 95 : 80, key: `exam:${ex.e.id}:${ex.d}`, type: 'exam', priority: ex.d <= 2 ? 'high' : 'normal',
      title: ex.d <= 0 ? `${ex.e.title} is today${name}` : `${ex.e.title} ${whenWord(ex.d)}`,
      body: say({
        calm: [ex.d <= 1 ? 'A calm, steady review beats panic. Pick the topics that feel shakiest.' : 'You have time. A little each day is enough to feel ready.', 'Short sessions spread over the days beat one long night.'],
        playful: ['The exam is coming. The good news: so is your preparation.', 'Future you is going to be thrilled about today’s review.'],
        coach: ex.d <= 1 ? ['Final stretch. Weak topics first, then sleep.', 'Light review, early night, clear head.'] : ['Set today’s study block now. Weak topics first.', 'Work backwards from the date. Today’s block goes in the calendar.'],
      }) + (facts ? ` ${facts}.` : ''),
      action: ctx.cardsDue ? { label: 'Review cards', page: 'flashcards' } : { label: 'Plan study time', page: 'calendar' } })
  }
  if (ctx.lastActiveDays >= 3 && !recent('comeback', 2)) c.push({ w: 85, key: 'comeback', type: 'nudge', priority: 'normal',
    title: say({ calm: [`Welcome back${name}`, `Good to see you${name}`], playful: [`Look who is back${name}`, `The cards missed you${name}`], coach: [`Back in the game${name}`, `Restart now${name}`] }),
    body: say({ calm: ['No catching up needed. One small task and you are moving again.', 'Pick the tiniest thing on the list and begin there.'], playful: ['Plot twist: you are here. Start with something tiny.'], coach: ['Missed days do not count. The next block does.'] }) + (ctx.open.length ? ` ${plural(ctx.open.length, 'task')} waiting.` : ''),
    action: ctx.open.length ? { label: 'See tasks', page: 'tasks' } : { label: 'Start focus', page: 'focus' } })
  if (ctx.late >= 3 && !recent('overdue', 2)) c.push({ w: 70, key: 'overdue', type: 'tasks', priority: 'normal',
    title: `${plural(ctx.late, 'task is', 'tasks are')} overdue`,
    body: say({ calm: ['Choose the smallest one and finish it first. The rest feels lighter after.', 'Not all of them need today. Pick one, move the others.'], playful: ['The pile is not a monster. Feed it one small task.'], coach: ['Smallest first. Clear one in ten minutes, then decide on the rest.', 'Reschedule what can wait. Finish what cannot.'] }),
    action: { label: 'Sort them out', page: 'tasks' } })
  if (MILESTONES.includes(ctx.streak) && !recent(`streakM:${ctx.streak}`, 30)) c.push({ w: 75, key: `streakM:${ctx.streak}`, type: 'streak', priority: 'normal',
    title: `${ctx.streak}-day study streak`,
    body: say({ calm: ['Quiet consistency. That is how learning really sticks.', 'Day after day, it adds up. Well done.'], playful: ['Your streak is now officially a lifestyle.', 'Streak status: glowing.'], coach: ['That is discipline. Do not break the chain today.', 'Consistency is the skill. Keep stacking days.'] }),
    action: { label: 'Keep it going', page: 'flashcards' } })
  const total = Object.values(ctx.focusLog).reduce((a, b) => a + b, 0); const crossed = FOCUS_MILESTONES.filter(m => total >= m)
  const top = crossed[crossed.length - 1]
  if (top && !recent(`focusM:${top}`, 3650)) { crossed.forEach(m => mark(`focusM:${m}`)); c.push({ w: 65, key: `focusM:${top}`, type: 'streak', priority: 'soft', title: `${top} focus sessions`, body: say({ calm: [`That is ${plural(top, 'session')} of real attention. Be proud of that.`], playful: [`${top} sessions. Your attention span has a trophy shelf now.`], coach: [`${top} sessions logged. That is reps. Keep going.`] }), action: { label: 'Start a session', page: 'focus' } }) }
  const todayEv = ctx.events.filter(e => e.date === ctx.dk && e.time).sort((a, b) => toMin(a.time) - toMin(b.time))
  if (todayEv.length >= 4 && !recent('busy', 1)) c.push({ w: 60, key: 'busy', type: 'plan', priority: 'normal', title: `Busy day: ${plural(todayEv.length, 'event')}`,
    body: say({ calm: [`First is ${todayEv[0].title} at ${fmt12(todayEv[0].time)}. Keep one short focus block for yourself.`], playful: [`${todayEv[0].title} kicks things off at ${fmt12(todayEv[0].time)}. Hydrate accordingly.`], coach: [`First up: ${todayEv[0].title}, ${fmt12(todayEv[0].time)}. Protect one 25-minute block.`] }), action: { label: 'Open calendar', page: 'calendar' } })
  else if (todayEv.length >= 1 && !recent('window', 1)) {
    let best = null; const day = [{ s: 8 * 60, e: 8 * 60 }, ...todayEv.map(e => ({ s: toMin(e.time), e: toMin(e.time) + (Number(e.duration) || 60) })), { s: 21 * 60, e: 21 * 60 }]
    for (let i = 0; i < day.length - 1; i++) { const gap = day[i + 1].s - day[i].e; if (gap >= 60 && (!best || gap > best.gap)) best = { gap, from: day[i].e } }
    if (best) c.push({ w: 52, key: 'window', type: 'plan', priority: 'soft', title: 'You have a free window today',
      body: `${fmt12(`${String(Math.floor(best.from / 60)).padStart(2, '0')}:${String(best.from % 60).padStart(2, '0')}`)} for about ${best.gap >= 120 ? `${Math.round(best.gap / 60)} hours` : `${best.gap} minutes`}. ${say({ calm: ['A good spot for one calm focus session.'], playful: ['Prime real estate for a focus block.'], coach: ['Book it now: one focus block.'] })}`, action: { label: 'Start focus', page: 'focus' } })
  }
  if (!todayEv.length && ctx.dueToday <= 2 && ctx.late === 0 && ctx.open.length && !recent('light', 1)) c.push({ w: 40, key: 'light', type: 'plan', priority: 'soft', title: 'A light day',
    body: say({ calm: [`Not much is scheduled. A good chance to get ahead on “${ctx.open[0].text}”.`], playful: [`Open calendar, open mind. Maybe tackle “${ctx.open[0].text}”?`], coach: [`Light day means a head start. Begin “${ctx.open[0].text}”.`] }), action: { label: 'Start focus', page: 'focus' } })
  if (ctx.dueToday >= 1 && ctx.dueTitle && !recent('onething', 1)) c.push({ w: 50, key: 'onething', type: 'tasks', priority: 'normal', title: say({ calm: ['Your one thing today'], playful: ['Mission of the day'], coach: ['Priority one'] }),
    body: `“${ctx.dueTitle}”${ctx.dueToday > 1 ? ` and ${plural(ctx.dueToday - 1, 'other')} due` : ' is due'}. ${say({ calm: ['Start with ten minutes.'], playful: ['Ten minutes. That is the whole ask.'], coach: ['Ten minutes, phone away. Go.'] })}`, action: { label: 'Start focus', page: 'focus' } })
  const best = pickBest(c); if (best) mark(best.key); return best
}

export function smartEvening(ctx) {
  const name = ctx.name ? `, ${ctx.name}` : ''; const c = []
  const active = ctx.studiedToday || ctx.focusToday > 0
  if (ctx.streak >= 2 && !active && !recent('streakRisk', 1)) c.push({ w: 90, key: 'streakRisk', type: 'streak', priority: 'high', title: `Keep your ${ctx.streak}-day streak${name}`,
    body: say({ calm: ['Five calm minutes of cards is enough to keep it going.', 'A tiny session now, then rest. That is all it takes.'], playful: ['Your streak is looking at you nervously. Five minutes?'], coach: ['Do not break the chain. Five minutes, then done.'] }), action: ctx.cardsDue ? { label: 'Review cards', page: 'flashcards' } : { label: 'Quick focus', page: 'focus' } })
  const ex = nextExam(ctx)
  if (ex && ex.d >= 1 && ex.d <= 2 && !recent(`examEve:${ex.e.id}:${ex.d}`, 0.8)) c.push({ w: 85, key: `examEve:${ex.e.id}:${ex.d}`, type: 'exam', priority: 'high', title: `${ex.e.title} ${whenWord(ex.d)}`,
    body: say({ calm: ['A light review tonight, then sleep. Rest does more than cramming.'], playful: ['Last look at the tricky stuff, then pillow time. Brains need sleep to remember.'], coach: ['Quick pass over weak spots, pack your things, sleep early.'] }), action: { label: 'Quick review', page: 'flashcards' } })
  const tom = ctx.events.filter(e => e.date === ctx.tomorrowKey && e.time).sort((a, b) => toMin(a.time) - toMin(b.time))
  if (tom.length && !recent('tomorrow', 1)) c.push({ w: 70, key: 'tomorrow', type: 'plan', priority: 'normal', title: `Tomorrow: ${plural(tom.length, 'event')}`,
    body: `${say({ calm: [`First is ${tom[0].title} at ${fmt12(tom[0].time)}.`], playful: [`${tom[0].title} opens the show at ${fmt12(tom[0].time)}.`], coach: [`Start time: ${fmt12(tom[0].time)}, ${tom[0].title}.`] })}${ctx.open.length ? ` ${plural(ctx.open.length, 'task')} still open.` : ''}`, action: { label: 'Look at tomorrow', page: 'calendar' } })
  if (ctx.focusToday >= 2 && !recent('goodday', 1)) c.push({ w: 60, key: 'goodday', type: 'motivation', priority: 'soft', title: `${plural(ctx.focusToday, 'focus session')} today`,
    body: say({ calm: ['That is a solid day of attention. Rest well.'], playful: ['Brain: well-used. Couch: waiting.'], coach: ['Strong day. Repeat tomorrow.'] }) })
  if (!active && !recent('quietday', 1)) c.push({ w: 40, key: 'quietday', type: 'evening', priority: 'soft', title: 'A quiet day, and that is okay',
    body: say({ calm: ['Nothing logged today. Write down tomorrow’s first task and let it go.'], playful: ['Zero sessions today. Tomorrow-you gets a fresh start and a snack.'], coach: ['No sessions today. Set tomorrow’s first block now.'] }), action: { label: 'Plan tomorrow', page: 'tasks' } })
  const best = pickBest(c); if (best) mark(best.key); return best
}

export function smartWeekly(ctx) {
  const dow = ctx.now.getDay(); const mon = new Date(ctx.now); mon.setDate(mon.getDate() - ((dow + 6) % 7))
  const keyOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const sum = (from, days) => { let n = 0, sd = 0; for (let i = 0; i < days; i++) { const d = new Date(from); d.setDate(d.getDate() + i); const k = keyOf(d); n += ctx.focusLog[k] || 0; if (ctx.studyDays.includes(k)) sd++ } return { n, sd } }
  if (dow === 5 || dow === 6) {
    const cur = sum(mon, 7); const prev = sum(new Date(mon.getTime() - 7 * 864e5), 7)
    if (!cur.n && !cur.sd) return null
    const diff = cur.n - prev.n; const trend = !prev.n ? '' : diff > 0 ? ` That is ${diff} more ${diff === 1 ? 'session' : 'sessions'} than last week.` : diff < 0 ? ` Last week had ${plural(prev.n, 'session')}. Next week is a fresh start.` : ' Same as last week. Steady.'
    return { type: 'recap', priority: 'normal', title: say({ calm: ['Your week in review'], playful: ['Week wrapped'], coach: ['Weekly numbers'] }),
      body: `${plural(cur.n, 'focus session')} and ${plural(cur.sd, 'study day')} this week.${trend}${ctx.open.length ? ` ${plural(ctx.open.length, 'task')} still open.` : ' Your list is clear.'}`, action: { label: 'See insights', page: 'insights' } }
  }
  if (dow === 0) {
    const end = new Date(ctx.now); end.setDate(end.getDate() + 7); const ek = keyOf(end)
    const evs = ctx.events.filter(e => e.date >= ctx.dk && e.date < ek); const exams = evs.filter(isExam)
    return { type: 'plan', priority: exams.length ? 'high' : 'normal', title: 'Plan your week',
      body: `${evs.length ? `${plural(evs.length, 'event')} coming up` : 'A clear calendar'}${exams.length ? `, including ${exams[0].title}` : ''}. ${say({ calm: ['Give each big task a time and the week gets calmer.'], playful: ['Five minutes of planning now buys you a smoother Monday.'], coach: ['Pick your top three. Put them in the calendar.'] })}`, action: { label: 'Open calendar', page: 'calendar' } }
  }
  return null
}
