import { useMemo } from 'react'

function azar(semilla) {
  let s = semilla * 9301 + 49297
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

/**
 * Ramita de eucalipto en acuarela: un tallo curvo con hojitas en pares.
 * Va de abajo (0) hacia arriba; se gira con CSS para acomodarla.
 */
export default function Ramita({ semilla = 1, hojas = 9, color = '#9CAF88', className = '', style }) {
  const forma = useMemo(() => {
    const r = azar(semilla)
    const curva = (r() - 0.5) * 30
    const lista = []
    for (let i = 0; i < hojas; i++) {
      const t = (i + 1) / (hojas + 1)
      // punto sobre la curva cuadrática (50,120) → (50+curva,60) → (50,4)
      const x = (1 - t) ** 2 * 50 + 2 * (1 - t) * t * (50 + curva) + t ** 2 * (50 + curva * 0.3)
      const y = (1 - t) ** 2 * 120 + 2 * (1 - t) * t * 60 + t ** 2 * 6
      const tam = 13 - t * 6 + r() * 3
      for (const lado of [-1, 1]) {
        lista.push({ x, y, tam, giro: lado * (52 + r() * 20) - t * 8, op: 0.55 + r() * 0.35, tono: r() })
      }
    }
    return { curva, lista }
  }, [semilla, hojas])

  const tonos = [`color-mix(in srgb, ${color} 85%, #3F5638)`, color, `color-mix(in srgb, ${color} 65%, #ffffff)`]
  return (
    <svg viewBox="0 0 100 124" className={`ramita ${className}`} style={style} aria-hidden>
      <path d={`M50 120 Q${50 + forma.curva} 60 ${50 + forma.curva * 0.3} 6`} stroke={tonos[0]} strokeWidth="1.1" fill="none" strokeLinecap="round" opacity=".7" />
      {forma.lista.map((h, i) => (
        <ellipse
          key={i}
          cx={h.x}
          cy={h.y - h.tam / 2}
          rx={h.tam * 0.34}
          ry={h.tam / 2}
          fill={tonos[h.tono < 0.35 ? 0 : h.tono < 0.75 ? 1 : 2]}
          opacity={h.op}
          transform={`rotate(${h.giro} ${h.x} ${h.y})`}
        />
      ))}
    </svg>
  )
}
