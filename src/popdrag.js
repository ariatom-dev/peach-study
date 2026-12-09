import { useCallback, useEffect } from 'react'

// Shared by the floating pop-ups (quick panel, Peach plan): drag by the header, and the spot is remembered per page.
// Focus sessions never restore or save a spot, so the timer page always starts clean.
const NO_MEMORY = ['focus']
const isPhone = () => typeof window !== 'undefined' && window.matchMedia('(max-width:700px)').matches
const keyFor = (id, page) => `ip-pop-pos:${id}:${page}`
export const canRemember = page => !NO_MEMORY.includes(page)
const clamp = (x, y, el) => ({ x: Math.max(8, Math.min(x, window.innerWidth - el.offsetWidth - 8)), y: Math.max(8, Math.min(y, window.innerHeight - 60)) })
const apply = (el, p) => { el.style.left = `${p.x}px`; el.style.top = `${p.y}px`; el.style.right = 'auto'; el.style.bottom = 'auto' }
const unset = el => { el.style.left = el.style.top = el.style.right = el.style.bottom = '' }
const load = (id, page) => { try { const p = JSON.parse(window.localStorage.getItem(keyFor(id, page)) || 'null'); return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : null } catch { return null } }

// getEl() returns the element that moves (null while closed). active: true while the pop-up is open.
export function usePopDrag(getEl, id, page, active) {
  useEffect(() => {
    if (!active) return undefined
    const el = getEl(); if (!el) return undefined
    unset(el)
    if (!isPhone() && canRemember(page)) { const p = load(id, page); if (p) apply(el, clamp(p.x, p.y, el)) }
    const onResize = () => { if (el.style.left) apply(el, clamp(parseFloat(el.style.left), parseFloat(el.style.top), el)) }
    window.addEventListener('resize', onResize)
    return () => { window.removeEventListener('resize', onResize); unset(el) }
  }, [active, id, page]) // eslint-disable-line react-hooks/exhaustive-deps
  const start = useCallback(e => {
    if (isPhone() || e.button > 0 || e.target.closest('button, a, input, select, textarea, label')) return
    const el = getEl(); if (!el) return
    e.preventDefault()
    const r = el.getBoundingClientRect(); const dx = e.clientX - r.left; const dy = e.clientY - r.top; let last = null
    el.classList.add('moving')
    const mv = ev => { last = clamp(ev.clientX - dx, ev.clientY - dy, el); apply(el, last) }
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); el.classList.remove('moving'); if (last && canRemember(page)) try { window.localStorage.setItem(keyFor(id, page), JSON.stringify(last)) } catch { /* optional */ } }
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up)
  }, [id, page]) // eslint-disable-line react-hooks/exhaustive-deps
  const reset = useCallback(() => { const el = getEl(); if (el) unset(el); try { window.localStorage.removeItem(keyFor(id, page)) } catch { /* optional */ } }, [id, page]) // eslint-disable-line react-hooks/exhaustive-deps
  return { start, reset }
}
