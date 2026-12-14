import { useState } from 'react'
import { useDatos } from '../lib/data'
import { supabase } from '../lib/supabase'
import { subirFotoDama, urlFotoDama } from '../lib/files'
import { Campo, Sheet } from '../components/ui'

function EditarVestido({ v, paleta, onCerrar }) {
  const d = useDatos()
  const [f, setF] = useState({ titulo: v.titulo ?? '', nota: v.nota ?? '', color_id: v.color_id, favorito: v.favorito })
  async function guardar() {
    await d.editar('vestidos', v.id, { titulo: f.titulo.trim() || null, nota: f.nota.trim() || null, color_id: f.color_id || null, favorito: f.favorito })
    onCerrar()
  }
  async function quitar() {
    if (!confirm('¿Quitar esta idea de vestido?')) return
    await d.borrar('vestidos', v.id)
    await supabase.storage.from('damas').remove([v.path])
    onCerrar()
  }
  return (
    <Sheet abierto onCerrar={onCerrar} titulo="Idea de vestido">
      <img src={urlFotoDama(v.path)} alt="" className="vs-grande" />
      {v.enlace && <a className="enlace" href={v.enlace} target="_blank" rel="noreferrer">Abrir en Pinterest ↗</a>}
      <label className="interruptor"><input type="checkbox" checked={f.favorito} onChange={(e) => setF((x) => ({ ...x, favorito: e.target.checked }))} /> ⭐ Es de mis favoritos (sale primero)</label>
      <Campo label="Título"><input value={f.titulo} onChange={(e) => setF((x) => ({ ...x, titulo: e.target.value }))} placeholder="Ej. Escote cuadrado, tirantes finos" /></Campo>
      <Campo label="Nota para ellas"><textarea rows={3} value={f.nota} onChange={(e) => setF((x) => ({ ...x, nota: e.target.value }))} placeholder="Ej. Me encanta el largo y la caída de la tela" /></Campo>
      <Campo label="¿En qué color se lo imaginas?">
        <div className="dm-elegir">
          <button className={`dm-op ${!f.color_id ? 'activo' : ''}`} onClick={() => setF((x) => ({ ...x, color_id: null }))}>Cualquiera</button>
          {paleta.map((c) => (
            <button key={c.id} className={`dm-op ${f.color_id === c.id ? 'activo' : ''}`} onClick={() => setF((x) => ({ ...x, color_id: c.id }))}>
              <span className="dm-punto" style={{ background: c.hex }} /> {c.nombre}
            </button>
          ))}
        </div>
      </Campo>
      <button className="btn grande" onClick={guardar}>Guardar</button>
      <button className="enlace rojo" onClick={quitar}>Quitar idea</button>
    </Sheet>
  )
}

/** Sección de Alicia: pega links de Pinterest o sube capturas */
export default function Vestidos({ paleta }) {
  const d = useDatos()
  const [link, setLink] = useState('')
  const [estado, setEstado] = useState(null)
  const [abierto, setAbierto] = useState(null)
  const lista = [...d.vestidos].sort((a, b) => (b.favorito - a.favorito) || (b.created_at || '').localeCompare(a.created_at || ''))
  const porId = Object.fromEntries(paleta.map((c) => [c.id, c]))

  async function agregarLink() {
    const url = link.trim()
    if (!url) return
    setEstado({ t: 'Trayendo la imagen…' })
    const { data, error } = await supabase.functions.invoke('pin-preview', { body: { url, destino: 'damas' } })
    if (error || data?.error) {
      let m = data?.error
      try { m = m || (await error.context.json()).error } catch { /* */ }
      setEstado({ error: true, t: m || 'No pude leer ese link. Sube una captura de pantalla.' })
      return
    }
    await d.crear('vestidos', { enlace: data.enlace || url, path: data.path, titulo: data.title?.slice(0, 120) || null })
    setLink(''); setEstado({ t: '✓ Agregado' }); setTimeout(() => setEstado(null), 1500)
  }

  async function subir(e) {
    const archivos = [...e.target.files]; e.target.value = ''
    setEstado({ t: `Subiendo ${archivos.length}…` })
    try {
      for (const a of archivos) {
        const path = await subirFotoDama(a, 'vestidos')
        await d.crear('vestidos', { path })
      }
      setEstado(null)
    } catch (err) { setEstado({ error: true, t: err.message }) }
  }

  return (
    <section className="tarjeta">
      <h3>Ideas de vestidos 👗</h3>
      <p className="ayuda">Pega el link de un pin de Pinterest (o de cualquier tienda) y se guarda con su foto. Ellas lo ven en su espacio cuando ya dijeron que sí.</p>
      <div className="vs-agregar">
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://pin.it/…" inputMode="url" onKeyDown={(e) => e.key === 'Enter' && agregarLink()} />
        <button className="btn" onClick={agregarLink} disabled={!link.trim()}>Agregar</button>
      </div>
      <label className="enlace">📷 O subir capturas<input type="file" accept="image/*" multiple hidden onChange={subir} /></label>
      {estado && <div className={`aviso ${estado.error ? 'error' : ''}`}>{estado.t}</div>}
      {lista.length > 0 && (
        <div className="vs-muro">
          {lista.map((v) => (
            <button key={v.id} className="vs-pin" onClick={() => setAbierto(v)}>
              <img src={urlFotoDama(v.path)} alt="" loading="lazy" />
              {v.favorito && <span className="vs-estrella">⭐</span>}
              {porId[v.color_id] && <span className="vs-color" style={{ background: porId[v.color_id].hex }} />}
            </button>
          ))}
        </div>
      )}
      {abierto && <EditarVestido v={abierto} paleta={paleta} onCerrar={() => setAbierto(null)} />}
    </section>
  )
}

/** Lo que ven las bridesmaids */
export function MuroVestidos({ vestidos, paleta }) {
  const porId = Object.fromEntries(paleta.map((c) => [c.id, c]))
  return (
    <div className="vs-muro publico">
      {vestidos.map((v, i) => {
        const c = porId[v.color_id]
        const contenido = (
          <>
            <img src={urlFotoDama(v.path)} alt="" loading="lazy" />
            {v.favorito && <span className="vs-estrella">⭐</span>}
            {(v.titulo || v.nota || c) && (
              <span className="vs-texto">
                {c && <i><span className="dm-punto" style={{ background: c.hex }} /> {c.nombre}</i>}
                {v.nota && <span>{v.nota}</span>}
              </span>
            )}
          </>
        )
        return v.enlace
          ? <a key={i} className="vs-pin" href={v.enlace} target="_blank" rel="noreferrer">{contenido}</a>
          : <div key={i} className="vs-pin">{contenido}</div>
      })}
    </div>
  )
}
