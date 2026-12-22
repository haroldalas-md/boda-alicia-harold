import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { FECHA_BODA, diasHasta } from '../lib/format'
import { urlFotoDama } from '../lib/files'
import DamasPropuesta from './DamasPropuesta'
import VistaCarta from './DamasCarta'
import { MuroVestidos } from './Vestidos'
import { AgendaDamas, Celebracion, ChecklistDamas } from './DamasExtras'
import Hortensia, { HortensiasSeparador } from '../components/Hortensia'

// Texto oscuro o claro según qué tan claro es el color
function tinta(hex) {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#3B3A36' : '#ffffff'
}

// Fondo de acuarela hecho con los colores de la paleta
function fondoAcuarela(lista) {
  const paleta = lista.map((c) => c.hex)
  if (!paleta.length) return '#FBFCFE'
  // El principal (celeste) domina; los secundarios solo como toques suaves
  const [p, ...sec] = paleta
  const grandes = ['8% 6%', '95% 38%', '20% 78%', '85% 100%'].map((pos) => `radial-gradient(circle at ${pos}, ${p}E6 0, ${p}00 55%)`)
  const toques = ['88% 6%', '4% 44%', '60% 62%'].map((pos, i) => sec[i] ? `radial-gradient(circle at ${pos}, ${sec[i]}59 0, ${sec[i]}00 24%)` : null).filter(Boolean)
  return [...toques, ...grandes, `color-mix(in srgb, ${p} 22%, #FBFCFE)`].join(',')
}

function Muestra({ c, grande, mio }) {
  const [copiado, setCopiado] = useState(false)
  async function copiar() {
    try {
      await navigator.clipboard.writeText(c.pantone ? `${c.nombre} · Pantone ${c.pantone} · ${c.hex}` : `${c.nombre} · ${c.hex}`)
      setCopiado(true); setTimeout(() => setCopiado(false), 1500)
    } catch { /* sin portapapeles */ }
  }
  return (
    <button className={`dm-muestra ${grande ? 'grande' : ''} ${mio ? 'mio' : ''}`} onClick={copiar} aria-label={`Copiar ${c.nombre}`}>
      <span className="dm-papel" style={{ background: c.hex, color: tinta(c.hex) }}>
        {mio && <em>Tu color 💐</em>}
      </span>
      <span className="dm-nombre">{c.nombre}</span>
      {c.pantone && <span className="dm-pantone">Pantone {c.pantone}</span>}
      <span className="dm-hex">{copiado ? '✓ Copiado' : c.hex}</span>
      {c.nota && <span className="dm-nota">{c.nota}</span>}
    </button>
  )
}

