import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import '@fontsource/bodoni-moda/500.css'
import '@fontsource/pinyon-script/400.css'
import { urlFotoDama } from '../lib/files'
import { useAjustes } from './Invitados'
import { Tarjeta, ASPECTO_TARJETA, TEXTO_TARJETA } from './DamasTarjeta'
import { supabase } from '../lib/supabase'
import Hortensia from '../components/Hortensia'
import Ramita from '../components/Ramita'
import { SelloDibujo } from './InvitacionPartes'

// ---------- Encuadre de cada foto (posición, zoom, completa) ----------
export const ENCUADRE_BASE = { x: 50, y: 50, z: 1, completa: false }
export function estiloFoto(enc) {
  const e = { ...ENCUADRE_BASE, ...(enc || {}) }
  if (e.completa) return { objectFit: 'contain', objectPosition: 'center', transform: 'none' }
  return { objectFit: 'cover', objectPosition: `${e.x}% ${e.y}%`, transform: e.z !== 1 ? `scale(${e.z})` : 'none', transformOrigin: `${e.x}% ${e.y}%` }
}

// Solo dos impresiones: la tira de fotos y la tarjeta de 1/4 de página a doble cara
// (al frente el marco de flores para que Alicia escriba a mano; atrás, ¿quieres ser mi bridesmaid?)
export const ASPECTO_TIRA = 1.22

export const PIEZAS = [
  { valor: 'tira', label: '🎞️ Tira de fotos', ancho: 2.25, alto: 8.1, porHoja: 3 },
  { valor: 'marco', label: '💐 Marco para escribir (doble cara)', ancho: 4.25, alto: 5.5, porHoja: 4, dobleCara: true },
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

/** Tira de 4 fotos grandes, solo con el nombre al final */
export function PiezaTira({ dama, fotos, cfg, onFoto }) {
  return (
    <article className="pz pz-tira" style={{ background: cfg.impresa_papel || '#FFFFFF' }}>
      <span className="pz-ojal" aria-hidden />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`pz-tira-foto ${onFoto && fotos[i] ? 'ajustable' : ''}`} onClick={() => fotos[i] && onFoto?.(fotos[i], ASPECTO_TIRA)}>
          {fotos[i] ? <img src={urlFotoDama(fotos[i].path)} alt="" style={estiloFoto(fotos[i].encuadre)} /> : <span>foto {i + 1}</span>}
        </div>
      ))}
      <p className="pz-script pz-tira-nombre">{nombreCorto(dama)} y Alicia</p>
    </article>
  )
}

export function PiezaTarjeta({ dama, cfg }) {
  return (
    <article className="pz pz-tarjeta" style={{ background: cfg.impresa_papel || '#FBF8F1' }}>
      <span className="pz-ojal mc-ojal" aria-hidden />
      <p className="pz-tarjeta-linea">{cfg.impresa_linea || '¿Quieres ser mi'}</p>
      <p className="pz-script pz-tarjeta-palabra">{palabraDe(dama, cfg)}?</p>
      <p className="pz-tarjeta-fecha">{cfg.impresa_fecha || '24 · 04 · 27'}</p>
    </article>
  )
}

/** Florecita de cinco pétalos (blanca, amarilla…) para acompañar las hortensias */
function Flor({ color, centro, borde = 'none', className = '', style }) {
  return (
    <svg viewBox="-12 -12 24 24" className={`flor ${className}`} style={style} aria-hidden>
      {[0, 72, 144, 216, 288].map((g) => (
        <ellipse key={g} cx="0" cy="-5.6" rx="3.9" ry="5.6" fill={color} stroke={borde} strokeWidth="0.5" transform={`rotate(${g})`} opacity="0.95" />
      ))}
      <circle r="2.4" fill={centro} />
      <circle r="1" cx="-0.6" cy="-0.6" fill="#fff" opacity="0.35" />
    </svg>
  )
}
const BLANCA = { color: '#FFFFFF', centro: '#E9C46A', borde: '#D6D0C4' }
const AMARILLA = { color: '#F4D774', centro: '#C98A2B', borde: '#E6C15A' }
const ROSADA = { color: '#F4C3C6', centro: '#D98C95', borde: '#EBAFB4' }
const HOJA = '#A9B79C' // salvia, como la paleta

