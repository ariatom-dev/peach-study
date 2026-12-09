// Notification engine. No React in here, so the timer, calendar, tasks and study code can all call notify().
// Every notification goes to three places (each can be switched off): the in-app history behind the bell,
// a pop-up toast, and (when the tab is in the background) a desktop alert. A sound plays through the normal sound-effect settings.
import { playSound } from './sounds.js'

const PREF_KEY = 'ip-notify-prefs'
const LOG_KEY = 'ip-notify-log'
const DAY_KEY = 'ip-notify-days'
const MAX_LOG = 60

export const DEFAULT_PREFS = {
  on: true,            // master switch
  desktop: true,       // desktop alerts while this tab is in the background (needs browser permission)
  timer: true,         // focus timer and break finished
  events: true,        // calendar reminders
  atStart: true,       // also alert when a timed event starts, even without a reminder
  tasks: true,         // daily task digest
  taskTime: '09:00',
  study: true,         // daily card review reminder
  studyTime: '18:00',
  checkin: true,       // evening nudge to answer a check-in question (tap it to open the question)
  checkinTime: '20:00',
  learn: true,         // evening nudge to write down what you learned today
  learnTime: '19:30',
  recall: true,        // morning nudge to recall what you learned yesterday (or quiz a deck)
  recallTime: '09:00',
  motivation: 'sometimes', // 'off' | 'sometimes' (milestones only) | 'often' (also every finished task)
  helloTime: '05:00',  // the daily hello never arrives before this time (so nothing pings you at midnight)
  evening: true,       // a calm evening wrap-up message
  eveningTime: '20:30',
  tone: 'calm',        // message style: 'calm' | 'playful' | 'coach'
  dayAware: true,      // messages that know the weekday and season
  holidays: true,      // a note on holidays and fun dates
  weekly: true,        // Friday wrap-up and Sunday plan-the-week nudge
  weeklyTime: '17:00',
  smart: true,         // messages built from your real data: exams, streaks, overdue piles, busy days, recaps
  quiet: true,         // quiet hours: nothing pops up, notices wait silently in the bell
  quietStart: '22:00',
  quietEnd: '07:00',
  cap: 6,              // most non-urgent notices per day (0 = no limit)
}

// icon = a name from Glyph.jsx. Each category has its own icon and colour in the history and pop-ups.
export const TYPES = {
  timer: { label: 'Timer', icon: 'clock' },
  events: { label: 'Reminder', icon: 'cal' },
  tasks: { label: 'Tasks', icon: 'list' },
  study: { label: 'Study', icon: 'book' },
  checkin: { label: 'Check-in', icon: 'target' },
  remind: { label: 'Reminder', icon: 'clock' },
  learn: { label: 'Learn', icon: 'book' },
  recall: { label: 'Recall', icon: 'target' },
  motivation: { label: 'Cheer', icon: 'star' },
  morning: { label: 'Morning', icon: 'sun' },
  evening: { label: 'Evening', icon: 'moon' },
  nudge: { label: 'Back on track', icon: 'flame' },
  holiday: { label: 'Holiday', icon: 'star' },
  weekly: { label: 'Week', icon: 'cal' },
  chat: { label: 'Peach chat', icon: 'spark' },
  exam: { label: 'Exam', icon: 'target' },
  streak: { label: 'Streak', icon: 'flame' },
  recap: { label: 'Recap', icon: 'star' },
  plan: { label: 'Heads up', icon: 'clock' },
  test: { label: 'Test', icon: 'leaf' },
}
const CHEER_TYPES = ['motivation', 'morning', 'evening', 'nudge']

const read = (key, fallback) => { try { return JSON.parse(window.localStorage.getItem(key)) ?? fallback } catch { return fallback } }
const write = (key, value) => { try { window.localStorage.setItem(key, JSON.stringify(value)) } catch { /* optional */ } }

let panelOpen = false // while the history panel is open, new notices go straight into it (no pop-up on top of it)
export const setPanelOpen = v => { panelOpen = v; if (v) toastListeners.forEach(fn => { try { fn(null) } catch { /* optional */ } }) }

