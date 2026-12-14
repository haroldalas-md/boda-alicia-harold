import { useEffect, useMemo, useState } from 'react'
import { useDatos } from '../lib/data'
import { Campo, Chips, Sheet, Vacio } from '../components/ui'
import { numeroWhatsApp, useAjustes } from './Invitados'
import DamasLink from './DamasLink'

const ROLES = ['Bridesmaid', 'Maid of honor']
const linkDe = (d) => `${window.location.origin}/d/${d.token}`
const hexValido = (h) => /^#[0-9A-Fa-f]{6}$/.test(h)

function ordenar(paleta) {
  return [...paleta].sort((a, b) => (b.rol === 'principal') - (a.rol === 'principal') || a.orden - b.orden)
}

// ---------- Editar un color ----------
function EditarColor({ color, total, onCerrar }) {
  const d = useDatos()
  const [f, setF] = useState(() => color ?? { nombre: '', hex: '#CAD2DB', pantone: '', rol: 'secundario', nota: '' })
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  async function guardar() {
    const hex = f.hex.toUpperCase()
    if (!f.nombre.trim()) return setMsg('Ponle un nombre al color')
    if (!hexValido(hex)) return setMsg('El código debe verse así: #CAD2DB')
    const fila = { nombre: f.nombre.trim(), hex, pantone: f.pantone?.trim() || null, rol: f.rol, nota: f.nota?.trim() || null }
    try {
      // Solo puede haber un color principal
      if (fila.rol === 'principal') {
        await Promise.all(d.paleta.filter((c) => c.rol === 'principal' && c.id !== color?.id).map((c) => d.editar('paleta', c.id, { rol: 'secundario' })))
      }
      if (color?.id) await d.editar('paleta', color.id, fila)
      else await d.crear('paleta', { ...fila, orden: total })
      onCerrar()
    } catch (e) { setMsg(e.message) }
  }

  async function borrar() {
    if (!confirm(`¿Quitar el color ${color.nombre}?`)) return
    await d.borrar('paleta', color.id)
    onCerrar()
  }

  return (
    <Sheet abierto onCerrar={onCerrar} titulo={color?.id ? 'Editar color' : 'Nuevo color'}>
      <div className="dm-editor-muestra" style={{ background: hexValido(f.hex) ? f.hex : '#eee' }} />
      <Campo label="Nombre"><input value={f.nombre} onChange={set('nombre')} placeholder="Ej. Celeste" /></Campo>
      <div className="dos-col">
        <Campo label="Escoger color">
          <input type="color" className="dm-picker" value={hexValido(f.hex) ? f.hex : '#CAD2DB'} onChange={(e) => setF((x) => ({ ...x, hex: e.target.value.toUpperCase() }))} />
        </Campo>
        <Campo label="Código (HEX)"><input value={f.hex} onChange={set('hex')} placeholder="#CAD2DB" /></Campo>
      </div>
      <Campo label="Pantone"><input value={f.pantone ?? ''} onChange={set('pantone')} placeholder="Ej. 13-4103 TCX Illusion Blue" /></Campo>
      <Campo label="Tipo">
        <Chips valor={f.rol} onCambio={(v) => setF((x) => ({ ...x, rol: v }))}
          opciones={[{ valor: 'principal', label: '⭐ Principal' }, { valor: 'secundario', label: 'Secundario' }]} />
      </Campo>
      <Campo label="Nota para las chicas (opcional)"><input value={f.nota ?? ''} onChange={set('nota')} placeholder="Ej. Para vestidos y ramos" /></Campo>
      {msg && <div className="aviso error">{msg}</div>}
      <button className="btn grande" onClick={guardar}>Guardar</button>
      {color?.id && <button className="enlace rojo" onClick={borrar}>Quitar este color</button>}
    </Sheet>
  )
}

