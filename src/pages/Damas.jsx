import { useEffect, useMemo, useState } from 'react'
import { useDatos } from '../lib/data'
import { Campo, Chips, Sheet, Vacio } from '../components/ui'
import { numeroWhatsApp, useAjustes } from './Invitados'
import DamasLink from './DamasLink'
import Cortejo from './Cortejo'
import Vestidos from './Vestidos'
import VistaCarta, { Carta, LETRAS } from './DamasCarta'
import VistaImpresa, { ElegirFotosImpresa } from './DamasImpresa'
import { AdminAgenda, AdminChecklist } from './DamasExtras'
import { subirFotoDama, urlFotoDama } from '../lib/files'
import { supabase } from '../lib/supabase'

const ROLES = ['Bridesmaid', 'Maid of honor']
const linkDe = (d) => `${window.location.origin}/d/${d.token}`
const textoWA = (x) => x.etapa === 'propuesta'
  ? `Hola ${x.nombre.split(' ')[0]} 💙\n\nTe preparé algo especial. Ábrelo cuando tengas un ratito tranquila:\n${linkDe(x)}\n\nAlicia`
  : `Hola ${x.nombre.split(' ')[0]} 💐\n\nAquí está nuestro espacio con los colores de la boda y todo lo que vamos a ir definiendo:\n${linkDe(x)}\n\nCon cariño,\nAlicia`
const enlaceWA = (x) => `https://wa.me/${numeroWhatsApp(x.telefono)}?text=${encodeURIComponent(textoWA(x))}`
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
function FotosDama({ dama }) {
  const d = useDatos()
  const fotos = d.damas_fotos.filter((f) => f.dama_id === dama.id)
  const [subiendo, setSubiendo] = useState(0)
  const [msg, setMsg] = useState(null)

  async function subir(e) {
    const archivos = [...e.target.files]
    e.target.value = ''
    setSubiendo(archivos.length); setMsg(null)
    let orden = fotos.length
    for (const a of archivos) {
      try {
        const path = await subirFotoDama(a, dama.id)
        await d.crear('damas_fotos', { dama_id: dama.id, path, orden: orden++ })
      } catch (err) { setMsg(err.message) }
      setSubiendo((n) => n - 1)
    }
  }
  async function quitar(f) {
    if (!confirm('¿Quitar esta foto?')) return
    await d.borrar('damas_fotos', f.id)
    await supabase.storage.from('damas').remove([f.path])
  }
  async function mover(f, paso) {
    const lista = [...fotos]
    const k = lista.findIndex((x) => x.id === f.id)
    const j = k + paso
    if (j < 0 || j >= lista.length) return
    ;[lista[k], lista[j]] = [lista[j], lista[k]]
    await Promise.all(lista.map((x, n) => (x.orden !== n ? d.editar('damas_fotos', x.id, { orden: n }) : null)))
  }

  return (
    <div className="dm-fotos-admin">
      {fotos.map((f, n) => (
        <div key={f.id} className="dm-foto-admin">
          <img src={urlFotoDama(f.path)} alt="" />
          <input defaultValue={f.pie ?? ''} placeholder="Pie de foto (opcional)"
            onBlur={(e) => e.target.value !== (f.pie ?? '') && d.editar('damas_fotos', f.id, { pie: e.target.value || null })} />
          <div className="dm-foto-botones">
            <button onClick={() => mover(f, -1)} disabled={n === 0} aria-label="Antes">↑</button>
            <button onClick={() => mover(f, 1)} disabled={n === fotos.length - 1} aria-label="Después">↓</button>
            <button onClick={() => quitar(f)} aria-label="Quitar">✕</button>
          </div>
        </div>
      ))}
      <label className="btn secundario">
        {subiendo ? `Subiendo ${subiendo}…` : '📷 Agregar fotos'}
        <input type="file" accept="image/*" multiple hidden onChange={subir} />
      </label>
      {msg && <div className="aviso error">{msg}</div>}
    </div>
  )
}