let prefs = { ...DEFAULT_PREFS, ...read(PREF_KEY, {}) }
let log = (() => { const l = read(LOG_KEY, []); return Array.isArray(l) ? l.slice(0, MAX_LOG) : [] })()
const listeners = new Set() // anything that changed (prefs or history)
const toastListeners = new Set() // a new notification arrived

const emit = () => listeners.forEach(fn => { try { fn() } catch { /* a listener must never break notifying */ } })
export const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn) }
export const onToast = fn => { toastListeners.add(fn); return () => toastListeners.delete(fn) }

export const getPrefs = () => prefs
export const setPrefs = patch => { prefs = { ...prefs, ...patch }; write(PREF_KEY, prefs); emit() }
export const resetPrefs = () => { prefs = { ...DEFAULT_PREFS }; write(PREF_KEY, prefs); emit() }
export const getLog = () => log
export const unreadCount = () => log.filter(n => !n.read).length
export const markAllRead = () => { if (!log.some(n => !n.read)) return; log = log.map(n => ({ ...n, read: true })); write(LOG_KEY, log); emit() }
export const clearLog = () => { log = []; write(LOG_KEY, log); emit() }
export const removeNotice = id => { log = log.filter(n => n.id !== id); write(LOG_KEY, log); emit() }

export const desktopSupported = () => typeof window !== 'undefined' && 'Notification' in window
export const desktopPermission = () => (desktopSupported() ? Notification.permission : 'unsupported')
export const askDesktopPermission = async () => { if (!desktopSupported()) return 'unsupported'; try { const r = await Notification.requestPermission(); emit(); return r } catch { return Notification.permission } }

const SMART_TYPES = ['exam', 'streak', 'recap', 'plan']
const ALWAYS_ON = ['timer', 'events', 'test', 'chat', 'remind']
const toM = t => { const [h, m] = String(t || '00:00').split(':').map(Number); return h * 60 + (m || 0) }
export const inQuietHours = (d = new Date()) => {
  if (!prefs.quiet) return false
  const n = d.getHours() * 60 + d.getMinutes(); const a = toM(prefs.quietStart), b = toM(prefs.quietEnd)
  return a === b ? false : a < b ? n >= a && n < b : n >= a || n < b
}
const sentToday = () => { const s = new Date(); s.setHours(0, 0, 0, 0); return log.filter(n => n.t >= s.getTime() && !ALWAYS_ON.includes(n.type)).length }

// notify({ type, title, body, sound, force, action: { label, page }, priority: 'high' | 'normal' | 'soft' })
export function notify({ type = 'test', title, body = '', sound = '', force = false, action = null, priority = 'normal' }) {
  if (!title) return null
  let silent = false
  if (!force) {
    if (!prefs.on) return null
    if (type === 'holiday') { if (prefs.holidays === false) return null } else if (SMART_TYPES.includes(type)) { if (prefs.smart === false) return null } else if (CHEER_TYPES.includes(type) ? prefs.motivation === 'off' : prefs[type] === false) return null
    if (type === 'evening' && prefs.evening === false) return null
    if (CHEER_TYPES.includes(type) && new Date().getHours() < 5) return null // no cheerful pings in the middle of the night
    if (!ALWAYS_ON.includes(type) && priority !== 'high') {
      if (prefs.cap > 0 && sentToday() >= prefs.cap) return null // daily limit reached
      if (inQuietHours()) silent = true // quiet hours: it waits in the bell, no pop-up, sound or desktop alert
    }
  }
  const entry = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, t: Date.now(), type, title, body, read: false, ...(action ? { action } : {}), ...(priority !== 'normal' ? { priority } : {}) }
  log = [entry, ...log].slice(0, MAX_LOG); write(LOG_KEY, log)
  emit(); if (silent) return entry
  if (!panelOpen) toastListeners.forEach(fn => { try { fn(entry) } catch { /* optional */ } })
  if (sound) playSound(sound)
  try {
    const away = typeof document !== 'undefined' && (document.hidden || !document.hasFocus())
    if (prefs.desktop && away && desktopPermission() === 'granted') new Notification(title, { body, tag: `ip-${type}`, icon: '/favicon.svg', silent: false })
  } catch { /* the in-app notice is already shown */ }
  return entry
}