// ---------- Editar una bridesmaid ----------
function EditarDama({ dama, paleta, total, onCerrar }) {
  const d = useDatos()
  const [f, setF] = useState(() => dama ?? { nombre: '', telefono: '', rol: 'Bridesmaid', color_id: null })
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  async function guardar() {
    if (!f.nombre.trim()) return setMsg('Escribe su nombre')
    const fila = { nombre: f.nombre.trim(), telefono: f.telefono?.trim() || null, rol: f.rol, color_id: f.color_id || null }
    try {
      if (dama?.id) await d.editar('damas', dama.id, fila)
      else await d.crear('damas', { ...fila, orden: total })
      onCerrar()
    } catch (e) { setMsg(e.message) }
  }

  async function borrar() {
    if (!confirm(`¿Quitar a ${dama.nombre}? Su enlace dejará de funcionar.`)) return
    await d.borrar('damas', dama.id)
    onCerrar()
  }

  return (
    <Sheet abierto onCerrar={onCerrar} titulo={dama?.id ? dama.nombre : 'Nueva bridesmaid'}>
      <Campo label="Nombre"><input value={f.nombre} onChange={set('nombre')} placeholder="Nombre y apellido" /></Campo>
      <Campo label="WhatsApp"><input type="tel" value={f.telefono ?? ''} onChange={set('telefono')} placeholder="7000 0000" /></Campo>
      <Campo label="Papel">
        <Chips valor={f.rol} onCambio={(v) => setF((x) => ({ ...x, rol: v }))} opciones={ROLES.map((r) => ({ valor: r, label: r }))} />
      </Campo>
      <Campo label="Su color (opcional)">
        <div className="dm-elegir">
          <button className={`dm-op ${!f.color_id ? 'activo' : ''}`} onClick={() => setF((x) => ({ ...x, color_id: null }))}>Sin asignar</button>
          {paleta.map((c) => (
            <button key={c.id} className={`dm-op ${f.color_id === c.id ? 'activo' : ''}`} onClick={() => setF((x) => ({ ...x, color_id: c.id }))}>
              <span className="dm-punto" style={{ background: c.hex }} /> {c.nombre}
            </button>
          ))}
        </div>
      </Campo>
      {msg && <div className="aviso error">{msg}</div>}
      <button className="btn grande" onClick={guardar}>Guardar</button>
      {dama?.id && <button className="enlace rojo" onClick={borrar}>Quitar de la lista</button>}
    </Sheet>
  )
}

// ---------- Mensaje y notas ----------
function Mensaje({ onCerrar }) {
  const [cfg, guardar] = useAjustes()
  const [f, setF] = useState({ damas_bienvenida: cfg.damas_bienvenida ?? '', damas_si: cfg.damas_si ?? '', damas_no: cfg.damas_no ?? '' })
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  return (
    <Sheet abierto onCerrar={onCerrar} titulo="Mensaje para ellas">
      <Campo label="Bienvenida (lo primero que leen)"><textarea rows={5} value={f.damas_bienvenida} onChange={set('damas_bienvenida')} /></Campo>
      <Campo label="Sí ✨ (una idea por línea)"><textarea rows={4} value={f.damas_si} onChange={set('damas_si')} placeholder={'Tonos pastel\nTelas ligeras\nLargo hasta el tobillo'} /></Campo>
      <Campo label="Mejor no (una idea por línea)"><textarea rows={3} value={f.damas_no} onChange={set('damas_no')} placeholder={'Brillos\nNegro o blanco'} /></Campo>
      {msg && <div className="aviso error">{msg}</div>}
      <button className="btn grande" onClick={async () => { try { await guardar(f); onCerrar() } catch (e) { setMsg(e.message) } }}>Guardar</button>
    </Sheet>
  )
}