function EditarDama({ dama, paleta, total, onCerrar, onPrevia }) {
  const d = useDatos()
  const [f, setF] = useState(() => ({
    nombre: '', telefono: '', rol: 'Bridesmaid', color_id: null, etapa: 'propuesta',
    reunion_fecha: '', reunion_hora: '', reunion_lugar: '', carta: '', impresa_texto: '', impresa_fotos: [],
    ...(dama ?? {}),
    mensajes: dama?.mensajes?.length ? dama.mensajes : [''],
  }))
  const [msg, setMsg] = useState(null)
  const [guardada, setGuardada] = useState(dama)
  const [copiado, setCopiado] = useState(false)
  const [imprimir, setImprimir] = useState(false)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const setMsgN = (n) => (e) => setF((x) => ({ ...x, mensajes: x.mensajes.map((m, k) => (k === n ? e.target.value : m)) }))

  async function guardar(cerrar = true) {
    if (!f.nombre.trim()) { setMsg('Escribe su nombre'); return null }
    const fila = {
      nombre: f.nombre.trim(), telefono: f.telefono?.trim() || null, rol: f.rol, color_id: f.color_id || null, etapa: f.etapa,
      mensajes: f.mensajes.map((m) => m.trim()).filter(Boolean),
      reunion_fecha: f.reunion_fecha || null, reunion_hora: f.reunion_hora?.trim() || null, reunion_lugar: f.reunion_lugar?.trim() || null,
      carta: f.carta?.trim() || null,
      impresa_texto: f.impresa_texto?.trim() || null,
      impresa_fotos: f.impresa_fotos || [],
      ...(f.etapa === 'dama' && !guardada?.si_en ? { si_en: new Date().toISOString() } : {}),
    }
    try {
      let nueva
      if (guardada?.id) { await d.editar('damas', guardada.id, fila); nueva = { ...guardada, ...fila } }
      else nueva = await d.crear('damas', { ...fila, orden: total })
      setGuardada(nueva)
      if (cerrar) onCerrar()
      return nueva
    } catch (e) { setMsg(e.message); return null }
  }

  // Lo que lleva escrito, aunque todavía no lo guarde
  const actual = () => ({
    ...guardada, ...f, nombre: f.nombre || 'Amiga',
    mensajes: f.mensajes.map((m) => m.trim()).filter(Boolean),
  })

  async function compartir(tipo) {
    const x = await guardar(false)
    if (!x) return
    if (tipo === 'copiar') {
      try { await navigator.clipboard.writeText(linkDe(x)); setCopiado(true); setTimeout(() => setCopiado(false), 1500) } catch { /* nada */ }
    } else window.location.href = enlaceWA(x)
  }

  async function borrar() {
    if (!confirm(`¿Quitar a ${guardada.nombre}? Su enlace dejará de funcionar.`)) return
    await d.borrar('damas', guardada.id)
    onCerrar()
  }

  return (
    <Sheet abierto onCerrar={onCerrar} titulo={guardada?.id ? `Para ${guardada.nombre.split(' ')[0]} ♡` : 'Nueva bridesmaid'}>
      <Campo label="Nombre"><input value={f.nombre} onChange={set('nombre')} placeholder="Nombre y apellido" /></Campo>
      <Campo label="WhatsApp"><input type="tel" value={f.telefono ?? ''} onChange={set('telefono')} placeholder="7000 0000" /></Campo>
      <Campo label="¿Qué ve al abrir su enlace?">
        <Chips valor={f.etapa} onCambio={(v) => setF((x) => ({ ...x, etapa: v }))}
          opciones={[{ valor: 'propuesta', label: '💌 La sorpresa' }, { valor: 'dama', label: '💐 Ya dijo que sí' }]} />
      </Campo>
      <p className="ayuda">
        {f.etapa === 'propuesta'
          ? 'Verá sus fotos y tus mensajes, y al final la invitación a reunirse. No se menciona nada de bridesmaids.'
          : 'Verá los colores, su carta y toda la información de la boda.'}
      </p>

      <h3 className="dm-sub-admin">💬 Tus mensajes para ella</h3>
      {f.mensajes.map((m, n) => (
        <div key={n} className="dm-mensaje-admin">
          <textarea rows={3} value={m} onChange={setMsgN(n)} placeholder={n === 0 ? 'Ej. ¿Te acuerdas cuando teníamos 8 años…?' : 'Otro mensaje'} />
          {f.mensajes.length > 1 && <button className="btn-icono" onClick={() => setF((x) => ({ ...x, mensajes: x.mensajes.filter((_, k) => k !== n) }))}>✕</button>}
        </div>
      ))}
      <button className="enlace" onClick={() => setF((x) => ({ ...x, mensajes: [...x.mensajes, ''] }))}>＋ Otro mensaje</button>

      <h3 className="dm-sub-admin">📷 Fotos juntas</h3>
      {guardada?.id
        ? <FotosDama dama={guardada} />
        : <button className="btn secundario" onClick={() => guardar(false)}>Guardar para poder subir fotos</button>}
      <p className="ayuda">Se muestran en orden, intercaladas con tus mensajes.</p>

      <h3 className="dm-sub-admin">📍 Reunión con ella (opcional)</h3>
      <p className="ayuda">Si la dejas vacía, se usa la reunión general para todas.</p>
      <div className="dos-col">
        <Campo label="Fecha"><input type="date" value={f.reunion_fecha ?? ''} onChange={set('reunion_fecha')} /></Campo>
        <Campo label="Hora"><input value={f.reunion_hora ?? ''} onChange={set('reunion_hora')} placeholder="4:00 pm" /></Campo>
      </div>
      <Campo label="Lugar"><input value={f.reunion_lugar ?? ''} onChange={set('reunion_lugar')} placeholder="Ej. Café en la Zona Rosa" /></Campo>

      <h3 className="dm-sub-admin">🖨️ Invitación impresa (¿quieres ser mi bridesmaid?)</h3>
      <p className="ayuda">La que le darás en persona. Aquí va lo personal de ella; el diseño lo eliges al imprimir.</p>
      <Campo label="Carta para ella">
        <textarea rows={7} value={f.impresa_texto ?? ''} onChange={set('impresa_texto')}
          placeholder={'Ej. Desde que nos conocimos en el colegio has estado en cada momento importante de mi vida…\n\nNo me imagino este día sin ti a mi lado.'} />
      </Campo>
      <Campo label="Fotos para la tira">
        {guardada?.id
          ? <ElegirFotosImpresa dama={{ ...guardada, impresa_fotos: f.impresa_fotos }} fotos={d.damas_fotos.filter((x) => x.dama_id === guardada.id)}
              onCambio={(ids) => setF((x) => ({ ...x, impresa_fotos: ids }))} />
          : <p className="ayuda">Guárdala primero para poder elegir fotos.</p>}
      </Campo>
      {guardada?.id && <button className="btn secundario" onClick={async () => { const x = await guardar(false); if (x) setImprimir(true) }}>👀 Ver e imprimir</button>}
      {imprimir && <VistaImpresa damas={[{ ...guardada, ...f }]} todasLasFotos={d.damas_fotos} paleta={paleta} onCerrar={() => setImprimir(false)} />}

      <h3 className="dm-sub-admin">💐 Cuando ya sea bridesmaid</h3>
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
      <Campo label="Unas palabras para ella en la hoja de detalles de la boda (opcional)">
        <textarea rows={3} value={f.carta ?? ''} onChange={set('carta')} />
      </Campo>

      {msg && <div className="aviso error">{msg}</div>}
      <div className="dm-compartir">
        <button className="btn secundario" onClick={() => onPrevia(actual())}>👀 Ver cómo la verá</button>
        <div className="acciones">
          <button className="btn secundario" onClick={() => compartir('copiar')}>{copiado ? '✓ Copiado' : '🔗 Copiar enlace'}</button>
          <button className="btn secundario" onClick={() => compartir('wa')}>💬 WhatsApp</button>
        </div>
        <p className="ayuda">Al copiar o enviar, se guardan los cambios. El enlace es solo para ella y siempre muestra lo último que guardes.</p>
      </div>
      <button className="btn grande" onClick={() => guardar(true)}>Guardar</button>
      {guardada?.id && <button className="enlace rojo" onClick={borrar}>Quitar de la lista</button>}
    </Sheet>
  )
}

