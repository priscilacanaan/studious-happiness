import { useEffect } from 'react'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (t) => t * t * (3 - 2 * t)
const lerp = (a, b, t) => a + (b - a) * t
const TILT = (-12 * Math.PI) / 180

// Scroll: (1) o foguete decola do notebook e sai voando; (2) a câmera recua, a Terra aparece
// inteira com a Via Láctea ao fundo e o foguete entra em órbita.
export default function useLaunch(section, r) {
  useEffect(() => {
    const sec = section.current
    if (!sec) return
    let raf = 0
    const frame = () => {
      raf = 0
      const W = innerWidth, H = innerHeight, m = Math.min(W, H)
      const p = clamp(-sec.getBoundingClientRect().top / (sec.offsetHeight - H))
      const up = ease(clamp((p - 0.1) / 0.4))
      const zoom = ease(clamp((p - 0.45) / 0.4))
      const orb = clamp((p - 0.5) / 0.5)

      const R0 = W * 0.8, Rf = m * 0.27
      const cy = lerp(H + R0 * 0.78, H * 0.5, zoom), R = lerp(R0, Rf, zoom)
      const earth = r.earth.current
      earth.style.width = earth.style.height = 2 * R0 + 'px'
      earth.style.marginLeft = -R0 + 'px'
      earth.style.opacity = clamp(up * 2.5)
      earth.style.transform = `translateY(${cy - R0}px) scale(${R / R0})`

      r.laptop.current.style.transform = `translateY(${up * 80}px)`
      r.laptop.current.style.opacity = 1 - clamp(up * 1.6)
      r.stars.current.style.opacity = clamp(up * 1.5)
      r.bg.current.style.opacity = 1 - clamp(up * 1.8)
      const g = ease(clamp((p - 0.55) / 0.3)) * 0.95
      r.galaxy.current.style.opacity = g
      r.galaxyStars.current.style.opacity = g
      r.copy.current.style.opacity = 1 - clamp(p / 0.22)
      r.copy.current.style.transform = `translateY(${-p * 120}px)`

      const rx = R * 1.55, ry = R * 0.42
      const orbit = r.orbit.current
      orbit.style.width = 2 * rx + 'px'
      orbit.style.height = 2 * ry + 'px'
      orbit.style.marginLeft = -rx + 'px'
      orbit.style.transform = `translateY(${cy - ry}px) rotate(${TILT}rad)`
      orbit.style.opacity = ease(clamp((p - 0.6) / 0.2)) * 0.9

      const img = r.laptop.current
      const iw = Math.min(W * 0.52, 700), ih = iw * ((img.naturalHeight || 1) / (img.naturalWidth || 1))
      const bx = W - W * 0.02 - iw * 0.69, by = H - H * 0.02 - ih * 0.6
      let x, y, rot, sc = 1, op = clamp((p - 0.06) / 0.05), behind = false
      if (p < 0.5) {
        const sh = p > 0.02 && p < 0.1 ? Math.sin(p * 900) * 2 : 0
        x = bx + sh; y = lerp(by, -140, up); rot = 0
      } else {
        const th = lerp(-2.7, 2.2, orb)
        const ex = rx * Math.cos(th), ey = ry * Math.sin(th)
        x = W / 2 + ex * Math.cos(TILT) - ey * Math.sin(TILT)
        y = cy + ex * Math.sin(TILT) + ey * Math.cos(TILT)
        const dx = -rx * Math.sin(th), dy = ry * Math.cos(th)
        const tx = dx * Math.cos(TILT) - dy * Math.sin(TILT)
        const ty = dx * Math.sin(TILT) + dy * Math.cos(TILT)
        rot = (Math.atan2(ty, tx) * 180) / Math.PI + 90
        behind = Math.sin(th) < 0
        sc = ((behind ? 0.3 : 0.42) * m) / 400 + 0.1
        op = clamp((p - 0.5) / 0.06)
      }
      const rk = r.rocket.current
      rk.style.zIndex = behind ? 2 : 5
      rk.style.opacity = op
      rk.style.transform = `translate(${x}px,${y}px) rotate(${rot}deg) scale(${sc})`
      r.flame.current.style.opacity = p > 0.02 && p < 0.97 ? 1 : 0
      r.msg.current.style.opacity = clamp((p - 0.88) / 0.1)
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(frame) }
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    frame()
    return () => {
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [section, r])
}