/** Rosa de jardín color durazno, vista de frente */
function Rosa({ className = '', claro = '#F8D3BC', medio = '#F0B192', oscuro = '#DE8E6E' }) {
  return (
    <svg viewBox="-30 -30 60 60" className={`rosa ${className}`} aria-hidden>
      {[0, 51, 103, 154, 206, 257, 309].map((g) => (
        <ellipse key={'a' + g} cx="0" cy="-16" rx="12" ry="14" fill={claro} stroke="#EBB89C" strokeWidth=".6" transform={`rotate(${g})`} />
      ))}
      {[25, 97, 169, 241, 313].map((g) => (
        <ellipse key={'b' + g} cx="0" cy="-9" rx="9" ry="10.5" fill={medio} stroke="#E3A283" strokeWidth=".5" transform={`rotate(${g})`} />
      ))}
      {[0, 120, 240].map((g) => (
        <ellipse key={'c' + g} cx="0" cy="-4" rx="5.5" ry="6.5" fill={oscuro} opacity=".9" transform={`rotate(${g})`} />
      ))}
      <path d="M-3 1 C-3 -4 4 -4 4 1 C4 5 -1 5 -1 2" fill="none" stroke="#C97558" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  )
}

/** Margarita pequeña */
function Margarita({ className = '' }) {
  return (
    <svg viewBox="-12 -12 24 24" className={`margarita ${className}`} aria-hidden>
      {Array.from({ length: 14 }, (_, i) => i * (360 / 14)).map((g) => (
        <ellipse key={g} cx="0" cy="-6.6" rx="1.7" ry="4.6" fill="#FFFFFF" stroke="#D8D2C6" strokeWidth=".4" transform={`rotate(${g})`} />
      ))}
      <circle r="3" fill="#F2C94C" />
    </svg>
  )
}

/** Ramillete de esquina: hortensias azul cielo, florecitas blancas y amarillas, eucalipto */
function Ramillete({ lado }) {
  const a = lado === 'a'
  return (
    <div className={`mc-ram mc-ram-${lado}`} aria-hidden>
      <span className="mc-lavado" />
      <Ramita className="mc-hoja mc-hoja-3" color={HOJA} semilla={a ? 11 : 13} hojas={6} />
      <Ramita className="mc-hoja mc-hoja-1" color={HOJA} semilla={a ? 3 : 7} hojas={8} />
      <Ramita className="mc-hoja mc-hoja-2" color={HOJA} semilla={a ? 5 : 9} hojas={7} />
      <Hortensia className="mc-hz mc-hz-1" color="#A9C2E8" hoja={HOJA} semilla={a ? 2 : 6} />
      <Rosa className="mc-rosa mc-rosa-1" />
      <Rosa className="mc-rosa mc-rosa-2" claro="#FFFFFF" medio="#F6EFE6" oscuro="#EADFCF" />
      <Flor className="mc-fl mc-fl-1" {...ROSADA} />
      <Margarita className="mc-fl mc-fl-2" />
      <Flor className="mc-fl mc-fl-3" {...AMARILLA} />
      <Margarita className="mc-fl mc-fl-4" />
      <Flor className="mc-fl mc-fl-5" {...ROSADA} />
      <Flor className="mc-fl mc-fl-6" {...AMARILLA} />
      <Margarita className="mc-fl mc-fl-7" />
    </div>
  )
}

/** Detalle pequeño para las otras dos esquinas, para equilibrar */
function Detalle({ lado }) {
  return (
    <div className={`mc-det mc-det-${lado}`} aria-hidden>
      <Ramita className="mc-det-hoja" color={HOJA} semilla={lado === 'c' ? 4 : 10} hojas={6} />
      <Margarita className="mc-det-fl mc-det-fl-1" />
      <Flor className="mc-det-fl mc-det-fl-2" {...(lado === 'c' ? ROSADA : AMARILLA)} />
    </div>
  )
}

/** Frente: marco de flores con el centro libre para escribir a mano */
export function PiezaMarco({ dama, cfg }) {
  return (
    <article className="pz pz-marco" style={{ background: cfg.impresa_papel || '#FFFFFF' }}>
      <div className="mc-borde" />
      <span className="pz-ojal mc-ojal" aria-hidden />
      <Ramillete lado="a" />
      <Ramillete lado="b" />
      <Detalle lado="c" />
      <Detalle lado="d" />
      <p className="mc-para">para {nombreCorto(dama)}</p>
    </article>
  )
}