// ---------- Reunión general ----------
function Reunion({ onCerrar }) {
  const [cfg, guardar] = useAjustes()
  const claves = ['damas_reunion_texto', 'damas_reunion_fecha', 'damas_reunion_hora', 'damas_reunion_lugar']
  const [f, setF] = useState(() => Object.fromEntries(claves.map((k) => [k, cfg[k] ?? ''])))
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  return (
    <Sheet abierto onCerrar={onCerrar} titulo="Invitación a reunirse">
      <p className="ayuda">Es lo último que ven en la sorpresa. Vale para todas, salvo a las que les pongas una reunión propia.</p>
      <Campo label="Mensaje final"><textarea rows={3} value={f.damas_reunion_texto} onChange={set('damas_reunion_texto')} /></Campo>
      <div className="dos-col">
        <Campo label="Fecha"><input type="date" value={f.damas_reunion_fecha} onChange={set('damas_reunion_fecha')} /></Campo>
        <Campo label="Hora"><input value={f.damas_reunion_hora} onChange={set('damas_reunion_hora')} placeholder="4:00 pm" /></Campo>
      </div>
      <Campo label="Lugar"><input value={f.damas_reunion_lugar} onChange={set('damas_reunion_lugar')} placeholder="Ej. Mi casa 🏡" /></Campo>
      {msg && <div className="aviso error">{msg}</div>}
      <button className="btn grande" onClick={async () => { try { await guardar(f); onCerrar() } catch (e) { setMsg(e.message) } }}>Guardar</button>
    </Sheet>
  )
}

