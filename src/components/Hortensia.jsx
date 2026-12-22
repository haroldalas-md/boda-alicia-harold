import { useMemo } from 'react'

// Generador pseudoaleatorio con semilla: la misma flor se dibuja igual cada vez
function azar(semilla) {
  let s = semilla * 9301 + 49297
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

const mezcla = (hex, con, pct) => `color-mix(in srgb, ${hex} ${pct}%, ${con})`

/**
 * Hortensia dibujada en SVG: un ramillete de florecitas de 4 pétalos formando una bola,
 * con hojas color salvia. Toma el color principal de la boda.
 */
export default function Hortensia({ color = '#9BB3CF', hoja = '#9CAF88', semilla = 1, hojas = true, className = '', style }) {
  const { flores, listaHojas } = useMemo(() => {
    const r = azar(semilla)
    const flores = []
    // Bola: anillos concéntricos, las de atrás más oscuras y pequeñas
    const capas = [
      { n: 15, radio: 37, tam: 9, tono: 0 },
      { n: 11, radio: 26, tam: 10, tono: 1 },
      { n: 7, radio: 14, tam: 10.5, tono: 2 },
      { n: 2, radio: 4, tam: 11, tono: 3 },
    ]
    capas.forEach((c) => {
      for (let i = 0; i < c.n; i++) {
        const a = (i / c.n) * Math.PI * 2 + r() * 0.6
        const d = c.radio * (0.85 + r() * 0.25)
        flores.push({
          x: 60 + Math.cos(a) * d,
          y: 54 + Math.sin(a) * d * 0.9,
          tam: c.tam * (0.85 + r() * 0.3),
          giro: r() * 90,
          tono: c.tono,
          variante: r(),
        })
      }
    })
    const listaHojas = [
      { x: 40, y: 84, giro: -62, largo: 42 },
      { x: 82, y: 86, giro: 58, largo: 38 },
      { x: 58, y: 92, giro: -12, largo: 30 },
    ]
    return { flores, listaHojas }
  }, [semilla])

  // Tonos: atrás más intenso, adelante más claro; algunas con un toque lila
  const tonos = [mezcla(color, '#3E557A', 72), mezcla(color, '#ffffff', 88), mezcla(color, '#ffffff', 70), mezcla(color, '#ffffff', 55)]
  const lila = mezcla(color, '#B9A7D6', 60)

  return (
    <svg viewBox="-8 2 136 124" className={`hortensia ${className}`} style={style} aria-hidden>
      {hojas && listaHojas.map((h, i) => (
        <g key={i} transform={`translate(${h.x} ${h.y}) rotate(${h.giro})`}>
          <path d={`M0 0 C ${h.largo * 0.42} -${h.largo * 0.3}, ${h.largo * 0.38} -${h.largo * 0.8}, 0 -${h.largo} C -${h.largo * 0.38} -${h.largo * 0.8}, -${h.largo * 0.42} -${h.largo * 0.3}, 0 0 Z`}
            fill={mezcla(hoja, '#4F6544', 82)} />
          <path d={`M0 -2 L0 -${h.largo * 0.9}`} stroke={mezcla(hoja, '#ffffff', 55)} strokeWidth="1" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="60" cy="54" r="38" fill={mezcla(color, '#3E557A', 60)} opacity=".22" />
      {flores.map((f, i) => {
        const relleno = f.variante > 0.86 ? lila : tonos[f.tono]
        const p = f.tam
        return (
          <g key={i} transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) rotate(${f.giro.toFixed(0)})`}>
            {[0, 90, 180, 270].map((g) => (
              <path key={g} transform={`rotate(${g})`}
                d={`M0 0 C ${p * 0.55} ${-p * 0.15}, ${p * 0.62} ${-p * 0.75}, 0 ${-p} C ${-p * 0.62} ${-p * 0.75}, ${-p * 0.55} ${-p * 0.15}, 0 0 Z`}
                fill={relleno} stroke={mezcla(color, '#3E557A', 40)} strokeOpacity=".28" strokeWidth=".5" />
            ))}
            <circle r={p * 0.13} fill={mezcla(color, '#2F4566', 45)} opacity=".7" />
          </g>
        )
      })}
    </svg>
  )
}

/** Hilera fina de tres hortensias pequeñas, para separar secciones */
export function HortensiasSeparador({ color, hoja }) {
  return (
    <div className="hortensia-sep" aria-hidden>
      <Hortensia color={color} hoja={hoja} semilla={7} hojas={false} />
      <Hortensia color={color} hoja={hoja} semilla={3} />
      <Hortensia color={color} hoja={hoja} semilla={11} hojas={false} />
    </div>
  )
}