// ---- once-per-day gates (so a digest never repeats if you reload)
const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const doneToday = key => (read(DAY_KEY, {})[key] === dayKey())
export const markToday = key => write(DAY_KEY, { ...read(DAY_KEY, {}), [key]: dayKey() })

// ---- encouraging messages
const MESSAGES = {
  focus: [
    'That was a real stretch of focus. Be proud of it.',
    'One more session in the bank. Small steps add up fast.',
    'Nice work. Stand up, stretch, and sip some water.',
    'You showed up and did the thing. That is the hard part.',
    'Deep breath. Your brain just did heavy lifting.',
    'Focus like that is a skill, and you are building it.',
    'Done. Rest your eyes for a moment, you earned it.',
    'Another peach-sized win. Keep that momentum soft and steady.',
    'Look away from the screen for twenty seconds. Your eyes did a lot.',
    'That session counts, even if it did not feel perfect.',
    'You protected your attention. That is rarer than it sounds.',
    'Quiet progress is still progress.',
  ],
  study: [
    'Every card you review makes the next one easier.',
    'Nicely done. Remembering is a muscle, and you just trained it.',
    'Hard cards are where the learning happens. Good job staying with them.',
    'Little and often beats cramming. You are doing it right.',
    'Your future self will thank you for this session.',
    'Progress, not perfection. That was a good set.',
    'Forgetting a card and seeing it again is exactly how memory is built.',
    'You turned the pages instead of putting it off. That matters.',
    'A short review today saves a long one later.',
  ],
  task: [
    'Checked off. That feels good, doesn’t it?',
    'One less thing to carry around.',
    'Done is better than perfect. Nice.',
    'Look at you, getting things finished.',
    'Small win, real progress.',
    'That one has been waiting. Now it is not.',
    'Finished. Let that sink in for a second.',
    'Another one down. The list is getting friendlier.',
  ],
  allDone: [
    'Everything is checked off. Enjoy the quiet.',
    'Clear list! Take a proper break, you have earned it.',
    'All done for now. That is a lovely place to be.',
    'Nothing left on the list. Go do something that is not on it.',
  ],
  hello: [
    'A gentle start is still a start. One thing at a time today.',
    'You do not have to do everything. Just the next small thing.',
    'Curiosity is a superpower. Go and use it today.',
    'Be kind to yourself while you learn. It takes as long as it takes.',
    'Pick one thing that matters today and begin there.',
    'Rest is part of studying too. Pace yourself.',
    'Showing up counts, even on slow days.',
    'Today is a fresh page. Make it a cozy one.',
    'Start with the easiest five minutes. The rest follows.',
    'Your only job right now is to begin. Not to finish.',
    'Drink some water, open one task, and take it from there.',
    'You have more time than your worry says you do.',
  ],
  morning: [
    'Rise gently. One small thing first, then see how you feel.',
    'A new day, a clean slate. What is the one thing worth doing?',
    'Morning light is a good study partner. Make the first block count.',
    'Eat something, drink water, then open the hardest task for ten minutes.',
    'Do not scroll yet. Give your first twenty minutes to something you care about.',
    'You woke up with a fresh brain. Spend it on what matters.',
  ],
  afternoon: [
    'Halfway through the day. A short walk and a glass of water will reset you.',
    'If the morning went sideways, the afternoon is a fresh start.',
    'Energy dips after lunch are normal. Pick something light and keep moving.',
    'Ten focused minutes now beats an hour of guilt later.',
  ],
  evening: [
    'The day is nearly done. Write down tomorrow’s first task and let it rest.',
    'Whatever you did today was enough. Wind down gently.',
    'Close the tabs, dim the lights. Your brain consolidates while you sleep.',
    'Look back for one thing you are glad you did today.',
    'A quick look at tomorrow now means a calmer morning.',
    'Sleep is part of studying. Be kind to your future self and rest.',
  ],
  comeback: [
    'It has been a little while. No guilt, just one small step back in.',
    'Gaps happen. Pick the tiniest task and start there.',
    'You do not need to catch up. You only need to begin again.',
    'Welcome back. Five minutes is plenty to get the wheels turning.',
  ],
  breakEnd: [
    'Break is over. Ready when you are, no rush.',
    'Refreshed? Take a breath and ease back in.',
    'Welcome back. One small step to get going again.',
    'Back to it, gently. Start with whatever is easiest to begin.',
  ],
}
// extra lines for the other message styles; they are added on top of the calm ones
const EXTRA = {
  playful: {
    focus: ['Boom. Another round of focus, nicely done.', 'Your attention span just did a victory lap.', 'Timer: done. Snack: earned.', 'Brain: warmed up. Water bottle: waiting.'],
    study: ['Cards: reviewed. Brain: slightly bigger.', 'You vs. the flashcards: you won this round.', 'That memory is now a little harder to lose.'],
    task: ['Ding. One more off the list.', 'Task: defeated.', 'Look at that list shrink.', 'Checkmark acquired.'],
    allDone: ['List cleared. Dramatic pause. Applause.', 'Zero tasks left. Who even are you?'],
    hello: ['Good news: today has not been ruined yet.', 'Open one tab. Just one. We believe in you.', 'A tiny plan beats a giant intention.'],
    morning: ['Coffee, water, or sheer determination. Pick any two.', 'The day is loading. Start with something small.'],
    afternoon: ['Post-lunch brain fog is temporary. Stand up and shake it off.', 'Ten minutes. That is the whole ask.'],
    evening: ['Screens off soon. Your pillow misses you.', 'Tomorrow-you will be thrilled you wrote that first task down.'],
    comeback: ['Long time no see. The cards missed you.', 'Plot twist: you are back. Start tiny.'],
    breakEnd: ['Break over. The desk has been patient.', 'Stretch, sip, sit. Go.'],
  },
  coach: {
    focus: ['Strong session. Log it, reset, go again when ready.', 'That is discipline. Repeat it tomorrow.', 'Reps build skill. You just added one.'],
    study: ['Consistency wins. Keep the streak honest.', 'Hard recall is the whole point. Good work.', 'Review done. Tomorrow, same time.'],
    task: ['Done. Next.', 'Momentum is built one finished task at a time.', 'Finish what you start. You just did.'],
    allDone: ['Clear board. Plan tomorrow while it is fresh.', 'List finished. That is how it is done.'],
    hello: ['Pick the one task that matters most and do it first.', 'No negotiating with yourself. Start for five minutes.', 'Win the morning, win the day.'],
    morning: ['Hardest task first. Ten minutes, no phone.', 'Set your target for today in one sentence.'],
    afternoon: ['Reset and recommit. One focused block right now.', 'Do not let the dip decide the afternoon.'],
    evening: ['Review today, set tomorrow, then switch off.', 'Prepare tonight so tomorrow starts easy.'],
    comeback: ['You paused. Fine. Restart now with one small block.', 'Missed days do not matter. The next block does.'],
    breakEnd: ['Break done. Back to work.', 'Reset complete. Next block.'],
  },
}
const lastPick = {}
export function motivate(category) {
  const extra = (EXTRA[prefs.tone] || {})[category] || []
  const list = [...(MESSAGES[category] || MESSAGES.hello), ...extra]
  let i = Math.floor(Math.random() * list.length)
  if (list.length > 1 && i === lastPick[category]) i = (i + 1) % list.length
  lastPick[category] = i
  return list[i]
}
// milestone: shown for "Sometimes" and "Often"; frequent: only for "Often"
export const wantsCheer = (frequent = false) => (frequent ? prefs.motivation === 'often' : prefs.motivation !== 'off')
export const cheer = (category, frequent = false) => (wantsCheer(frequent) ? motivate(category) : '')