// ---------- Estilo de la carta ----------
function EstiloCarta({ paleta, onCerrar }) {
  const d = useDatos()
  const [cfg, guardar] = useAjustes()
  const claves = ['carta_titulo', 'carta_texto', 'carta_fondo', 'carta_acento', 'carta_letra']
  const [f, setF] = useState(() => Object.fromEntries(claves.map((k) => [k, cfg[k] ?? ''])))
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const ejemplo = d.damas.find((x) => x.etapa === 'dama') || d.damas[0] || { nombre: 'Sofía' }
  const fondos = ['#FFFFFF', '#FBF8F4', ...paleta.map((c) => c.hex)]
  return (
    <Sheet abierto onCerrar={onCerrar} titulo="Hoja de detalles de la boda">
      <div className="carta-mini"><Carta dama={ejemplo} cfg={{ ...cfg, ...f }} paleta={paleta} /></div>
      <Campo label="Letra"><Chips valor={f.carta_letra || 'clasica'} onCambio={(v) => setF((x) => ({ ...x, carta_letra: v }))} opciones={LETRAS} /></Campo>
      <Campo label="Color del papel">
        <div className="dm-elegir">
          {fondos.map((h) => <button key={h} className={`dm-op ${f.carta_fondo === h ? 'activo' : ''}`} onClick={() => setF((x) => ({ ...x, carta_fondo: h }))}><span className="dm-punto" style={{ background: h }} /></button>)}
        </div>
      </Campo>
      <Campo label="Color de los detalles">
        <div className="dm-elegir">
          <button className={`dm-op ${!f.carta_acento ? 'activo' : ''}`} onClick={() => setF((x) => ({ ...x, carta_acento: '' }))}>El principal</button>
          {paleta.map((c) => <button key={c.id} className={`dm-op ${f.carta_acento === c.hex ? 'activo' : ''}`} onClick={() => setF((x) => ({ ...x, carta_acento: c.hex }))}><span className="dm-punto" style={{ background: c.hex }} /></button>)}
        </div>
      </Campo>
      <Campo label="Título"><input value={f.carta_titulo} onChange={set('carta_titulo')} /></Campo>
      <Campo label="Texto para todas"><textarea rows={4} value={f.carta_texto} onChange={set('carta_texto')} /></Campo>
      <p className="ayuda">Los detalles de la boda (hora, lugar, itinerario y vestimenta) salen de los ajustes de la invitación.</p>
      {msg && <div className="aviso error">{msg}</div>}
      <button className="btn grande" onClick={async () => { try { await guardar(f); onCerrar() } catch (e) { setMsg(e.message) } }}>Guardar</button>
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
  const [reunion, setReunion] = useState(false)
  const [estilo, setEstilo] = useState(false)
  const [carta, setCarta] = useState(null)
  const [tarjeta, setTarjeta] = useState(null)
  const [copiado, setCopiado] = useState(null)

  useEffect(() => { document.body.style.overflow = preview ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [preview])


  async function copiar(x) {
    try { await navigator.clipboard.writeText(linkDe(x)); setCopiado(x.id); setTimeout(() => setCopiado(null), 1500) } catch { /* nada */ }
  }

  function verPrevia(x) {
    const fotos = x ? d.damas_fotos.filter((f) => f.dama_id === x.id).map((f) => ({ path: f.path, pie: f.pie })) : []
    if (x?.etapa === 'propuesta') {
      setPreview({
        etapa: 'propuesta', nombre: x.nombre, mensajes: x.mensajes || [], fotos, confirmo_en: null,
        paleta: paleta.map((c) => c.hex),
        reunion: {
          fecha: x.reunion_fecha || cfg.damas_reunion_fecha || null, hora: x.reunion_hora || cfg.damas_reunion_hora || null,
          lugar: x.reunion_lugar || cfg.damas_reunion_lugar || null, texto: cfg.damas_reunion_texto || null,
        },
      })
      return
    }
    const config = Object.fromEntries(Object.entries(cfg).filter(([k]) => k.startsWith('damas_') || k.startsWith('carta_') || k.startsWith('inv_')))
    setPreview({
      etapa: 'dama', si_en: x?.si_en ?? new Date().toISOString(),
      agenda: [...d.damas_agenda].sort((a, b) => a.fecha.localeCompare(b.fecha)),
      tareas: [...d.damas_tareas].sort((a, b) => a.orden - b.orden).map((t) => ({ ...t, hecha: !!x && d.damas_hechas.some((h) => h.dama_id === x.id && h.tarea_id === t.id) })),
      vestidos: [...d.vestidos].sort((a, b) => b.favorito - a.favorito), nombre: x?.nombre ?? 'Amiga', rol: x?.rol ?? 'Bridesmaid', color_id: x?.color_id ?? null, carta: x?.carta ?? null, fotos,
      paleta, config, grupo: d.damas.filter((g) => g.etapa === 'dama').map((g) => ({ nombre: g.nombre.split(' ')[0], color_id: g.color_id, rol: g.rol })),
    })
  }

  async function dijoQueSi(x) {
    if (!confirm(`¿${x.nombre.split(' ')[0]} dijo que sí? 💙\n\nSu mismo enlace se convierte en su espacio de bridesmaid y, al abrirlo, verá la celebración con su tarjeta.`)) return
    await d.editar('damas', x.id, { etapa: 'dama', si_en: new Date().toISOString() })
  }

  async function usarPrincipal(a) {
    const actual = paleta.find((c) => c.rol === 'principal')
    if (!confirm(`¿Cambiar el color principal a ${a.nombre}?`)) return
    const fila = { nombre: a.nombre, hex: a.hex, pantone: a.pantone, rol: 'principal' }
    if (actual) await d.editar('paleta', actual.id, fila)
    else await d.crear('paleta', { ...fila, orden: 0 })
  }

  function estado(x) {
    if (x.etapa === 'dama') {
      const n = d.damas_hechas.filter((h) => h.dama_id === x.id).length
      const lista = d.damas_tareas.length ? ` · ✅ ${Math.min(n, d.damas_tareas.length)}/${d.damas_tareas.length}` : ''
      return (x.vista_en ? '💐 Bridesmaid · ya vio su espacio' : '💐 Bridesmaid') + lista
    }
    if (x.confirmo_en) return '💌 ✅ Confirmó la reunión'
    return x.vista_en ? '💌 Ya abrió la sorpresa' : '💌 Sorpresa sin abrir'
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

      {paleta.length > 0 && <Cortejo paleta={paleta} onUsarPrincipal={usarPrincipal} />}

      <Vestidos paleta={paleta} />

      <div className="acciones">
        <button className="btn secundario" onClick={() => setReunion(true)}>📍 Reunión</button>
        <button className="btn secundario" onClick={() => setEstilo(true)}>📄 Hoja de detalles</button>
      </div>

      <section className="tarjeta" onClick={() => setMensaje(true)}>
        <div className="fila-entre">
          <h3>Bienvenida (cuando ya dijeron que sí)</h3>
          <span className="meta">Editar ›</span>
        </div>
        <p className="detalle dm-recorte">{cfg.damas_bienvenida || 'Escribe unas palabras de bienvenida.'}</p>
      </section>

      <section className="tarjeta">
        <div className="fila-entre">
          <h3>Las chicas</h3>
          <button className="enlace" onClick={() => setDama({})}>＋ Agregar</button>
        </div>
        {d.damas.length > 1 && (
          <button className="btn secundario" onClick={() => setTarjeta([...d.damas])}>🖨️ Imprimir las invitaciones de todas</button>
        )}
        {!d.damas.length && <Vacio emoji="💐" texto="Agrega a tus bridesmaids para enviarles su enlace." />}
        {d.damas.map((x) => {
          const c = paleta.find((p) => p.id === x.color_id)
          return (
            <div key={x.id} className="dm-chica">
              <button className="dm-chica-fila" onClick={() => setDama(x)}>
                <span className="dm-punto grande" style={{ background: c?.hex || '#E8E2DA' }} />
                <span className="dm-lista-texto">
                  <b>{x.nombre}</b>
                  <small>{estado(x)}{c ? ` · ${c.nombre}` : ''}</small>
                </span>
              </button>
              <div className="dm-acciones">
                <a className="btn" href={enlaceWA(x)} target="_blank" rel="noreferrer">WhatsApp</a>
                <button className="btn secundario" onClick={() => copiar(x)}>{copiado === x.id ? '✓ Copiado' : '🔗 Link'}</button>
                <button className="btn secundario" onClick={() => verPrevia(x)}>👀 Ver</button>
                <button className="btn secundario" onClick={() => setTarjeta([x])}>🖨️ Impresa</button>
                <button className="btn secundario" onClick={() => setCarta(x)}>📄 Detalles</button>
                {x.etapa === 'propuesta' && (
                  <button className="btn dm-dijo-si" onClick={() => dijoQueSi(x)}>🎉 ¡Dijo que sí!</button>
                )}
              </div>
            </div>
          )
        })}
        {!d.damas.length && paleta.length > 0 && <button className="btn secundario" onClick={() => verPrevia(null)}>👀 Ver cómo se verá</button>}
      </section>

      <AdminAgenda />
      <AdminChecklist paleta={paleta} />

      {color && <EditarColor color={color.id ? color : null} total={paleta.length} onCerrar={() => setColor(null)} />}
      {dama && <EditarDama dama={dama.id ? dama : null} paleta={paleta} total={d.damas.length} onCerrar={() => setDama(null)} onPrevia={verPrevia} />}
      {mensaje && <Mensaje onCerrar={() => setMensaje(false)} />}
      {reunion && <Reunion onCerrar={() => setReunion(false)} />}
      {estilo && <EstiloCarta paleta={paleta} onCerrar={() => setEstilo(false)} />}
      {tarjeta && <VistaImpresa damas={tarjeta} todasLasFotos={d.damas_fotos} paleta={paleta} onCerrar={() => setTarjeta(null)} />}
      {carta && <VistaCarta dama={carta} cfg={cfg} paleta={paleta} onCerrar={() => setCarta(null)} />}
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

