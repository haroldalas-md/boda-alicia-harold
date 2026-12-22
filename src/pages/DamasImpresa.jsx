import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import '@fontsource/bodoni-moda/500.css'
import '@fontsource/pinyon-script/400.css'
import { urlFotoDama } from '../lib/files'
import { useAjustes } from './Invitados'
import { Tarjeta } from './DamasTarjeta'

export const PIEZAS = [
  { valor: 'carta', label: '💌 Carta personal', ancho: 3.7, alto: 8.6, porHoja: 2 },
  { valor: 'tira', label: '🎞️ Tira de fotos', ancho: 2.25, alto: 7.6, porHoja: 3 },
  { valor: 'tarjeta', label: '🤍 Tarjeta sencilla', ancho: 3.75, alto: 5, porHoja: 4 },
  { valor: 'foto', label: '🖼️ Tarjeta con foto', ancho: 5, alto: 7, porHoja: 1 },
]

const nombreCorto = (d) => (d?.nombre || 'Amiga').split(' ')[0]
export const palabraDe = (dama, cfg) => (dama?.rol === 'Maid of honor' ? 'Maid of Honor' : cfg.impresa_palabra || 'Bridesmaid')

/** Fotos elegidas para lo impreso (en su orden); si no eligió, las primeras de su ficha */
export function fotosImpresas(dama, todas) {
  const suyas = todas.filter((f) => f.dama_id === dama.id)
  const elegidas = (dama.impresa_fotos || []).map((id) => suyas.find((f) => f.id === id)).filter(Boolean)
  return (elegidas.length ? elegidas : suyas).slice(0, 4)
}

// ---------- Las piezas ----------

export function PiezaCarta({ dama, cfg }) {
  const texto = (dama.impresa_texto || '').split('\n').map((x) => x.trim()).filter(Boolean)
  return (
    <article className="pz pz-carta" style={{ background: cfg.impresa_papel || '#FFFFFF' }}>
      <h2 className="pz-script pz-carta-nombre">{nombreCorto(dama)}</h2>
      <div className="pz-carta-texto">
        {texto.length ? texto.map((p, i) => <p key={i}>{p}</p>) : <p className="pz-vacio">Escribe su carta en su ficha ✍️</p>}
      </div>
      <p className="pz-carta-con">con amor,</p>
      <p className="pz-script pz-carta-firma">Alicia</p>
    </article>
  )
}

export function PiezaTira({ dama, fotos, cfg }) {
  const linea = (cfg.impresa_linea || '¿Quieres ser mi').toLowerCase()
  const palabra = palabraDe(dama, cfg).toLowerCase()
  const textos = [nombreCorto(dama), linea, `${palabra}?`]
  return (
    <article className="pz pz-tira" style={{ background: cfg.impresa_papel || '#FFFFFF' }}>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="pz-tira-bloque">
          <div className="pz-tira-foto">
            {fotos[i] ? <img src={urlFotoDama(fotos[i].path)} alt="" /> : <span>foto {i + 1}</span>}
          </div>
          {i < 3 && <p className={`pz-script ${i === 0 ? 'pz-tira-nombre' : 'pz-tira-linea'}`}>{textos[i]}</p>}
        </div>
      ))}
    </article>
  )
}

export function PiezaTarjeta({ dama, cfg }) {
  return (
    <article className="pz pz-tarjeta" style={{ background: cfg.impresa_papel || '#FBF8F1' }}>
      <p className="pz-tarjeta-linea">{cfg.impresa_linea || '¿Quieres ser mi'}</p>
      <p className="pz-script pz-tarjeta-palabra">{palabraDe(dama, cfg)}?</p>
      <p className="pz-tarjeta-fecha">{cfg.impresa_fecha || '24 · 04 · 27'}</p>
    </article>
  )
}

function Pieza({ tipo, dama, fotos, cfg, principal }) {
  if (tipo === 'carta') return <PiezaCarta dama={dama} cfg={cfg} />
  if (tipo === 'tira') return <PiezaTira dama={dama} fotos={fotos} cfg={cfg} />
  if (tipo === 'tarjeta') return <PiezaTarjeta dama={dama} cfg={cfg} />
  const foto = fotos[0] ? urlFotoDama(fotos[0].path) : null
  return <Tarjeta nombre={nombreCorto(dama)} foto={foto} cfg={cfg} principal={principal} />
}

// ---------- Vista para imprimir ----------

