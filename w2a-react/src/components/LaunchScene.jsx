import { useRef } from 'react'
import useLaunch from './useLaunch'

export default function LaunchScene() {
  const section = useRef(null)
  const r = {
    earth: useRef(null), laptop: useRef(null), stars: useRef(null), galaxy: useRef(null),
    galaxyStars: useRef(null), copy: useRef(null), orbit: useRef(null), rocket: useRef(null),
    flame: useRef(null), msg: useRef(null),
  }
  useLaunch(section, r)

  return (
    <section ref={section} className="relative h-[420vh]" aria-label="Foguete saindo do notebook rumo à órbita">
      <div className="stage sticky top-0 h-screen overflow-hidden">
        <div ref={r.stars} className="stars absolute inset-0" />
        <div ref={r.galaxy} className="galaxy" />
        <div ref={r.galaxyStars} className="galaxy-stars" />
        <div ref={r.earth} className="earth" />
        <div ref={r.orbit} className="orbit" />

        <div ref={r.copy} className="absolute left-[5vw] top-[18vh] max-w-[min(520px,90vw)] will-change-[opacity,transform]">
          <p className="text-xs uppercase tracking-widest text-red-300">Resultados digitais para negócios reais</p>
          <h1 className="my-2 text-[clamp(2rem,5vw,3.4rem)] font-bold leading-[1.1]">
            Quer <em className="not-italic text-brand-red">VENDER</em> mais seus serviços ou produtos?
          </h1>
          <p>A W2A Company é especialista em atrair clientes para o seu negócio.</p>
          <a href="#contato" className="mt-5 mb-2 inline-block rounded-xl bg-brand-green px-6 py-3.5 font-bold">
            Quero Mais Clientes Agora!
          </a>
          <p className="text-sm opacity-60">↓ role para decolar</p>
        </div>

        <div ref={r.msg} className="absolute bottom-[7vh] left-1/2 z-[6] -translate-x-1/2 text-center text-[clamp(1.4rem,4vw,2.6rem)] font-extrabold opacity-0 [text-shadow:0_2px_12px_#000]">
          Sua marca em órbita, vista da Via Láctea 🌍
        </div>

        <svg ref={r.rocket} className="rocket" viewBox="0 0 60 140" aria-hidden="true">
          <path ref={r.flame} className="flame" d="M22 100 Q30 150 38 100 Z" fill="#ff7a18" />
          <path d="M30 0 C48 24 50 62 46 100 H14 C10 62 12 24 30 0Z" fill="#f2f2f2" />
          <path d="M30 0 C40 12 44 22 46 34 H14 C16 22 20 12 30 0Z" fill="#dc2626" />
          <circle cx="30" cy="56" r="9" fill="#38bdf8" stroke="#555" strokeWidth="3" />
          <path d="M14 70 L0 110 L14 100Z M46 70 L60 110 L46 100Z" fill="#dc2626" />
        </svg>

        <div ref={r.laptop} className="laptop" aria-hidden="true">
          <div className="laptop-screen"><span>w2acompany.com</span></div>
          <div className="laptop-base" />
        </div>
      </div>
    </section>
  )
}
