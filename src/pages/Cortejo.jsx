import { useMemo, useState } from 'react'
import { useDatos } from '../lib/data'
import { Chips } from '../components/ui'

// Azules que Alicia está comparando para el color principal
export const AZULES = [
  { clave: 'dusty', nombre: 'Dusty blue', hex: '#8699AB', pantone: '16-4013 TCX Ashley Blue', nota: 'Gris azulado, elegante y sobrio. Combina con todo y se ve muy bien en fotos.' },
  { clave: 'hydrangea', nombre: 'Hydrangea blue', hex: '#92A8D1', pantone: '15-3919 TCX Serenity', nota: 'Azul de hortensia, más vivo y romántico, con un toque lila. Se nota más de lejos.' },
]

const PIEL = ['#E9C4A6', '#D7A989', '#C69274', '#F0CFB4', '#B98266', '#E2B595', '#CF9E7E', '#EBC9AC', '#C48B6B', '#DDB08F']
const PELO = ['#3B2A22', '#5A3C2A', '#2A1E19', '#7A5236', '#3F2B20', '#6B4630', '#2E211B', '#8A6142', '#4A3226', '#3A2A20']

// Una figura sencilla con vestido largo
function Figura({ x, color, piel, pelo, novia, nombre, alto = 1 }) {
  const s = alto
  return (
    <g transform={`translate(${x} ${novia ? 6 : 14}) scale(${s})`}>
      {novia && <path d="M-15 10 Q0 -6 15 10 L26 120 Q0 126 -26 120 Z" fill="#ffffff" opacity=".55" />}
      <ellipse cx="0" cy="12" rx="9.5" ry="11" fill={pelo} />
      <circle cx="0" cy="13" r="8" fill={piel} />
      <path d="M-9 10 Q0 -2 9 10 Q6 4 0 4 Q-6 4 -9 10Z" fill={pelo} />
      <rect x="-2.6" y="20" width="5.2" height="6" fill={piel} />
      <path d={novia
        ? 'M-9 26 Q0 23 9 26 L11 48 L30 128 Q0 136 -30 128 L-11 48 Z'
        : 'M-8 26 Q0 23 8 26 L9 48 L21 128 Q0 133 -21 128 L-9 48 Z'}
        fill={color} stroke={novia ? '#E4DED6' : 'rgba(0,0,0,.08)'} strokeWidth="1" />
      <path d={novia ? 'M-11 48 Q0 52 11 48' : 'M-9 48 Q0 51 9 48'} fill="none" stroke="rgba(0,0,0,.10)" strokeWidth="1.2" />
      <path d="M-8 28 L-13 60 M8 28 L13 60" stroke={piel} strokeWidth="3.4" strokeLinecap="round" />
      {novia && <><circle cx="0" cy="62" r="8" fill="#F3CDC4" /><circle cx="-5" cy="58" r="4" fill="#F9D38B" /><circle cx="5" cy="59" r="4" fill="#C9C8B2" /></>}
      {!novia && <circle cx="0" cy="61" r="4.5" fill="#fff" opacity=".85" />}
      {nombre && <text x="0" y="146" textAnchor="middle" fontSize="9" fill="#6E695F" fontFamily="Nunito Sans, sans-serif">{nombre}</text>}
    </g>
  )
}

/** 9 bridesmaids + la novia de blanco al centro */
export function Escena({ colores, nombres = [], fondo = "#FBF8F4", alto = 166 }) {
  const n = colores.length
  const izq = Math.floor(n / 2)
  const ancho = 34
  const total = (n + 1) * ancho + 30
  const figuras = []
  let k = 0
  for (let i = 0; i < n + 1; i++) {
    const x = 30 + i * ancho
    if (i === izq) figuras.push(<Figura key="novia" x={x} color="#FFFFFF" piel={PIEL[3]} pelo={PELO[1]} novia nombre="Alicia" alto={1.06} />)
    else { figuras.push(<Figura key={i} x={x} color={colores[k]} piel={PIEL[k % PIEL.length]} pelo={PELO[k % PELO.length]} nombre={nombres[k]} />); k++ }
  }
  return (
    <svg viewBox={`0 0 ${total} ${alto}`} className="cortejo-svg" role="img" aria-label="Simulación del cortejo">
      <rect x="0" y="0" width={total} height={alto} rx="14" fill={fondo} />
      <ellipse cx={total / 2} cy={alto - 14} rx={total / 2 - 10} ry="8" fill="rgba(0,0,0,.05)" />
      {figuras}
    </svg>
  )
}

export default function Cortejo({ paleta, onUsarPrincipal }) {
  const d = useDatos()
  const N = 9
  const nombres = Array.from({ length: N }, (_, i) => (d.damas[i]?.nombre || '').split(' ')[0] || '')
  const principal = paleta.find((c) => c.rol === 'principal') || paleta[0]
  const [modo, setModo] = useState('asignados')

  const opciones = [
    { valor: 'asignados', label: 'Como las asignaste' },
    { valor: 'mezcla', label: 'Mezcla de la paleta' },
    ...paleta.map((c) => ({ valor: c.id, label: `Todas ${c.nombre.toLowerCase()}` })),
  ]

  const colores = useMemo(() => {
    const porId = Object.fromEntries(paleta.map((c) => [c.id, c.hex]))
    const base = principal?.hex || '#CAD2DB'
    if (modo === 'asignados') return Array.from({ length: N }, (_, i) => porId[d.damas[i]?.color_id] || base)
    if (modo === 'mezcla') {
      const sec = paleta.filter((c) => c.rol !== 'principal').map((c) => c.hex)
      // Principal en el centro y los secundarios hacia afuera, en espejo
      const orden = [base, ...(sec.length ? sec : [base])]
      return Array.from({ length: N }, (_, i) => orden[Math.abs(i - Math.floor(N / 2)) % orden.length])
    }
    return Array(N).fill(porId[modo] || base)
  }, [modo, paleta, d.damas, principal])

  return (
    <>
      <section className="tarjeta">
        <h3>¿Cuál azul como principal?</h3>
        <p className="ayuda">Las 9 chicas con ese azul y tú de blanco al centro. Los colores en pantalla son aproximados.</p>
        {[{ clave: 'actual', nombre: `${principal?.nombre || 'Celeste'} (el actual)`, hex: principal?.hex || '#CAD2DB', pantone: principal?.pantone, nota: 'El de la imagen: muy suave, casi gris perla.' }, ...AZULES].map((a) => (
          <div key={a.clave} className="cortejo-opcion">
            <div className="fila-entre">
              <b><span className="dm-punto" style={{ background: a.hex }} /> {a.nombre}</b>
              <small className="meta">{a.pantone ? `Pantone ${a.pantone}` : a.hex}</small>
            </div>
            <Escena colores={Array(N).fill(a.hex)} />
            <p className="detalle">{a.nota}</p>
            {a.clave !== 'actual' && (
              <button className="btn secundario" onClick={() => onUsarPrincipal(a)}>Usar {a.nombre} como principal</button>
            )}
          </div>
        ))}
      </section>

      <section className="tarjeta">
        <h3>Así se vería el cortejo</h3>
        <p className="ayuda">Cambia los colores de la paleta o el color de cada chica y esto se actualiza solo.</p>
        <Chips valor={modo} onCambio={setModo} opciones={opciones} />
        <Escena colores={colores} nombres={nombres} />
      </section>
    </>
  )
}
