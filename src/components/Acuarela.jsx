import { useMemo } from 'react'

function azar(semilla) {
  let s = semilla * 9301 + 49297
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

/**
 * Fondo de acuarela tipo "tinta de alcohol": manchas del color principal con bordes
 * irregulares y destellos dorados. Va fijo detrás del contenido.
 */
export default function Acuarela({ color = '#9BB3CF', semilla = 3 }) {
  const { manchas, oro } = useMemo(() => {
    const r = azar(semilla)
    // Manchas arriba (franja) y en las esquinas de abajo
    const zonas = [
      [10, 4, 34, 15], [34, 0, 30, 11], [60, 5, 34, 14], [88, 2, 26, 16],
      [-6, 84, 20, 12], [8, 98, 30, 9], [104, 80, 18, 14], [86, 99, 28, 8],
    ]
    const manchas = []
    zonas.forEach(([x, y, rx, ry], i) => {
      for (let k = 0; k < 3; k++) {
        manchas.push({
          x: x + (r() - 0.5) * 10, y: (y + (r() - 0.5) * 6) * 2,
          rx: rx * (0.6 + r() * 0.5), ry: ry * 2 * (0.6 + r() * 0.5),
          tono: k, op: 0.32 + r() * 0.3, giro: (r() - 0.5) * 50, i,
        })
      }
    })
    // Brillos: destellos de 4 puntas y polvito de luz, más en las zonas de acuarela
    const oro = Array.from({ length: 64 }, (_, i) => {
      const arriba = r() < 0.6
      return {
        x: r() * 100,
        y: (arriba ? r() * 30 : 66 + r() * 34) * 2,
        t: i % 3 === 0 ? 1.3 + r() * 2 : 0.25 + r() * 0.5,
        estrella: i % 3 === 0,
        op: 0.55 + r() * 0.45,
        retraso: (r() * 4).toFixed(2),
        dur: (1.3 + r() * 1.7).toFixed(2),
        sube: i % 4 === 1,
      }
    })
    return { manchas, oro }
  }, [semilla])

  const tonos = [
    `color-mix(in srgb, ${color} 85%, #5D7699)`,
    `color-mix(in srgb, ${color} 75%, #ffffff)`,
    `color-mix(in srgb, ${color} 45%, #ffffff)`,
  ]

  const capa = (clase, vb, alinear) => (
    <svg className={`acuarela ${clase}`} viewBox={vb} preserveAspectRatio={`${alinear} slice`} aria-hidden>
      <defs>
        <filter id="acuarela-borde" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="4" seed={semilla} result="ruido" />
          <feDisplacementMap in="SourceGraphic" in2="ruido" scale="11" />
          <feGaussianBlur stdDeviation="0.25" />
        </filter>
        <filter id="acuarela-suave"><feGaussianBlur stdDeviation="1" /></filter>
        <radialGradient id="acuarela-brillo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".45" stopColor="#FFF8E6" />
          <stop offset="1" stopColor="#F3E6C4" stopOpacity="0" />
        </radialGradient>
        <filter id="acuarela-luz" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation=".35" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <g filter="url(#acuarela-suave)">
        {manchas.filter((m) => m.tono === 2).map((m, i) => (
          <ellipse key={`s${i}`} cx={m.x} cy={m.y} rx={m.rx * 1.25} ry={m.ry * 1.25} fill={tonos[2]} opacity={m.op * 0.6} transform={`rotate(${m.giro} ${m.x} ${m.y})`} />
        ))}
      </g>
      <g filter="url(#acuarela-borde)">
        {manchas.filter((m) => m.tono < 2).map((m, i) => (
          <ellipse key={`b${i}`} cx={m.x} cy={m.y} rx={m.rx} ry={m.ry} fill={tonos[m.tono]} opacity={m.op * (m.tono ? 0.8 : 0.55)}
            stroke={tonos[0]} strokeOpacity=".35" strokeWidth=".35" transform={`rotate(${m.giro} ${m.x} ${m.y})`} />
        ))}
      </g>
      <g filter="url(#acuarela-luz)">
        {oro.map((o, i) => o.estrella ? (
          <path key={`o${i}`} className="brillo" style={{ animationDelay: `${o.retraso}s`, animationDuration: `${o.dur}s`, transformOrigin: `${o.x}px ${o.y}px` }}
            d={`M${o.x} ${o.y - o.t} Q${o.x + o.t * 0.14} ${o.y - o.t * 0.14} ${o.x + o.t} ${o.y} Q${o.x + o.t * 0.14} ${o.y + o.t * 0.14} ${o.x} ${o.y + o.t} Q${o.x - o.t * 0.14} ${o.y + o.t * 0.14} ${o.x - o.t} ${o.y} Q${o.x - o.t * 0.14} ${o.y - o.t * 0.14} ${o.x} ${o.y - o.t} Z`}
            fill="#FFFDF6" opacity={o.op} />
        ) : (
          <circle key={`o${i}`} className={`brillo suave${o.sube ? ' sube' : ''}`} style={{ animationDelay: `${o.retraso}s`, animationDuration: `${o.dur}s` }}
            cx={o.x} cy={o.y} r={o.t} fill="url(#acuarela-brillo)" opacity={o.op} />
        ))}
      </g>
    </svg>
  )

  // Dos capas: la franja de arriba pegada arriba y la de abajo pegada abajo,
  // así se ve bien en teléfono, iPad horizontal y computadora
  return (
    <>
      {capa('arriba', '0 0 100 46', 'xMidYMin')}
      {capa('abajo', '0 154 100 46', 'xMidYMax')}
    </>
  )
}
