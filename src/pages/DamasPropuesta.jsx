import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { urlFotoDama } from '../lib/files'
import Hortensia from '../components/Hortensia'

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export function fechaBonita(iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  const f = new Date(y, m - 1, d)
  const t = `${DIAS[f.getDay()]} ${d} de ${MESES[m - 1]}`
  return t[0].toUpperCase() + t.slice(1)
}

function fondo(paleta) {
  // El principal (celeste) domina; los secundarios solo como toques suaves
  const [p, ...sec] = paleta
  const grandes = ['8% 6%', '95% 38%', '20% 78%', '85% 100%'].map((pos) => `radial-gradient(circle at ${pos}, ${p}E6 0, ${p}00 55%)`)
  const toques = ['88% 6%', '4% 44%', '60% 62%'].map((pos, i) => sec[i] ? `radial-gradient(circle at ${pos}, ${sec[i]}59 0, ${sec[i]}00 24%)` : null).filter(Boolean)
  return [...toques, ...grandes, `color-mix(in srgb, ${p} 22%, #FBFCFE)`].join(',')
}

/** Historia tipo "stories": fotos y mensajes de Alicia → invitación a verse en persona */
export default function DamasPropuesta({ v, token, previa }) {
  const nombre = (v.nombre || '').split(' ')[0]
  const paleta = (v.paleta || []).map((x) => (typeof x === 'string' ? x : x.hex))
  const pasos = useMemo(() => {
    const msgs = (v.mensajes || []).filter((m) => m && m.trim())
    const fotos = v.fotos || []
    const lista = [{ tipo: 'inicio' }]
    const n = Math.max(msgs.length, fotos.length)
    for (let i = 0; i < n; i++) {
      if (msgs[i]) lista.push({ tipo: 'mensaje', texto: msgs[i] })
      if (fotos[i]) lista.push({ tipo: 'foto', ...fotos[i] })
    }
    lista.push({ tipo: 'final' })
    return lista
  }, [v])
  const [i, setI] = useState(0)
  const [confirmo, setConfirmo] = useState(v.confirmo_en)
  const paso = pasos[i]
  const azul = paleta[0] || '#9BB3CF'
  const salvia = '#9CAF88'

  // Precargar fotos
  useEffect(() => { (v.fotos || []).forEach((f) => { const im = new Image(); im.src = urlFotoDama(f.path) }) }, [v.fotos])

  const siguiente = () => setI((x) => Math.min(x + 1, pasos.length - 1))
  const anterior = () => setI((x) => Math.max(x - 1, 0))
  function tocar(e) {
    if (paso.tipo === 'final') return
    const x = e.clientX / window.innerWidth
    if (x < 0.3 && i > 0) anterior(); else siguiente()
  }

  async function confirmar() {
    if (previa) { setConfirmo(new Date().toISOString()); return }
    const { data } = await supabase.rpc('damas_confirmar', { p_token: token })
    setConfirmo(data || new Date().toISOString())
  }

  const r = v.reunion || {}

  return (
    <div className="pp" style={{ background: fondo(paleta.length ? paleta : ['#CAD2DB', '#F3CDC4', '#F9D38B']), '--principal': paleta[0] || '#CAD2DB' }} onClick={tocar}>
      {i > 0 && (
        <div className="pp-barras">
          {pasos.slice(1).map((_, k) => <span key={k} className={k < i ? 'llena' : ''} />)}
        </div>
      )}

      {paso.tipo === 'inicio' && (
        <div className="pp-centro" key="inicio">
          <Hortensia color={azul} hoja={salvia} semilla={4} className="pp-hz aparece d1" />
          <p className="pp-caps aparece d1">para ti</p>
          <h1 className="aparece d2">{nombre}</h1>
          <div className="pp-cinta aparece d3">{paleta.slice(0, 6).map((h, k) => <span key={k} style={{ background: h }} />)}</div>
          <p className="pp-sub aparece d3">Te preparé algo con mucho cariño</p>
          <p className="pp-toca aparece d4">toca para empezar ♡</p>
        </div>
      )}

      {paso.tipo === 'mensaje' && (
        <div className="pp-centro" key={`m${i}`}>
          <p className="pp-mensaje entra">{paso.texto}</p>
          <p className="pp-toca suave">toca para seguir ›</p>
        </div>
      )}

      {paso.tipo === 'foto' && (
        <div className="pp-centro" key={`f${i}`}>
          <figure className="pp-polaroid entra">
            <div className="pp-marco"><img src={urlFotoDama(paso.path)} alt="" /></div>
            <Hortensia color={azul} hoja={salvia} semilla={i} className="pp-hz-foto" />
            {paso.pie && <figcaption>{paso.pie}</figcaption>}
          </figure>
        </div>
      )}

      {paso.tipo === 'final' && (
        <div className="pp-centro" key="final">
          <p className="pp-caps entra">{nombre}</p>
          <p className="pp-mensaje entra">{r.texto || 'Tengo algo muy especial que preguntarte, y quiero hacerlo en persona. ¿Nos vemos?'}</p>
          {(r.fecha || r.hora || r.lugar) && (
            <div className="pp-cita entra">
              {r.fecha && <p className="pp-fecha">{fechaBonita(r.fecha)}</p>}
              {r.hora && <p>{r.hora}</p>}
              {r.lugar && <p className="pp-lugar">{r.lugar}</p>}
            </div>
          )}
          {confirmo ? (
            <p className="pp-listo entra">¡te espero! ♡</p>
          ) : (
            <button className="pp-boton entra" onClick={(e) => { e.stopPropagation(); confirmar() }}>¡ahí estaré! ♡</button>
          )}
          <button className="pp-otra" onClick={(e) => { e.stopPropagation(); setI(0) }}>↺ Ver otra vez</button>
          <div className="pp-hz-trio" aria-hidden>
            <Hortensia color={azul} hoja={salvia} semilla={8} hojas={false} />
            <Hortensia color={azul} hoja={salvia} semilla={3} />
            <Hortensia color={azul} hoja={salvia} semilla={12} hojas={false} />
          </div>
          <p className="pp-firma">con amor,<span>Alicia</span></p>
        </div>
      )}
    </div>
  )
}