function Pieza({ tipo, dama, fotos, cfg, principal, onFoto }) {
  if (tipo === 'marco') return <PiezaMarco dama={dama} cfg={cfg} />
  if (tipo === 'marco-rev') return <PiezaTarjeta dama={dama} cfg={cfg} />
  if (tipo === 'carta') return <PiezaCarta dama={dama} cfg={cfg} />
  if (tipo === 'tira') return <PiezaTira dama={dama} fotos={fotos} cfg={cfg} onFoto={onFoto} />
  if (tipo === 'tarjeta') return <PiezaTarjeta dama={dama} cfg={cfg} />
  const foto = fotos[0] ? urlFotoDama(fotos[0].path) : null
  return <Tarjeta nombre={nombreCorto(dama)} foto={foto} cfg={cfg} principal={principal} estiloFoto={fotos[0] ? estiloFoto(fotos[0].encuadre) : undefined} onFoto={fotos[0] && onFoto ? () => onFoto(fotos[0], ASPECTO_TARJETA) : undefined} />
}

// ---------- Vista para imprimir ----------

/** Hojas tamaño carta con las piezas acomodadas para recortar. `damas` puede ser una o todas. */
export default function VistaImpresa({ damas, todasLasFotos, paleta = [], onCerrar }) {
  const [cfg, guardar] = useAjustes()
  const [tipo, setTipo] = useState(PIEZAS.some((p) => p.valor === cfg.impresa_pieza) ? cfg.impresa_pieza : 'tira')
  const [caras, setCaras] = useState('ambas')
  const [cortes, setCortes] = useState(true)
  const [editar, setEditar] = useState(false)
  const claves = ['impresa_linea', 'impresa_palabra', 'impresa_fecha', 'impresa_papel', 'tarjeta_para', 'tarjeta_titulo', 'tarjeta_texto', 'tarjeta_fecha']
  const [f, setF] = useState(() => Object.fromEntries(claves.map((k) => [k, cfg[k] ?? ''])))
  const [msg, setMsg] = useState(null)
  const [pdf, setPdf] = useState(null) // null | 'armando' | texto de error
  const vistaRef = useRef(null)

  // PDF hecho aquí mismo, tamaño carta exacto: no depende de la ventana de imprimir del iPhone/iPad
  async function descargarPdf() {
    const vista = vistaRef.current
    if (!vista) return
    setPdf('armando')
    vista.classList.add('exportando')
    try {
      const [{ toCanvas }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')])
      await document.fonts.ready
      const hojasDom = [...vista.querySelectorAll('.imp-hoja')]
      const doc = new jsPDF({ orientation: 'portrait', unit: 'in', format: 'letter' })
      for (let i = 0; i < hojasDom.length; i++) {
        const op = { pixelRatio: 3, backgroundColor: '#ffffff', width: 816, height: 1056, cacheBust: false }
        await toCanvas(hojasDom[i], op) // Safari a veces no pinta las fotos en la primera pasada
        const c = await toCanvas(hojasDom[i], op)
        if (i > 0) doc.addPage('letter', 'portrait')
        doc.addImage(c.toDataURL('image/jpeg', 0.93), 'JPEG', 0, 0, 8.5, 11)
      }
      const nombre = pieza.valor === 'tira' ? 'tiras-de-fotos' : 'tarjetas-bridesmaids'
      doc.save(`${nombre}.pdf`)
      setPdf(null)
    } catch (e) {
      console.error(e)
      setPdf('No se pudo armar el PDF. Inténtalo otra vez o usa Imprimir desde una computadora.')
    } finally {
      vista.classList.remove('exportando')
    }
  }
  const [encuadres, setEncuadres] = useState({}) // cambios hechos aquí, por id de foto
  const [ajustando, setAjustando] = useState(null) // { foto, aspecto }
  const fotosTodas = todasLasFotos.map((x) => (encuadres[x.id] ? { ...x, encuadre: encuadres[x.id] } : x))
  const principal = (paleta.find((c) => c.rol === 'principal') || paleta[0])?.hex
  const pieza = PIEZAS.find((p) => p.valor === tipo)
  async function guardarEncuadre(foto, enc) {
    setEncuadres((m) => ({ ...m, [foto.id]: enc }))
    await supabase.from('damas_fotos').update({ encuadre: enc }).eq('id', foto.id)
  }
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
  // Para doble cara: el reverso va en espejo (columna izquierda ↔ derecha) para que al voltear por el lado largo cada
  // reverso caiga detrás de su frente. Los lugares vacíos se rellenan para no mover a nadie.
  const hojas = []
  for (let i = 0; i < damas.length; i += pieza.porHoja) {
    const grupo = damas.slice(i, i + pieza.porHoja)
    if (!pieza.dobleCara) { hojas.push({ cara: 'frente', grupo }); continue }
    const lleno = [...grupo, ...Array(pieza.porHoja - grupo.length).fill(null)]
    const espejo = [lleno[1], lleno[0], lleno[3], lleno[2]]
    if (caras !== 'reverso') hojas.push({ cara: 'frente', grupo: lleno })
    if (caras !== 'frente') hojas.push({ cara: 'reverso', grupo: espejo })
  }

  async function guardarTextos() {
    try { await guardar({ ...f, impresa_pieza: tipo }); setEditar(false); setMsg(null) } catch (e) { setMsg(e.message) }
  }

  return createPortal(
    <div className="carta-vista imp-vista" ref={vistaRef}>
      <div className="carta-barra no-imprimir">
        <button className="btn secundario" onClick={onCerrar}>✕ Cerrar</button>
        <button className="btn" onClick={descargarPdf} disabled={pdf === 'armando'}>{pdf === 'armando' ? '⏳ Armando PDF…' : '📄 Descargar PDF'}</button>
        <button className="btn secundario" onClick={() => window.print()}>🖨️ Imprimir</button>
      </div>
      {pdf && pdf !== 'armando' && <div className="aviso error no-imprimir" style={{ maxWidth: 560, margin: '8px auto' }}>{pdf}</div>}

      <div className="imp-panel no-imprimir">
        <div className="dm-elegir">
          {PIEZAS.map((p) => (
            <button key={p.valor} className={`dm-op ${tipo === p.valor ? 'activo' : ''}`} onClick={() => setTipo(p.valor)}>{p.label}</button>
          ))}
        </div>
        <p className="imp-tip">📄 Usa "Descargar PDF": sale en tamaño carta exacto. Al imprimir ese PDF elige <b>tamaño real / 100%</b> (no "ajustar a la página").</p>
        <p className="ayuda">
          {damas.length > 1 ? `${damas.length} chicas · ` : ''}{hojas.length} {hojas.length === 1 ? 'hoja' : 'hojas'} tamaño carta
          {pieza.porHoja > 1 ? ` · ${pieza.porHoja} por hoja para recortar` : ''}. Imprime en cartulina blanca o marfil.
        </p>
        {tipo === 'tira' && <p className="imp-tip">👆 Toca una foto para acomodarla dentro del marco.</p>}
        {pieza.dobleCara && (<>
          <p className="imp-tip">🖨️ Imprime a doble cara, volteando por el lado largo. Cada hoja da 4 tarjetas de 1/4 de página: corta por la mitad a lo largo y a lo ancho. Al frente queda el marco para que escribas a mano; atrás, la pregunta.</p>
          <div className="dm-elegir">
            {[['ambas', 'Frente y reverso'], ['frente', 'Solo frente'], ['reverso', 'Solo reverso']].map(([v, l]) => (
              <button key={v} className={`dm-op ${caras === v ? 'activo' : ''}`} onClick={() => setCaras(v)}>{l}</button>
            ))}
          </div>
          <p className="ayuda">¿Tu impresora no hace doble cara? Imprime "Solo frente", vuelve a meter las hojas volteadas y luego imprime "Solo reverso".</p>
        </>)}
        <label className="imp-check"><input type="checkbox" checked={cortes} onChange={(e) => setCortes(e.target.checked)} /> Líneas suaves para recortar</label>
        {!editar ? (
          <button className="enlace" onClick={() => setEditar(true)}>✏️ Cambiar textos, fecha o papel (para todas)</button>
        ) : (
          <div className="tj-editor">
            {tipo === 'foto' ? (<>
              <label>Arriba<input value={f.tarjeta_para} placeholder="Para mi mejor amiga" onChange={set('tarjeta_para')} /></label>
              <label>Palabra en caligrafía<input value={f.tarjeta_titulo} placeholder="Bridesmaid" onChange={set('tarjeta_titulo')} /></label>
              <label>Mensaje<textarea rows={4} value={f.tarjeta_texto} placeholder={TEXTO_TARJETA} onChange={set('tarjeta_texto')} /></label>
              <p className="ayuda">Corto se ve mejor: 2 o 3 líneas.</p>
              <label>Fecha<input value={f.tarjeta_fecha} placeholder="24 de abril 2027" onChange={set('tarjeta_fecha')} /></label>
            </>) : (<>
            <label>Frase<input value={f.impresa_linea} placeholder="¿Quieres ser mi" onChange={set('impresa_linea')} /></label>
            <label>Palabra en caligrafía<input value={f.impresa_palabra} placeholder="Bridesmaid" onChange={set('impresa_palabra')} /></label>
            <p className="ayuda">A la que tenga el rol "Maid of honor" le sale "Maid of Honor" sola.</p>
            <label>Fecha<input value={f.impresa_fecha} placeholder="24 · 04 · 27" onChange={set('impresa_fecha')} /></label>
            </>)}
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

      {hojas.map((h, n) => (
        <div key={n} className="imp-escala" style={{ zoom }}>
          {pieza.dobleCara && <p className="imp-cara no-imprimir">{h.cara === 'frente' ? 'Frente · el marco para escribir' : 'Reverso · va detrás de la hoja anterior'}</p>}
          <section className={`imp-hoja imp-${tipo} ${cortes ? 'con-cortes' : ''}`}>
            {h.grupo.map((d, k) => (
              <div key={d?.id ?? `vacio-${k}`} className="imp-lugar" style={{ width: `${pieza.ancho}in`, height: `${pieza.alto}in` }}>
                {d && (
                  <Pieza tipo={h.cara === 'reverso' ? 'marco-rev' : tipo} dama={d} fotos={fotosImpresas(d, fotosTodas)} cfg={todoCfg} principal={principal}
                    onFoto={(foto, aspecto) => setAjustando({ foto: fotosTodas.find((x) => x.id === foto.id) || foto, aspecto })} />
                )}
              </div>
            ))}
          </section>
        </div>
      ))}
      {ajustando && (
        <AjustarFoto
          foto={ajustando.foto}
          aspecto={ajustando.aspecto}
          onCerrar={() => setAjustando(null)}
          onGuardar={async (enc) => { await guardarEncuadre(ajustando.foto, enc); setAjustando(null) }}
        />
      )}
    </div>,
    document.body,
  )
}

/** Mover y acercar la foto dentro del marco, o mostrarla completa */
function AjustarFoto({ foto, aspecto, onCerrar, onGuardar }) {
  const [e, setE] = useState({ ...ENCUADRE_BASE, ...(foto.encuadre || {}) })
  const [guardando, setGuardando] = useState(false)
  const marco = useRef(null)
  const arrastre = useRef(null)
  const lim = (v) => Math.max(0, Math.min(100, v))

  function bajar(ev) {
    if (e.completa) return
    ev.currentTarget.setPointerCapture(ev.pointerId)
    arrastre.current = { x: ev.clientX, y: ev.clientY, ex: e.x, ey: e.y }
  }
  function mover(ev) {
    const a = arrastre.current
    if (!a || !marco.current) return
    const r = marco.current.getBoundingClientRect()
    // Arrastrar la foto a la derecha muestra lo que está a la izquierda
    const k = 140 / e.z
    setE((x) => ({ ...x, x: lim(a.ex - ((ev.clientX - a.x) / r.width) * k), y: lim(a.ey - ((ev.clientY - a.y) / r.height) * k) }))
  }
  const soltar = () => { arrastre.current = null }

  return (
    <div className="aj-fondo no-imprimir" onClick={onCerrar}>
      <div className="aj-hoja" onClick={(ev) => ev.stopPropagation()}>
        <h3>Acomodar la foto</h3>
        <p className="ayuda">{e.completa ? 'Se ve la foto entera; los bordes quedan en blanco.' : 'Arrastra la foto con el dedo para moverla y usa la barra para acercarla.'}</p>
        <div
          ref={marco}
          className={`aj-marco ${e.completa ? 'completa' : ''}`}
          style={{ aspectRatio: aspecto }}
          onPointerDown={bajar}
          onPointerMove={mover}
          onPointerUp={soltar}
          onPointerCancel={soltar}
        >
          <img src={urlFotoDama(foto.path)} alt="" style={estiloFoto(e)} draggable={false} />
        </div>
        <div className="dm-elegir">
          <button className={`dm-op ${!e.completa ? 'activo' : ''}`} onClick={() => setE((x) => ({ ...x, completa: false }))}>✂️ Llenar el marco</button>
          <button className={`dm-op ${e.completa ? 'activo' : ''}`} onClick={() => setE((x) => ({ ...x, completa: true }))}>🖼️ Foto completa</button>
        </div>
        {!e.completa && (
          <label className="aj-zoom">
            <span>🔍 Acercar</span>
            <input type="range" min="1" max="3" step="0.05" value={e.z} onChange={(ev) => setE((x) => ({ ...x, z: Number(ev.target.value) }))} />
          </label>
        )}
        <div className="aj-botones">
          <button className="enlace" onClick={() => setE({ ...ENCUADRE_BASE })}>↺ Como estaba</button>
          <button className="btn" disabled={guardando} onClick={async () => { setGuardando(true); await onGuardar(e) }}>{guardando ? 'Guardando…' : 'Listo'}</button>
        </div>
      </div>
    </div>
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