/** Hojas tamaño carta con las piezas acomodadas para recortar. `damas` puede ser una o todas. */
export default function VistaImpresa({ damas, todasLasFotos, paleta = [], onCerrar }) {
  const [cfg, guardar] = useAjustes()
  const [tipo, setTipo] = useState(cfg.impresa_pieza || 'carta')
  const [cortes, setCortes] = useState(true)
  const [editar, setEditar] = useState(false)
  const claves = ['impresa_linea', 'impresa_palabra', 'impresa_fecha', 'impresa_papel']
  const [f, setF] = useState(() => Object.fromEntries(claves.map((k) => [k, cfg[k] ?? ''])))
  const [msg, setMsg] = useState(null)
  const principal = (paleta.find((c) => c.rol === 'principal') || paleta[0])?.hex
  const pieza = PIEZAS.find((p) => p.valor === tipo)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const todoCfg = { ...cfg, ...f }

  const medir = () => Math.min(1, (window.innerWidth - 24) / 816)
  const [zoom, setZoom] = useState(medir)
  useEffect(() => {
    const r = () => setZoom(medir())
    window.addEventListener('resize', r)
    return () => window.removeEventListener('resize', r)
  }, [])

  // Acomodar: varias piezas por hoja
  const hojas = []
  for (let i = 0; i < damas.length; i += pieza.porHoja) hojas.push(damas.slice(i, i + pieza.porHoja))

  async function guardarTextos() {
    try { await guardar({ ...f, impresa_pieza: tipo }); setEditar(false); setMsg(null) } catch (e) { setMsg(e.message) }
  }

  return createPortal(
    <div className="carta-vista imp-vista">
      <div className="carta-barra no-imprimir">
        <button className="btn secundario" onClick={onCerrar}>✕ Cerrar</button>
        <button className="btn" onClick={() => window.print()}>🖨️ Imprimir o guardar PDF</button>
      </div>

      <div className="imp-panel no-imprimir">
        <div className="dm-elegir">
          {PIEZAS.map((p) => (
            <button key={p.valor} className={`dm-op ${tipo === p.valor ? 'activo' : ''}`} onClick={() => setTipo(p.valor)}>{p.label}</button>
          ))}
        </div>
        <p className="ayuda">
          {damas.length > 1 ? `${damas.length} chicas · ` : ''}{hojas.length} {hojas.length === 1 ? 'hoja' : 'hojas'} tamaño carta
          {pieza.porHoja > 1 ? ` · ${pieza.porHoja} por hoja para recortar` : ''}. Imprime en cartulina blanca o marfil.
        </p>
        <label className="imp-check"><input type="checkbox" checked={cortes} onChange={(e) => setCortes(e.target.checked)} /> Líneas suaves para recortar</label>
        {!editar ? (
          <button className="enlace" onClick={() => setEditar(true)}>✏️ Cambiar textos, fecha o papel (para todas)</button>
        ) : (
          <div className="tj-editor">
            <label>Frase<input value={f.impresa_linea} placeholder="¿Quieres ser mi" onChange={set('impresa_linea')} /></label>
            <label>Palabra en caligrafía<input value={f.impresa_palabra} placeholder="Bridesmaid" onChange={set('impresa_palabra')} /></label>
            <p className="ayuda">A la que tenga el rol "Maid of honor" le sale "Maid of Honor" sola.</p>
            <label>Fecha<input value={f.impresa_fecha} placeholder="24 · 04 · 27" onChange={set('impresa_fecha')} /></label>
            <span className="tj-etiqueta">Color del papel en pantalla</span>
            <div className="dm-elegir">
              {['#FFFFFF', '#FBF8F1', '#F4F1EA'].map((h) => (
                <button key={h} className={`dm-op ${(f.impresa_papel || '') === h ? 'activo' : ''}`} onClick={() => setF((x) => ({ ...x, impresa_papel: h }))}><span className="dm-punto" style={{ background: h }} /></button>
              ))}
            </div>
            {msg && <div className="aviso error">{msg}</div>}
            <button className="btn" onClick={guardarTextos}>Guardar</button>
          </div>
        )}
      </div>

      {hojas.map((grupo, n) => (
        <div key={n} className="imp-escala" style={{ zoom }}>
          <section className={`imp-hoja imp-${tipo} ${cortes ? 'con-cortes' : ''}`}>
            {grupo.map((d) => (
              <div key={d.id} className="imp-lugar" style={{ width: `${pieza.ancho}in`, height: `${pieza.alto}in` }}>
                <Pieza tipo={tipo} dama={d} fotos={fotosImpresas(d, todasLasFotos)} cfg={todoCfg} principal={principal} />
              </div>
            ))}
          </section>
        </div>
      ))}
    </div>,
    document.body,
  )
}

/** Elegir hasta 4 fotos para lo impreso, tocándolas en orden */
export function ElegirFotosImpresa({ dama, fotos, onCambio }) {
  const elegidas = dama.impresa_fotos || []
  function tocar(id) {
    const ya = elegidas.includes(id)
    if (!ya && elegidas.length >= 4) return
    onCambio(ya ? elegidas.filter((x) => x !== id) : [...elegidas, id])
  }
  if (!fotos.length) return <p className="ayuda">Primero sube fotos de ustedes en "📷 Fotos juntas".</p>
  return (
    <>
      <div className="imp-fotos">
        {fotos.map((f) => {
          const n = elegidas.indexOf(f.id)
          return (
            <button key={f.id} className={n >= 0 ? 'elegida' : ''} onClick={() => tocar(f.id)}>
              <img src={urlFotoDama(f.path)} alt="" />
              {n >= 0 && <b>{n + 1}</b>}
            </button>
          )
        })}
      </div>
      <p className="ayuda">Toca hasta 4 en el orden en que van en la tira. La 1 también es la de la tarjeta con foto. Si no eliges, se usan las primeras.</p>
    </>
  )
}
