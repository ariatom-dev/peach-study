import { useEffect, useRef } from 'react'

// A hand-drawn night sky behind the Lunar look. Stars sit at different depths and drift against the mouse,
// so the page feels like it has a front and a back. Near stars are bigger, brighter and move more.
// Respects reduced motion (and the app's own "no motion" setting): the sky then stays still.
const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }

export default function LunarSky() {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current; const ctx = cv.getContext('2d')
    const shell = cv.closest('.app-shell')
    const still = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !!shell?.classList.contains('no-motion')
    const rnd = seeded(11)
    const stars = Array.from({ length: 78 }, () => {
      const z = 0.12 + rnd() * 0.88
      return { x: rnd(), y: rnd(), z, r: 3 + z * 8.5, tw: rnd() * 6.28, sp: 0.5 + rnd() * 1.3, kind: rnd() < 0.62 ? 'spark' : rnd() < 0.55 ? 'dot' : 'cross', skew: [0.9 + rnd() * 0.25, 0.9 + rnd() * 0.25, 0.9 + rnd() * 0.25, 0.9 + rnd() * 0.25], tilt: (rnd() - 0.5) * 0.5 }
    })
    let w = 0; let h = 0; let raf = 0; let colour = '#8993ba'; let frame = 0
    const m = { x: 0, y: 0, tx: 0, ty: 0 }
    let shoot = null; let nextShoot = 6 + rnd() * 10

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = window.innerWidth; h = window.innerHeight
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (still()) draw(0)
    }
    const onMove = e => { m.tx = (e.clientX / w - 0.5) * 2; m.ty = (e.clientY / h - 0.5) * 2 }

    const spark = (x, y, r, s) => {
      const [a, b, c, d] = s.skew; const k = r * 0.2
      ctx.beginPath()
      ctx.moveTo(x, y - r * a)
      ctx.quadraticCurveTo(x + k, y - k, x + r * b, y)
      ctx.quadraticCurveTo(x + k, y + k, x, y + r * c)
      ctx.quadraticCurveTo(x - k, y + k, x - r * d, y)
      ctx.quadraticCurveTo(x - k, y - k, x, y - r * a)
      ctx.fill()
    }
    function draw(t) {
      ctx.clearRect(0, 0, w, h)
      if (frame % 40 === 0 && shell) colour = getComputedStyle(shell).getPropertyValue('--lc-star').trim() || getPropertyValue('--lc-peri').trim() || colour
      frame++
      const calm = still()
      if (!calm) { m.x += (m.tx - m.x) * 0.06; m.y += (m.ty - m.y) * 0.06 }
      ctx.fillStyle = colour; ctx.strokeStyle = colour; ctx.lineCap = 'round'
      for (const s of stars) {
        // Against the mouse, and further for near stars. A slow drift keeps things alive when the mouse is still.
        const drift = calm ? 0 : Math.sin(t * 0.00012 * (0.5 + s.z) + s.tw) * 10 * s.z
        const px = s.x * (w + 120) - 60 - m.x * 46 * s.z + drift
        const py = s.y * (h + 120) - 60 - m.y * 36 * s.z + drift * 0.6
        const twinkle = calm ? 0.8 : 0.62 + 0.38 * Math.sin(t * 0.001 * s.sp + s.tw)
        ctx.globalAlpha = (0.16 + s.z * 0.5) * twinkle
        if (s.kind === 'spark') { ctx.save(); ctx.translate(px, py); ctx.rotate(s.tilt); spark(0, 0, s.r, s); ctx.restore() }
        else if (s.kind === 'dot') { ctx.beginPath(); ctx.arc(px, py, 1.2 + s.z * 2.6, 0, 6.283); ctx.fill() }
        else { ctx.lineWidth = 1.3 + s.z * 1.2; ctx.beginPath(); ctx.moveTo(px - s.r * 0.6, py); ctx.lineTo(px + s.r * 0.6, py); ctx.moveTo(px, py - s.r * 0.6); ctx.lineTo(px, py + s.r * 0.6); ctx.stroke() }
      }
      if (!calm) {
        if (!shoot && t / 1000 > nextShoot) { shoot = { x: Math.random() * w * 0.7 + w * 0.2, y: Math.random() * h * 0.3, t0: t }; nextShoot = t / 1000 + 14 + Math.random() * 18 }
        if (shoot) {
          const p = (t - shoot.t0) / 1100
          if (p >= 1) shoot = null
          else {
            const x = shoot.x - p * 260; const y = shoot.y + p * 150
            ctx.globalAlpha = (1 - p) * 0.55; ctx.lineWidth = 2.2
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 70, y - 40); ctx.stroke()
            spark(x, y, 7, stars[0])
          }
        }
      }
      ctx.globalAlpha = 1
    }
    const loop = t => { if (!document.hidden && !still()) draw(t); raf = window.requestAnimationFrame(loop) }
    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    raf = window.requestAnimationFrame(loop)
    return () => { window.cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.removeEventListener('pointermove', onMove) }
  }, [])
  return <canvas ref={ref} className="lc-sky" aria-hidden="true" />
}
