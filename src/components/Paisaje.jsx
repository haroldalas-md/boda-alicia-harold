import { useMemo } from 'react'
import Hortensia from './Hortensia'

function azar(semilla) {
  let s = semilla * 9301 + 49297
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

/**
 * Paisaje en acuarela: cielo celeste, montañas azuladas, lago y pradera con hortensias.
 * `variante="cielo"` es solo cielo + seto de hortensias (para el frente del sobre).
 */
export default function Paisaje({ color = '#8ABAD3', variante = 'completo', className = '' }) {
  const arbustos = useMemo(() => {
    const r = azar(variante === 'cielo' ? 7 : 3)
    return Array.from({ length: variante === 'cielo' ? 14 : 9 }, (_, i) => ({
      x: (i / (variante === 'cielo' ? 13 : 8)) * 100 + (r() - 0.5) * 6,
      tam: 15 + r() * 10,
      semilla: 1 + Math.floor(r() * 14),
      bajar: r() * 4,
    }))
  }, [variante])
  const id = `pz-${variante}`
  return (
    <div className={`paisaje ${className}`} aria-hidden>
      <svg viewBox="0 0 100 180" preserveAspectRatio="xMidYMid slice" className="paisaje-svg">
        <defs>
          <linearGradient id={`${id}-cielo`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={`color-mix(in srgb, ${color} 75%, #ffffff)`} />
            <stop offset={variante === 'cielo' ? '.55' : '.42'} stopColor={`color-mix(in srgb, ${color} 30%, #E9DDEB)`} />
            <stop offset="1" stopColor="#F5E6E1" />
          </linearGradient>
          <filter id={`${id}-agua`} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed="4" />
            <feDisplacementMap in="SourceGraphic" scale="5" result="d" />
            <feGaussianBlur in="d" stdDeviation=".45" />
          </filter>
          <filter id={`${id}-nube`}><feGaussianBlur stdDeviation="3" /></filter>
          <filter id={`${id}-papel`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="2" />
            <feColorMatrix values="0 0 0 0 .45 0 0 0 0 .45 0 0 0 0 .5 0 0 0 .12 0" />
          </filter>
        </defs>
        <rect width="100" height="180" fill={`url(#${id}-cielo)`} />
        <g filter={`url(#${id}-nube)`} opacity=".8">
          <ellipse cx="22" cy="22" rx="24" ry="9" fill="#fff" />
          <ellipse cx="78" cy="14" rx="20" ry="7" fill="#fff" opacity=".8" />
          <ellipse cx="60" cy="40" rx="26" ry="6" fill="#fff" opacity=".6" />
        </g>
        {variante === 'completo' && (
          <g filter={`url(#${id}-agua)`}>
            <path d="M-5 104 L14 86 L26 92 L42 78 L58 90 L70 84 L84 94 L105 88 L105 112 L-5 112 Z" fill={`color-mix(in srgb, ${color} 45%, #7486A6)`} opacity=".75" />
            <path d="M-5 108 L10 98 L24 102 L36 94 L52 104 L66 98 L80 106 L105 100 L105 116 L-5 116 Z" fill={`color-mix(in srgb, ${color} 40%, #56688A)`} opacity=".8" />
            <path d="M-5 100 L18 84 L30 90 L46 74 L60 86 L74 80 L88 90 L105 84 L105 96 L-5 104 Z" fill="#ffffff" opacity=".28" />
            <rect x="-5" y="112" width="110" height="20" fill={`color-mix(in srgb, ${color} 60%, #ffffff)`} />
            {[116, 120, 124, 128].map((y, i) => (
              <path key={y} d={`M${-5 + i * 7} ${y} q 8 -1.2 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0`} stroke="#fff" strokeWidth=".5" fill="none" opacity=".75" />
            ))}
            <path d="M-5 130 Q 30 124 60 128 T 105 126 L105 185 L-5 185 Z" fill="#A9C79A" />
            <path d="M-5 140 Q 40 134 70 140 T 105 138 L105 185 L-5 185 Z" fill="#8FB583" opacity=".8" />
          </g>
        )}
        {variante === 'cielo' && (
          <g filter={`url(#${id}-agua)`}>
            <path d="M-5 150 Q 50 146 105 150 L105 185 L-5 185 Z" fill="#7FA673" />
          </g>
        )}
        <rect width="100" height="180" filter={`url(#${id}-papel)`} />
      </svg>
      <div className={`paisaje-seto ${variante}`}>
        {arbustos.map((a, i) => (
          <Hortensia
            key={i}
            color={color}
            semilla={a.semilla}
            hojas={i % 2 === 0}
            style={{ left: `${a.x}%`, width: `${a.tam}%`, bottom: `${a.bajar}%` }}
            className="paisaje-flor"
          />
        ))}
      </div>
    </div>
  )
}
