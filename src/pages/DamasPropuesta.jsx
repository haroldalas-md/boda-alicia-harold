import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { urlFotoDama } from '../lib/files'
import Hortensia from '../components/Hortensia'
import Acuarela from '../components/Acuarela'

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export function fechaBonita(iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  const f = new Date(y, m - 1, d)
  const t = `${DIAS[f.getDay()]} ${d} de ${MESES[m - 1]}`
  return t[0].toUpperCase() + t.slice(1)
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

  const distancia = v.modo === 'distancia'
  const palabra = v.rol === 'Maid of honor' ? 'Maid of Honor' : 'Bridesmaid'
  const [acepto, setAcepto] = useState(false)
  async function aceptar() {
    setAcepto(true)
    if (previa) return
    await supabase.rpc('damas_aceptar', { p_token: token })
    // Su mismo enlace ya es su espacio: al recargar ve la celebración
    setTimeout(() => window.location.reload(), 2600)
  }

  async function confirmar() {
    if (previa) { setConfirmo(new Date().toISOString()); return }
    const { data } = await supabase.rpc('damas_confirmar', { p_token: token })
    setConfirmo(data || new Date().toISOString())
  }

  const r = v.reunion || {}
  const tinta = `color-mix(in srgb, ${azul} 38%, #3E4E66)`
  const f = r.fecha ? (() => { const [y, m, d] = r.fecha.split('-').map(Number); return new Date(y, m - 1, d) })() : null

  return (
    <div className="pp cv" style={{ '--principal': azul, '--tinta-cv': tinta }} onClick={tocar}>
      <Acuarela color={azul} semilla={5} />
      {i > 0 && (
        <div className="pp-barras">
          {pasos.slice(1).map((_, k) => <span key={k} className={k < i ? 'llena' : ''} />)}
        </div>
      )}

      {paso.tipo === 'inicio' && (
        <div className="pp-centro" key="inicio">
          <p className="cv-caps aparece d1">para</p>
          <h1 className="cv-nombre aparece d2">{nombre}</h1>
          <p className="cv-sub aparece d3">Te preparé algo con mucho cariño</p>
          <p className="pp-toca aparece d4">toca para empezar ♡</p>
          <RamoHortensias azul={azul} salvia={salvia} />
        </div>
      )}

      {paso.tipo === 'mensaje' && (
        <div className="pp-centro" key={`m${i}`}>
          <p className="pp-mensaje cv-mensaje entra">{paso.texto}</p>
          <p className="pp-toca suave">toca para seguir ›</p>
        </div>
      )}

      {paso.tipo === 'foto' && (
        <div className="pp-centro" key={`f${i}`}>
          <figure className="pp-polaroid entra">
            <div className="pp-marco"><img src={urlFotoDama(paso.path)} alt="" /></div>
            {paso.pie && <figcaption>{paso.pie}</figcaption>}
            <Hortensia color={azul} hoja={salvia} semilla={i} className="pp-hz-foto" />
          </figure>
        </div>
      )}

      {paso.tipo === 'final' && distancia && (
        <div className="pp-centro cv-final" key="final-d">
          <p className="cv-caps entra">para</p>
          <h1 className="cv-nombre chico entra">{nombre}</h1>
          <p className="cv-texto entra">
            {v.propuesta_texto || 'Aunque nos separen kilómetros, no me imagino este día sin ti. No quería esperar a verte para preguntártelo…'}
          </p>
          <p className="cv-caps cv-pregunta-caps entra">¿Quieres ser mi</p>
          <p className="cv-pregunta grande entra">{palabra}?</p>
          {acepto ? (
            <div className="cv-acepto entra">
              <p className="pp-listo cv-listo">¡Gracias, gracias! 💙</p>
              <p className="cv-texto">{previa ? 'Aquí ella pasaría a su espacio de bridesmaid.' : 'Abriendo tu espacio…'}</p>
            </div>
          ) : (
            <>
              <button className="cv-boton entra" onClick={(e) => { e.stopPropagation(); aceptar() }}>¡Sí, acepto! 💙</button>
              <p className="cv-pequeno entra">Tómate tu tiempo; el enlace te espera ♡</p>
            </>
          )}
          <button className="pp-otra" onClick={(e) => { e.stopPropagation(); setI(0) }}>↺ Ver otra vez</button>
          <p className="cv-firma">con amor, <span>Alicia</span></p>
          <RamoHortensias azul={azul} salvia={salvia} />
        </div>
      )}

      {paso.tipo === 'final' && !distancia && (
        <div className="pp-centro cv-final" key="final">
          <p className="cv-caps entra">para</p>
          <h1 className="cv-nombre chico entra">{nombre}</h1>
          <p className="cv-texto entra">{(r.texto || 'Tengo algo muy especial que preguntarte, y quiero hacerlo en persona.').replace(/\s*¿?\s*nos vemos\s*\??\s*$/i, '')}</p>
          <p className="cv-pregunta entra">¿Nos vemos?</p>
          {f ? (
            <div className="cv-fecha entra">
              <p className="cv-mes">{MESES[f.getMonth()]}</p>
              <div className="cv-fila">
                <span className="cv-lado">{DIAS[f.getDay()]}</span>
                <b>{f.getDate()}</b>
                <span className="cv-lado">{r.hora ? `a las ${r.hora}` : '♡'}</span>
              </div>
              <p className="cv-mes">{f.getFullYear()}</p>
              {r.lugar && <p className="cv-lugar">📍 {r.lugar}</p>}
            </div>
          ) : (r.hora || r.lugar) && (
            <div className="cv-fecha entra">
              {r.hora && <p className="cv-mes">{r.hora}</p>}
              {r.lugar && <p className="cv-lugar">📍 {r.lugar}</p>}
            </div>
          )}
          {confirmo ? (
            <p className="pp-listo cv-listo entra">¡te espero! ♡</p>
          ) : (
            <button className="cv-boton entra" onClick={(e) => { e.stopPropagation(); confirmar() }}>¡ahí estaré! ♡</button>
          )}
          <button className="pp-otra" onClick={(e) => { e.stopPropagation(); setI(0) }}>↺ Ver otra vez</button>
          <p className="cv-firma">con amor, <span>Alicia</span></p>
          <RamoHortensias azul={azul} salvia={salvia} />
        </div>
      )}
    </div>
  )
}

/** Ramo de hortensias al pie de la pantalla */
function RamoHortensias({ azul, salvia }) {
  return (
    <div className="cv-ramo" aria-hidden>
      <Hortensia color={azul} hoja={salvia} semilla={9} />
      <Hortensia color={azul} hoja={salvia} semilla={4} />
      <Hortensia color={azul} hoja={salvia} semilla={13} />
      <Hortensia color={azul} hoja={salvia} semilla={2} />
      <Hortensia color={azul} hoja={salvia} semilla={7} />
    </div>
  )
}
