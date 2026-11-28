import { useEffect, useRef } from 'react'
import { CircleCheck } from 'lucide-react'

// Escena de la portada: una placa de desarrollo dibujada en SVG y componentes
// electrónicos que flotan a distintas profundidades. Con el mouse, la placa se
// inclina en 3D y cada componente se desplaza según su "capa" (efecto parallax).
// En pantallas táctiles queda flotando sola (animación suave).

// Capa con parallax: "p" = cuánto se mueve (px), "z" = profundidad 3D
function Capa({ p, z = 0, className = '', children, style }) {
  return (
    <div
      className={`absolute will-change-transform ${className}`}
      style={{
        transform: `translate3d(calc(var(--mx, 0) * ${p * 1.6}px), calc(var(--my, 0) * ${p * 1.6}px), ${z}px)`,
        transition: 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
        ...style,
      }}
    >
      {children}
    </div>
  )
}

function Placa() {
  const pinesArriba = Array.from({ length: 18 }, (_, i) => 92 + i * 13)
  const pinesAbajo = Array.from({ length: 14 }, (_, i) => 118 + i * 13)
  return (
    <svg viewBox="0 0 380 270" className="h-auto w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.55)]" aria-hidden="true">
      <defs>
        <linearGradient id="pcb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0f6e8c" />
          <stop offset="1" stopColor="#0a3f5c" />
        </linearGradient>
        <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e5e7eb" />
          <stop offset="1" stopColor="#9ca3af" />
        </linearGradient>
        <linearGradient id="brillo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Tarjeta de circuito */}
      <rect x="10" y="10" width="360" height="250" rx="16" fill="url(#pcb)" stroke="#38bdf8" strokeOpacity="0.35" />
      {/* Pistas */}
      <g stroke="#5eead4" strokeOpacity="0.28" strokeWidth="2" fill="none">
        <path d="M70 150 H150 V110 H200" />
        <path d="M70 175 H170 V200 H260" />
        <path d="M250 120 H300 V70" />
        <path d="M210 230 V210 H320" />
        <path d="M120 60 V90 H170" />
      </g>
      {/* Agujeros de montaje */}
      {[[30, 30], [350, 30], [30, 240], [350, 240]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="7" fill="#062a3d" stroke="url(#metal)" strokeWidth="2" />
      ))}

      {/* Conector USB */}
      <rect x="-4" y="44" width="62" height="48" rx="4" fill="url(#metal)" />
      <rect x="4" y="54" width="44" height="28" rx="2" fill="#6b7280" />
      {/* Conector de alimentación */}
      <rect x="-2" y="186" width="56" height="44" rx="6" fill="#111827" />
      <circle cx="28" cy="208" r="10" fill="#374151" />

      {/* Tiras de pines */}
      <rect x="86" y="18" width="240" height="18" rx="3" fill="#0b0f19" />
      {pinesArriba.map((x) => (
        <rect key={x} x={x} y="23" width="7" height="7" rx="1" fill="#d4af37" />
      ))}
      <rect x="112" y="234" width="186" height="18" rx="3" fill="#0b0f19" />
      {pinesAbajo.map((x) => (
        <rect key={x} x={x} y="239" width="7" height="7" rx="1" fill="#d4af37" />
      ))}

      {/* Microcontrolador */}
      <g>
        {Array.from({ length: 14 }, (_, i) => (
          <g key={i}>
            <rect x={150 + i * 10} y="126" width="5" height="9" fill="url(#metal)" />
            <rect x={150 + i * 10} y="181" width="5" height="9" fill="url(#metal)" />
          </g>
        ))}
        <rect x="142" y="133" width="150" height="50" rx="5" fill="#111827" />
        <circle cx="154" cy="158" r="4" fill="#1f2937" />
        <text x="220" y="162" textAnchor="middle" fontFamily="monospace" fontSize="11" fill="#6b7280">MCU-328</text>
      </g>

      {/* Cristal y condensadores */}
      <rect x="220" y="68" width="44" height="18" rx="9" fill="url(#metal)" />
      <circle cx="96" cy="118" r="11" fill="#1e293b" stroke="#64748b" />
      <circle cx="122" cy="118" r="11" fill="#1e293b" stroke="#64748b" />
      {/* Botón de reinicio */}
      <rect x="292" y="56" width="30" height="30" rx="4" fill="#9ca3af" />
      <circle cx="307" cy="71" r="9" fill="#dc2626" />

      {/* LEDs (parpadean) */}
      <g>
        <rect x="110" y="62" width="12" height="7" rx="2" fill="#22c55e" className="led led-1" />
        <rect x="130" y="62" width="12" height="7" rx="2" fill="#f59e0b" className="led led-2" />
        <rect x="150" y="62" width="12" height="7" rx="2" fill="#38bdf8" className="led led-3" />
      </g>

      {/* Brillo del barniz */}
      <rect x="10" y="10" width="360" height="250" rx="16" fill="url(#brillo)" />
    </svg>
  )
}

