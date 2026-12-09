// Question makers shared by Learn mode and the practice test. Pure functions, no React.
import { plain } from './math.js'

export const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const norm = s => String(s).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\b(the|a|an)\b/g, '').replace(/\s+/g, ' ').trim()
const lev = (a, b) => { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let prev = Array.from({ length: n + 1 }, (_, j) => j); for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur } return prev[n] }
// Forgiving spelling check for words and sentences. Math answers use matchAnswer (math.js) first.
export const similar = (a, b) => { const x = norm(a), y = norm(b); if (!x || !y) return false; if (x === y) return true; return 1 - lev(x, y) / Math.max(x.length, y.length) >= 0.86 }

export const STAGES = ['see', 'mc', 'tf', 'write']
export const STAGE_LABEL = { see: 'Flashcard', mc: 'Multiple choice', tf: 'True or false', write: 'Written' }
export const STAGE_HELP = { see: 'See the card, flip it, say if you knew it.', mc: 'Pick the right answer.', tf: 'Is this pairing correct?', write: 'Type the answer from memory.' }

export const pickDir = dir => (dir === 'mixed' ? (Math.random() < 0.5 ? 'term' : 'def') : dir === 'def' ? 'def' : 'term')
export const promptOf = (card, d) => (d === 'def' ? card.definition : card.term)
export const answerOf = (card, d) => (d === 'def' ? card.term : card.definition)

// Wrong answers that look like real answers: other cards, different text, similar length first.
export function distractors(card, cards, d, n) {
  const right = plain(answerOf(card, d)).toLowerCase().trim()
  const seen = new Set([right]); const pool = []
  for (const c of shuffle(cards.filter(x => x.id !== card.id))) {
    const key = plain(answerOf(c, d)).toLowerCase().trim()
    if (!key || seen.has(key)) continue
    seen.add(key); pool.push(c)
  }
  const len = answerOf(card, d).length
  return pool.map(c => ({ c, k: Math.abs(answerOf(c, d).length - len) + Math.random() * 12 })).sort((a, b) => a.k - b.k).slice(0, n).map(x => x.c)
}

export function buildQuestion(stage, card, cards, dir) {
  const d = pickDir(dir)
  const base = { stage, id: card.id, dir: d, prompt: promptOf(card, d), answer: answerOf(card, d), image: card.image || '', hint: card.hint || '' }
  if (stage === 'mc') {
    // Your own wrong answers come first (only when the answer is the definition side), the rest are filled from other cards.
    const mine = d === 'term' ? (card.choices || []).map(x => String(x).trim()).filter(Boolean).slice(0, 3) : []
    const wrong = distractors(card, cards, d, Math.max(0, 3 - mine.length))
    return { ...base, options: shuffle([{ id: card.id, text: base.answer, right: true }, ...mine.map((t, i) => ({ id: `${card.id}:own${i}`, text: t, right: false })), ...wrong.map(c => ({ id: c.id, text: answerOf(c, d), right: false }))]) }
  }
  if (stage === 'tf') {
    const wrong = distractors(card, cards, d, 1)[0]
    const truth = !wrong || Math.random() < 0.5
    return { ...base, shown: truth ? base.answer : answerOf(wrong, d), truth }
  }
  return base
}

// ---- Practice test: a fixed list of questions, answered without feedback, graded at the end.
export function buildTest(cards, { count, types, dir }) {
  const usable = types.filter(t => (t === 'mc' ? cards.length >= 3 : t === 'tf' ? cards.length >= 2 : true))
  const kinds = usable.length ? usable : ['write']
  const picked = shuffle(cards).slice(0, Math.max(1, Math.min(count || cards.length, cards.length)))
  return picked.map((card, i) => buildQuestion(kinds[i % kinds.length], card, cards, dir))
}