export default function Damas({ ir }) {
  const d = useDatos()
  const [cfg] = useAjustes()
  const paleta = useMemo(() => ordenar(d.paleta), [d.paleta])
  const [color, setColor] = useState(null)
  const [dama, setDama] = useState(null)
  const [mensaje, setMensaje] = useState(false)
  const [preview, setPreview] = useState(null)
  const [copiado, setCopiado] = useState(null)

  useEffect(() => { document.body.style.overflow = preview ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [preview])

  const textoWA = (x) => `Hola ${x.nombre.split(' ')[0]} 💐\n\nPreparé un espacio para nosotras con los colores de la boda y todo lo que vamos a ir definiendo. Aquí lo puedes ver:\n${linkDe(x)}\n\nCon cariño,\nAlicia`

  async function copiar(x) {
    try { await navigator.clipboard.writeText(linkDe(x)); setCopiado(x.id); setTimeout(() => setCopiado(null), 1500) } catch { /* nada */ }
  }

  function verPrevia(x) {
    const config = Object.fromEntries(Object.entries(cfg).filter(([k]) => k.startsWith('damas_')))
    setPreview({
      nombre: x?.nombre ?? 'Amiga', rol: x?.rol ?? 'Bridesmaid', color_id: x?.color_id ?? null,
      paleta, config, grupo: d.damas.map((g) => ({ nombre: g.nombre.split(' ')[0], color_id: g.color_id, rol: g.rol })),
    })
  }

  return (
    <div className="pagina">
      <button className="enlace" onClick={() => ir('inicio')} style={{ alignSelf: 'flex-start' }}>← Inicio</button>
      <h1 className="titulo">Bridesmaids 💐</h1>
      <p className="ayuda">Aquí defines los colores de la boda y le compartes a cada una su enlace. Lo que cambies aquí lo ven ellas al instante.</p>

      <section className="tarjeta">
        <div className="fila-entre">
          <h3>Colores de la boda</h3>
          <button className="enlace" onClick={() => setColor({})}>＋ Color</button>
        </div>
        {paleta.length > 0 && (
          <div className="dm-cinta-app">
            {paleta.map((c) => <span key={c.id} style={{ background: c.hex, flex: c.rol === 'principal' ? 2 : 1 }} />)}
          </div>
        )}
        <ul className="dm-lista">
          {paleta.map((c) => (
            <li key={c.id}>
              <button onClick={() => setColor(c)}>
                <span className="dm-ficha" style={{ background: c.hex }} />
                <span className="dm-lista-texto">
                  <b>{c.nombre} {c.rol === 'principal' && <span className="pill">⭐ Principal</span>}</b>
                  <small>{c.pantone ? `Pantone ${c.pantone}` : 'Sin Pantone'} · {c.hex}</small>
                </span>
                <span className="meta">›</span>
              </button>
            </li>
          ))}
        </ul>
        {!paleta.length && <Vacio emoji="🎨" texto="Agrega el primer color de la boda." />}
      </section>

      <section className="tarjeta" onClick={() => setMensaje(true)}>
        <div className="fila-entre">
          <h3>Mensaje para ellas</h3>
          <span className="meta">Editar ›</span>
        </div>
        <p className="detalle dm-recorte">{cfg.damas_bienvenida || 'Escribe unas palabras de bienvenida.'}</p>
      </section>

      <section className="tarjeta">
        <div className="fila-entre">
          <h3>Las chicas</h3>
          <button className="enlace" onClick={() => setDama({})}>＋ Agregar</button>
        </div>
        {!d.damas.length && <Vacio emoji="💐" texto="Agrega a tus bridesmaids para enviarles su enlace." />}
        {d.damas.map((x) => {
          const c = paleta.find((p) => p.id === x.color_id)
          return (
            <div key={x.id} className="dm-chica">
              <button className="dm-chica-fila" onClick={() => setDama(x)}>
                <span className="dm-punto grande" style={{ background: c?.hex || '#E8E2DA' }} />
                <span className="dm-lista-texto">
                  <b>{x.nombre}</b>
                  <small>{x.rol}{c ? ` · ${c.nombre}` : ''} · {x.vista_en ? '👀 Ya lo abrió' : 'Aún no lo abre'}</small>
                </span>
              </button>
              <div className="dm-acciones">
                {numeroWhatsApp(x.telefono)
                  ? <a className="btn" href={`https://wa.me/${numeroWhatsApp(x.telefono)}?text=${encodeURIComponent(textoWA(x))}`} target="_blank" rel="noreferrer">WhatsApp</a>
                  : <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(textoWA(x))}`} target="_blank" rel="noreferrer">WhatsApp</a>}
                <button className="btn secundario" onClick={() => copiar(x)}>{copiado === x.id ? '✓ Copiado' : '🔗 Link'}</button>
                <button className="btn secundario" onClick={() => verPrevia(x)}>👀 Ver</button>
              </div>
            </div>
          )
        })}
        {!d.damas.length && paleta.length > 0 && <button className="btn secundario" onClick={() => verPrevia(null)}>👀 Ver cómo se verá</button>}
      </section>

      {color && <EditarColor color={color.id ? color : null} total={paleta.length} onCerrar={() => setColor(null)} />}
      {dama && <EditarDama dama={dama.id ? dama : null} paleta={paleta} total={d.damas.length} onCerrar={() => setDama(null)} />}
      {mensaje && <Mensaje onCerrar={() => setMensaje(false)} />}
      {preview && <div className="dm-previa"><DamasLink datos={preview} onCerrar={() => setPreview(null)} /></div>}
    </div>
  )
}

// Para la tarjeta de Inicio
export function TarjetaDamas({ ir }) {
  const d = useDatos()
  const paleta = ordenar(d.paleta)
  const vistas = d.damas.filter((x) => x.vista_en).length
  return (
    <section className="tarjeta" onClick={() => ir('damas')}>
      <div className="fila-entre">
        <h3>Bridesmaids y colores 💐</h3>
        {d.damas.length > 0 && <span className="pill">{vistas}/{d.damas.length} lo vieron</span>}
      </div>
      {paleta.length > 0 && (
        <div className="dm-cinta-app">
          {paleta.map((c) => <span key={c.id} style={{ background: c.hex, flex: c.rol === 'principal' ? 2 : 1 }} />)}
        </div>
      )}
      <p className="detalle">{d.damas.length ? 'Colores, mensaje y el enlace de cada una.' : 'Define los colores y comparte su espacio con las chicas.'}</p>
    </section>
  )
}