function Led({ color = '#ef4444' }) {
  return (
    <svg viewBox="0 0 40 90" className="h-20 w-9" aria-hidden="true">
      <ellipse cx="20" cy="22" rx="16" ry="18" fill={color} opacity="0.35" className="led led-1" />
      <path d="M6 24 a14 14 0 0 1 28 0 V44 H6 Z" fill={color} />
      <rect x="4" y="42" width="32" height="5" rx="2" fill={color} />
      <rect x="12" y="47" width="3" height="40" fill="#cbd5e1" />
      <rect x="25" y="47" width="3" height="32" fill="#cbd5e1" />
    </svg>
  )
}

function Resistencia() {
  return (
    <svg viewBox="0 0 120 30" className="h-7 w-28" aria-hidden="true">
      <rect x="0" y="13" width="120" height="3" fill="#cbd5e1" />
      <rect x="28" y="5" width="64" height="20" rx="9" fill="#e7c9a0" />
      {[38, 50, 62, 78].map((x, i) => (
        <rect key={x} x={x} y="5" width="5" height="20" fill={['#7c2d12', '#111827', '#ea580c', '#d4af37'][i]} />
      ))}
    </svg>
  )
}

function SensorUltrasonico() {
  return (
    <svg viewBox="0 0 130 70" className="h-16 w-32" aria-hidden="true">
      <rect x="2" y="8" width="126" height="54" rx="6" fill="#1d4ed8" />
      {[35, 95].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="35" r="22" fill="url(#metal-s)" stroke="#94a3b8" strokeWidth="2" />
          <circle cx={cx} cy="35" r="14" fill="#1f2937" />
          <circle cx={cx} cy="35" r="10" fill="none" stroke="#475569" strokeDasharray="2 2" />
        </g>
      ))}
      <defs>
        <linearGradient id="metal-s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e5e7eb" />
          <stop offset="1" stopColor="#9ca3af" />
        </linearGradient>
      </defs>
    </svg>
  )
}

function Servo() {
  return (
    <svg viewBox="0 0 90 70" className="h-14 w-20" aria-hidden="true">
      <rect x="4" y="22" width="82" height="40" rx="5" fill="#1e3a8a" />
      <rect x="0" y="34" width="90" height="8" rx="3" fill="#1e40af" />
      <circle cx="28" cy="22" r="12" fill="#f1f5f9" />
      <g className="servo-brazo" style={{ transformOrigin: '28px 22px' }}>
        <rect x="24" y="4" width="8" height="30" rx="4" fill="#f8fafc" stroke="#cbd5e1" />
      </g>
    </svg>
  )
}