export const ago = t => {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000))
  if (s < 45) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

// ---- the calendar: weekdays, seasons and holidays
const nthDow = (y, m, dow, n) => { const first = new Date(y, m, 1).getDay(); return 1 + ((dow - first + 7) % 7) + (n - 1) * 7 }
const lastDow = (y, m, dow) => { const last = new Date(y, m + 1, 0); return last.getDate() - ((last.getDay() - dow + 7) % 7) }
function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451); const mo = Math.floor((h + l - 7 * m + 114) / 31); return [mo - 1, ((h + l - 7 * m + 114) % 31) + 1] }
export function holidayOn(date = new Date()) {
  const y = date.getFullYear(), m = date.getMonth(), d = date.getDate(), dow = date.getDay()
  const [em, ed] = easter(y)
  const H = [
    [0, 1, 'New Year’s Day', ['A clean page for the whole year. Start with one small habit.', 'New year, same brilliant brain. Be kind to it.']],
    [0, nthDow(y, 0, 1, 3), 'Martin Luther King Jr. Day', ['A day to reflect and rest. Learning is a way of moving things forward too.']],
    [1, 2, 'Groundhog Day', ['Six more weeks of winter, or six more weeks of good study habits. Your call.']],
    [1, 14, 'Valentine’s Day', ['Be kind to yourself today. You are doing more than you give yourself credit for.', 'Love the process, not just the grade.']],
    [1, nthDow(y, 1, 1, 3), 'Presidents’ Day', ['A good day to get ahead, or to rest. Both count.']],
    [2, 14, 'Pi Day', ['It is Pi Day. 3.14159… Maybe review something with numbers today.', 'Happy Pi Day. A slice of something sweet is justified.']],
    [2, 17, 'St. Patrick’s Day', ['Feeling lucky? Luck favors a few reviewed cards.']],
    [em, ed, 'Easter', ['A gentle day. Rest, family, and maybe a little chocolate.']],
    [3, 22, 'Earth Day', ['Take your study break outside today. Fresh air counts as productive.']],
    [4, 4, 'Star Wars Day', ['May the Fourth be with you. Study you must, young padawan.']],
    [4, nthDow(y, 4, 0, 2), 'Mother’s Day', ['Call someone who cheered you on. Then back to your plans.']],
    [4, lastDow(y, 4, 1), 'Memorial Day', ['A quiet day of remembrance. Go easy on yourself today.']],
    [5, 19, 'Juneteenth', ['A day of reflection and celebration. Take it slow.']],
    [6, 4, 'Independence Day', ['Enjoy the day. A tiny review before the fireworks if you feel like it.']],
    [8, nthDow(y, 8, 1, 1), 'Labor Day', ['Happy Labor Day. Your work counts, and so does your rest.']],
    [9, 31, 'Halloween', ['Spooky season. The scariest thing today is an unopened to-do list.', 'Happy Halloween. Candy is a valid study snack.']],
    [10, 11, 'Veterans Day', ['A day to say thank you. Take it gently.']],
    [10, nthDow(y, 10, 4, 4), 'Thanksgiving', ['Happy Thanksgiving. Be thankful for how far you have come this term.', 'Rest up and eat well. The cards will still be here tomorrow.']],
    [11, 24, 'Christmas Eve', ['Almost there. Wrap things up gently and enjoy the evening.']],
    [11, 25, 'Christmas Day', ['Merry Christmas. Nothing on your list matters more than rest today.']],
    [11, 31, 'New Year’s Eve', ['Look back at one thing you are proud of this year. Then celebrate.']],
  ]
  const hit = H.find(x => x[0] === m && x[1] === d)
  if (hit) return { name: hit[2], msgs: hit[3] }
  if (dow === 5 && d === 13) return { name: 'Friday the 13th', msgs: ['Friday the 13th. Unlucky for procrastination, at least.'] }
  return null
}
const WEEKDAY = [
  ['Sunday', 'Slow Sunday. A quick look at the week ahead makes Monday easier.', 'Rest first. A tiny plan for tomorrow can wait until evening.'],
  ['Monday', 'Fresh week. Pick your top three for the next five days.', 'Monday is a clean slate. Start with something small and real.'],
  ['Tuesday', 'Tuesday is when the week finds its rhythm. Keep it steady.', 'Second day of the week, first real stride.'],
  ['Wednesday', 'Midweek. Halfway there, and you are further along than you think.', 'Wednesday check: is anything slipping? One small fix today.'],
  ['Thursday', 'Almost Friday. One good push today makes tomorrow lighter.', 'Thursday is for finishing things that have been hanging around.'],
  ['Friday', 'It is Friday. Finish one thing you have been putting off, then enjoy the weekend.', 'Friday energy: wrap up loose ends so the weekend is really yours.'],
  ['Saturday', 'It is the weekend. A short, relaxed session beats none, and a day off is fine too.', 'Saturday. Do something you enjoy first, then see if studying fits.'],
]
const SEASON = m => (m === 11 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn')
const SEASON_LINES = {
  winter: ['Cold days are good for cozy study sessions.', 'Dark mornings are tough. Be gentle with your pace.'],
  spring: ['Spring is here. Open a window while you study.', 'New season, new rhythm. Try one small change.'],
  summer: ['Summer light. Study early or late and keep the middle of the day free.', 'Long days, plenty of time. Do one thing first.'],
  autumn: ['Autumn is a great season for getting serious. Light a candle and begin.', 'Leaves are falling, grades can rise. One session at a time.'],
}
const pickOf = arr => arr[Math.floor(Math.random() * arr.length)]
const TITLES = { morning: n => pickOf([`Good morning${n}`, `Morning${n}`, `Rise and shine${n}`, `Hello${n}`]), afternoon: n => pickOf([`Good afternoon${n}`, `Afternoon${n}`, `Hello again${n}`]), evening: n => pickOf([`Good evening${n}`, `Evening${n}`, `Winding down${n}`]) }

// Time-of-day hello. Knows holidays, the weekday and the season (each can be turned off) and follows the chosen style.
export function helloFor(date = new Date(), first = '') {
  const h = date.getHours(); const n = first ? `, ${first}` : ''
  const part = h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'
  const type = part === 'morning' ? 'morning' : part === 'afternoon' ? 'motivation' : 'evening'
  const hol = prefs.holidays !== false ? holidayOn(date) : null
  if (hol) return { type: 'holiday', title: `Happy ${hol.name}${n}`.replace('Happy Friday the 13th', 'Friday the 13th'), body: pickOf(hol.msgs) }
  if (prefs.dayAware !== false) {
    const r = Math.random(); const wd = WEEKDAY[date.getDay()]
    if (r < 0.34) return { type, title: part === 'morning' ? `Happy ${wd[0]}${n}` : TITLES[part](n), body: wd[1 + (Math.random() < 0.5 ? 1 : 0)] }
    if (r < 0.5) return { type, title: TITLES[part](n), body: pickOf(SEASON_LINES[SEASON(date.getMonth())]) }
  }
  return { type, title: TITLES[part](n), body: motivate(part === 'morning' ? (Math.random() < 0.5 ? 'morning' : 'hello') : part === 'afternoon' ? (Math.random() < 0.5 ? 'afternoon' : 'hello') : 'evening') }
}

// Friday wrap-up and Sunday plan-the-week. Returns null on other days.
export function weeklyNudge(date = new Date(), open = 0) {
  const dow = date.getDay(); const left = open ? ` ${open} ${open === 1 ? 'task is' : 'tasks are'} still open.` : ' Your list is clear.'
  if (dow === 5) return { title: 'Friday wrap-up', body: `${pickOf(['Look back at what you finished this week.', 'Close the loops you can, and park the rest.', 'One small tidy-up now means a lighter Monday.'])}${left}` }
  if (dow === 0) return { title: 'Plan your week', body: `${pickOf(['Five minutes now saves a stressful Monday.', 'Pick the three things that matter most this week.', 'Look at the calendar and give each big task a time.'])}${left} Peach chat can help plan it.` }
  return null
}