/** Página que ven las bridesmaids. `datos` permite verla como vista previa desde la app. */
export default function DamasLink({ token, datos, onCerrar }) {
  const [v, setV] = useState(datos ?? undefined)
  const [carta, setCarta] = useState(false)
  const [fiesta, setFiesta] = useState(null)

  useEffect(() => {
    if (datos) { setV(datos); return }
    supabase.rpc('damas_obtener', { p_token: token }).then(({ data, error }) => setV(error ? null : data))
  }, [token, datos])

  if (v === undefined) return <div className="dm centro"><p className="dm-cargando">Abriendo…</p></div>
  if (v === null) return (
    <div className="dm centro">
      <div className="dm-flor">💐</div>
      <p>No encontramos este enlace. Revisa que esté completo o escríbele a Alicia.</p>
    </div>
  )

  const llaveSi = `dm-si-${token || 'previa'}`
  const verFiesta = fiesta ?? (!!v.si_en && !datos && (() => { try { return !localStorage.getItem(llaveSi) } catch { return true } })())
  function entrar() {
    setFiesta(false)
    try { localStorage.setItem(llaveSi, '1') } catch { /* sin almacenamiento */ }
    window.scrollTo(0, 0)
  }

  if (v.etapa === 'propuesta') return (
    <>
      {onCerrar && <button className="dm-cerrar flotante" onClick={onCerrar}>✕ Cerrar vista previa</button>}
      <DamasPropuesta v={v} token={token} previa={!!datos} />
    </>
  )

  const paleta = v.paleta || []
  const principal = paleta.find((c) => c.rol === 'principal')
  const secundarios = paleta.filter((c) => c.rol !== 'principal')
  const azul = principal?.hex || '#9BB3CF'
  const salvia = paleta.find((c) => /salvia|sage|verde/i.test(c.nombre))?.hex || '#9CAF88'
  const cfg = v.config || {}
  const nombre = (v.nombre || '').split(' ')[0]
  const dias = diasHasta(FECHA_BODA)
  const porId = Object.fromEntries(paleta.map((c) => [c.id, c]))
  const lineas = (t) => (t || '').split('\n').map((x) => x.trim()).filter(Boolean)
  const si = lineas(cfg.damas_si)
  const no = lineas(cfg.damas_no)

  return (
    <div className="dm" style={{ background: fondoAcuarela(paleta), '--principal': paleta[0]?.hex || '#CAD2DB' }}>
      {onCerrar && <button className="dm-cerrar" onClick={onCerrar}>✕ Cerrar vista previa</button>}

      <header className="dm-hero">
        <Hortensia color={azul} hoja={salvia} semilla={2} className="hz-esq hz-izq" />
        <Hortensia color={azul} hoja={salvia} semilla={6} className="hz-esq hz-der" />
        <p className="dm-caps aparece d1">{v.rol === 'Maid of honor' ? 'Maid of honor' : 'Bridesmaids'}</p>
        <h1 className="aparece d2">Hola, {nombre}</h1>
        <div className="dm-cinta aparece d3">
          {paleta.slice(0, 6).map((c) => <span key={c.id} style={{ background: c.hex }} />)}
        </div>
        <p className="dm-sub aparece d3">Alicia &amp; Harold · 24 · 04 · 2027</p>
        <p className="dm-dias aparece d4"><b>{dias}</b> días para el gran día</p>
      </header>

      <main className="dm-cuerpo">
        {cfg.damas_bienvenida && (
          <section className="dm-tarjeta dm-carta aparece d4">
            {lineas(cfg.damas_bienvenida).map((l, i) => <p key={i}>{l}</p>)}
          </section>
        )}

        {v.color_id && porId[v.color_id] && (
          <section className="dm-tarjeta dm-tuyo aparece d5" style={{ background: porId[v.color_id].hex, color: tinta(porId[v.color_id].hex) }}>
            <p className="dm-caps">Tu color</p>
            <h2>{porId[v.color_id].nombre}</h2>
            {porId[v.color_id].pantone && <p>Pantone {porId[v.color_id].pantone}</p>}
          </section>
        )}

        <section className="dm-tarjeta">
          <h2>Nuestros colores</h2>
          {principal && (
            <>
              <p className="dm-caps oscuro">Color principal</p>
              <Muestra c={principal} grande mio={principal.id === v.color_id} />
            </>
          )}
          {secundarios.length > 0 && (
            <>
              <p className="dm-caps oscuro">Colores que lo acompañan</p>
              <div className="dm-grid">
                {secundarios.map((c) => <Muestra key={c.id} c={c} mio={c.id === v.color_id} />)}
              </div>
            </>
          )}
          <p className="dm-ayuda">Toca un color para copiar su Pantone y llevarlo a la tienda o a la costurera.</p>
        </section>

        {(si.length > 0 || no.length > 0) && (
          <section className="dm-tarjeta">
            <h2>Para inspirarnos</h2>
            <div className="dm-sino">
              {si.length > 0 && (
                <div>
                  <p className="dm-caps oscuro">Sí ✨</p>
                  <ul>{si.map((x, i) => <li key={i}>{x}</li>)}</ul>
                </div>
              )}
              {no.length > 0 && (
                <div>
                  <p className="dm-caps oscuro">Mejor no</p>
                  <ul>{no.map((x, i) => <li key={i}>{x}</li>)}</ul>
                </div>
              )}
            </div>
          </section>
        )}

        {(v.vestidos || []).length > 0 && (
          <section className="dm-tarjeta">
            <h2>Ideas de vestidos</h2>
            <p className="dm-ayuda">Toca una para verla en Pinterest. Las de ⭐ son las favoritas de Alicia.</p>
            <MuroVestidos vestidos={v.vestidos} paleta={paleta} />
          </section>
        )}

        {(v.fotos || []).length > 0 && (
          <section className="dm-tarjeta">
            <h2>Nuestra historia</h2>
            <div className="dm-fotos">
              {v.fotos.map((f, i) => (
                <figure key={i} style={{ '--giro': `${(i % 2 ? 1 : -1) * (1 + (i % 3))}deg` }}>
                  <img src={urlFotoDama(f.path)} alt="" loading="lazy" />
                  {f.pie && <figcaption>{f.pie}</figcaption>}
                </figure>
              ))}
            </div>
          </section>
        )}

        <AgendaDamas agenda={v.agenda} />

        <ChecklistDamas tareas={v.tareas} token={token} previa={!!datos} />

        <button className="dm-boton-carta" onClick={() => setCarta(true)}>💌 Ver mi carta con todos los detalles</button>
        {v.si_en && <button className="dm-boton-carta" onClick={() => setFiesta(true)}>💍 Ver mi tarjeta de propuesta</button>}

        {(v.grupo || []).length > 1 && (
          <section className="dm-tarjeta">
            <h2>Las chicas</h2>
            <ul className="dm-grupo">
              {v.grupo.map((g, i) => (
                <li key={i}>
                  <span className="dm-punto" style={{ background: porId[g.color_id]?.hex || '#E8E2DA' }} />
                  <span>{g.nombre}</span>
                  {g.rol === 'Maid of honor' && <small>Maid of honor</small>}
                </li>
              ))}
            </ul>
          </section>
        )}

        <HortensiasSeparador color={azul} hoja={salvia} />
        <p className="dm-pie">Con cariño,<span>Alicia</span></p>
      </main>
      {verFiesta && <Celebracion v={v} cfg={cfg} paleta={paleta} onEntrar={entrar} />}
      {carta && <VistaCarta dama={{ nombre: v.nombre, color_id: v.color_id, carta: v.carta }} cfg={cfg} paleta={paleta} onCerrar={() => setCarta(false)} />}
    </div>
  )
}