export default function EscenaLab() {
  const ref = useRef(null)

  // Escucha el mouse en TODA la pantalla: la escena reacciona aunque el cursor
  // esté sobre el texto. Se calcula como máximo una vez por fotograma.
  useEffect(() => {
    let cuadro = 0
    let ultimo = null
    const aplicar = () => {
      cuadro = 0
      const el = ref.current
      if (!el || !ultimo) return
      const r = el.getBoundingClientRect()
      if (r.bottom < 0 || r.top > window.innerHeight) return // fuera de pantalla: no calcula
      const limitar = (v) => Math.max(-1, Math.min(1, v))
      const x = limitar((ultimo.x - (r.left + r.width / 2)) / (window.innerWidth / 2))
      const y = limitar((ultimo.y - (r.top + r.height / 2)) / (window.innerHeight / 2))
      el.style.setProperty('--mx', x.toFixed(3))
      el.style.setProperty('--my', y.toFixed(3))
      el.style.setProperty('--ry', `${x * 24}deg`)
      el.style.setProperty('--rx', `${-y * 18}deg`)
    }
    const mover = (e) => {
      ultimo = { x: e.clientX, y: e.clientY }
      if (!cuadro) cuadro = requestAnimationFrame(aplicar)
    }
    const salir = () => {
      const el = ref.current
      if (el) ['--mx', '--my', '--ry', '--rx'].forEach((v) => el.style.removeProperty(v))
    }
    // ---- Celulares y tablets (sin mouse): la escena gira sola en 3D ----
    // Una órbita suave + reacción al desplazamiento. Solo corre mientras la
    // escena está en pantalla y a ~30 fotogramas por segundo para ahorrar batería.
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const el = ref.current
      if (!el) return undefined
      let visible = true
      let id = 0
      let previo = 0
      const obs = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting
        if (visible && !id) id = requestAnimationFrame(orbitar)
      })
      obs.observe(el)
      function orbitar(t) {
        id = 0
        if (!visible || document.hidden) return
        if (t - previo > 33) {
          previo = t
          const s = t / 1000
          const scroll = Math.min(1, window.scrollY / 400)
          const x = Math.sin(s * 0.7) * 0.75
          const y = Math.cos(s * 0.5) * 0.45 + scroll * 0.6
          el.style.setProperty('--mx', x.toFixed(3))
          el.style.setProperty('--my', y.toFixed(3))
          el.style.setProperty('--ry', `${x * 22}deg`)
          el.style.setProperty('--rx', `${-y * 16}deg`)
        }
        id = requestAnimationFrame(orbitar)
      }
      const reanudar = () => { if (!document.hidden && visible && !id) id = requestAnimationFrame(orbitar) }
      document.addEventListener('visibilitychange', reanudar)
      id = requestAnimationFrame(orbitar)
      return () => {
        obs.disconnect()
        document.removeEventListener('visibilitychange', reanudar)
        if (id) cancelAnimationFrame(id)
      }
    }

    // ---- Computadoras: sigue al mouse ----
    window.addEventListener('mousemove', mover, { passive: true })
    document.documentElement.addEventListener('mouseleave', salir)
    return () => {
      window.removeEventListener('mousemove', mover)
      document.documentElement.removeEventListener('mouseleave', salir)
      if (cuadro) cancelAnimationFrame(cuadro)
    }
  }, [])

  return (
    <div
      ref={ref}
      className="anim-slide-up relative mx-auto h-[20rem] w-full max-w-md overflow-hidden sm:h-[28rem] sm:overflow-visible lg:max-w-none"
      style={{ animationDelay: '250ms' }}
    >
      {/* En celular la escena se reduce para que nada se salga de la pantalla */}
      <div className="absolute inset-0 scale-[0.8] [perspective:1200px] sm:scale-100">
      {/* Resplandor detrás de la placa */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-500/20 blur-3xl" />

      <div className="escena-3d absolute inset-0">
        {/* Placa principal */}
        <Capa p={10} z={20} className="inset-0 flex items-center justify-center">
          <div className="anim-float w-[17rem] sm:w-[23rem]" style={{ animationDuration: '9s' }}>
            <Placa />
          </div>
        </Capa>

        {/* Componentes flotantes (cada uno en su capa) */}
        <Capa p={-40} z={120} className="left-[4%] top-[6%]">
          <div className="anim-float" style={{ animationDelay: '-1s' }}><Led color="#ef4444" /></div>
        </Capa>
        <Capa p={34} z={90} className="right-[2%] top-[38%]">
          <div className="anim-float" style={{ animationDelay: '-3s' }}><div className="-rotate-[25deg]"><Resistencia /></div></div>
        </Capa>
        <Capa p={-26} z={70} className="bottom-[4%] right-[12%]">
          <div className="anim-float" style={{ animationDelay: '-5s' }}><SensorUltrasonico /></div>
        </Capa>
        <Capa p={48} z={140} className="left-[10%] bottom-[16%]">
          <div className="anim-float" style={{ animationDelay: '-2s' }}><div className="rotate-12"><Servo /></div></div>
        </Capa>
        <Capa p={-52} z={160} className="right-[26%] top-[2%]">
          <div className="anim-float" style={{ animationDelay: '-4s' }}><Led color="#22c55e" /></div>
        </Capa>

        {/* Tarjetas del sistema */}
        <Capa p={22} z={110} className="-right-1 top-2 hidden sm:block">
          <div className="vidrio-fuerte rounded-2xl px-4 py-3">
            <p className="text-xs text-slate-400">Préstamos pendientes</p>
            <p className="text-2xl font-extrabold text-amber-300">16</p>
          </div>
        </Capa>
        <Capa p={-30} z={150} className="-left-1 bottom-0">
          <div className="vidrio-fuerte flex items-center gap-3 rounded-2xl px-4 py-3">
            <CircleCheck size={20} className="text-emerald-300" />
            <div>
              <p className="text-sm font-semibold text-white">Devolución registrada</p>
              <p className="text-xs text-slate-400">Stock repuesto</p>
            </div>
          </div>
        </Capa>
        <Capa p={16} z={80} className="bottom-[30%] right-0 hidden sm:block">
          <div className="rounded-full bg-linear-to-r from-violet-500 to-sky-500 px-4 py-1.5 text-xs font-bold shadow-lg shadow-violet-900/50">
            En la nube ☁
          </div>
        </Capa>
      </div>
      </div>
    </div>
  )
}
