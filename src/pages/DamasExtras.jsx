import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../lib/supabase'
import { urlFotoDama } from '../lib/files'
import { useDatos } from '../lib/data'
import { Campo, Sheet } from '../components/ui'
import { Tarjeta } from './DamasTarjeta'
import { fechaBonita } from './DamasPropuesta'
import Hortensia from '../components/Hortensia'

const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// ---------------- 1) El momento del sí ----------------

/** Pantalla de bienvenida con confeti y su tarjeta de propuesta como recuerdo */
export function Celebracion({ v, cfg, paleta, onEntrar }) {
  const nombre = (v.nombre || '').split(' ')[0]
  const colores = paleta.length ? paleta.map((c) => c.hex) : ['#9BB3CF', '#F3CDC4', '#F9D38B']
  const principal = (paleta.find((c) => c.rol === 'principal') || paleta[0])?.hex
  const foto = v.fotos?.[0] ? urlFotoDama(v.fotos[0].path) : null
  const piezas = useMemo(
    () => Array.from({ length: 70 }, (_, i) => ({
      left: Math.random() * 100, delay: Math.random() * 2.2, dur: 3.2 + Math.random() * 2.6,
      color: colores[i % colores.length], giro: Math.random() * 360, ancho: 6 + Math.random() * 6, forma: i % 3,
    })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const zoom = Math.min(0.62, (window.innerWidth - 56) / 480)
  return createPortal(
    <div className="ce" style={{ '--principal': principal || '#9BB3CF' }}>
      <div className="ce-confeti" aria-hidden>
        {piezas.map((p, i) => (
          <i key={i} className={`f${p.forma}`} style={{ left: `${p.left}%`, background: p.color, width: p.ancho, height: p.forma === 1 ? p.ancho : p.ancho * 1.7,
            animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, '--giro': `${p.giro}deg` }} />
        ))}
      </div>
      <div className="ce-contenido">
        <Hortensia color={principal || '#9BB3CF'} semilla={2} className="hz-esq hz-izq" />
        <Hortensia color={principal || '#9BB3CF'} semilla={6} className="hz-esq hz-der" />
        <p className="ce-caps ce-a1">¡dijiste que sí!</p>
        <h1 className="ce-a2">Bienvenida al equipo, {nombre} 💙</h1>
        <p className="ce-sub ce-a3">{cfg.damas_si_texto || 'Gracias por caminar conmigo hacia el día más especial de mi vida. Aquí vas a encontrar todo lo que necesitas.'}</p>
        <div className="ce-tarjeta ce-a4" style={{ zoom }}>
          <Tarjeta nombre={nombre} foto={foto} cfg={cfg} principal={principal} />
        </div>
        <button className="ce-boton ce-a5" onClick={onEntrar}>Entrar a mi espacio ♡</button>
        <p className="ce-firma ce-a5">con amor, <span>Alicia</span></p>
      </div>
    </div>,
    document.body,
  )
}

// ---------------- 7) Agenda ----------------

function horaA24(texto) {
  const m = (texto || '').toLowerCase().match(/(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?\s*m|p\.?\s*m)?/)
  if (!m) return null
  let h = Number(m[1])
  const min = Number(m[2] || 0)
  if (m[3]?.startsWith('p') && h < 12) h += 12
  if (m[3]?.startsWith('a') && h === 12) h = 0
  if (h > 23 || min > 59) return null
  return [h, min]
}

/** Descarga un .ics: en iPhone y Android abre "Agregar al calendario" */
function agregarCalendario(e) {
  const fecha = e.fecha.replaceAll('-', '')
  const hm = horaA24(e.hora)
  let inicio, fin
  if (hm) {
    const d = new Date(`${e.fecha}T00:00:00`)
    d.setHours(hm[0], hm[1])
    const f = new Date(d.getTime() + 2 * 3600e3)
    const fmt = (x) => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}T${String(x.getHours()).padStart(2, '0')}${String(x.getMinutes()).padStart(2, '0')}00`
    inicio = `DTSTART:${fmt(d)}`
    fin = `DTEND:${fmt(f)}`
  } else {
    const d = new Date(`${e.fecha}T00:00:00`)
    d.setDate(d.getDate() + 1)
    inicio = `DTSTART;VALUE=DATE:${fecha}`
    fin = `DTEND;VALUE=DATE:${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  }
  const limpiar = (t) => (t || '').replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Boda Alicia y Harold//ES', 'BEGIN:VEVENT',
    `UID:${e.id}@boda-alicia-harold`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    inicio, fin, `SUMMARY:${limpiar(`💐 ${e.titulo}`)}`,
    e.lugar ? `LOCATION:${limpiar(e.lugar)}` : null, e.nota ? `DESCRIPTION:${limpiar(e.nota)}` : null,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${limpiar(e.titulo)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${e.titulo.replace(/[^\p{L}\p{N} ]/gu, '').trim() || 'evento'}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

export function AgendaDamas({ agenda = [] }) {
  const [pasadas, setPasadas] = useState(false)
  if (!agenda.length) return null
  const hoy = hoyISO()
  const proximas = agenda.filter((e) => e.fecha >= hoy)
  const viejas = agenda.filter((e) => e.fecha < hoy)
  const dias = (f) => Math.round((new Date(`${f}T00:00:00`) - new Date(`${hoy}T00:00:00`)) / 864e5)
  return (
    <section className="dm-tarjeta">
      <h2>Nuestra agenda</h2>
      <ul className="ag-lista">
        {proximas.map((e, i) => {
          const n = dias(e.fecha)
          return (
            <li key={e.id} className={i === 0 ? 'ag-siguiente' : ''}>
              <div className="ag-fecha">
                <b>{Number(e.fecha.slice(8))}</b>
                <span>{['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][Number(e.fecha.slice(5, 7)) - 1]}</span>
              </div>
              <div className="ag-texto">
                <p className="ag-titulo">{e.titulo}</p>
                <p className="ag-detalle">{fechaBonita(e.fecha)}{e.hora ? ` · ${e.hora}` : ''}</p>
                {e.lugar && <p className="ag-detalle">📍 {e.lugar}</p>}
                {e.nota && <p className="ag-nota">{e.nota}</p>}
                <div className="ag-pie">
                  <span className="ag-falta">{n === 0 ? '¡Es hoy!' : n === 1 ? 'Mañana' : `En ${n} días`}</span>
                  <button className="ag-cal" onClick={() => agregarCalendario(e)}>📅 Agregar a mi calendario</button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      {!proximas.length && <p className="dm-ayuda">Ya pasaron todas las fechas por ahora 💙</p>}
      {viejas.length > 0 && (
        <button className="ag-ver-pasadas" onClick={() => setPasadas((x) => !x)}>{pasadas ? 'Ocultar' : `Ver ${viejas.length} que ya pasaron`}</button>
      )}
      {pasadas && (
        <ul className="ag-lista pasadas">
          {viejas.map((e) => <li key={e.id}><div className="ag-texto"><p className="ag-titulo">✓ {e.titulo}</p><p className="ag-detalle">{fechaBonita(e.fecha)}</p></div></li>)}
        </ul>
      )}
    </section>
  )
}

// ---------------- 8) Checklist ----------------

const MESES_CK = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const diasHasta = (f) => Math.round((new Date(`${f}T00:00:00`) - new Date(`${hoyISO()}T00:00:00`)) / 864e5)
export function etiquetaFecha(f, hecha) {
  if (!f) return null
  const corta = `${Number(f.slice(8))} ${MESES_CK[Number(f.slice(5, 7)) - 1]}`
  if (hecha) return { texto: corta, clase: '' }
  const n = diasHasta(f)
  if (n < 0) return { texto: `${corta} · venció hace ${-n} ${-n === 1 ? 'día' : 'días'}`, clase: 'vencida' }
  if (n === 0) return { texto: `${corta} · ¡es hoy!`, clase: 'pronto' }
  if (n === 1) return { texto: `${corta} · mañana`, clase: 'pronto' }
  return { texto: `${corta} · en ${n} días`, clase: n <= 7 ? 'pronto' : '' }
}
const porFecha = (a, b) => (a.fecha || '9999').localeCompare(b.fecha || '9999')

export function ChecklistDamas({ tareas = [], propias = [], token, previa }) {
  const [lista, setLista] = useState(tareas)
  const [mias, setMias] = useState(propias)
  const [nueva, setNueva] = useState('')
  const [fechaNueva, setFechaNueva] = useState('')
  const [guardando, setGuardando] = useState(false)
  const total = lista.length + mias.length
  const hechas = lista.filter((t) => t.hecha).length + mias.filter((t) => t.hecha).length
  const todasAlicia = lista.length > 0 && lista.every((t) => t.hecha)

  async function marcar(t) {
    const hecha = !t.hecha
    setLista((l) => l.map((x) => (x.id === t.id ? { ...x, hecha } : x)))
    if (previa) return
    const { error } = await supabase.rpc('damas_marcar', { p_token: token, p_tarea: t.id, p_hecha: hecha })
    if (error) setLista((l) => l.map((x) => (x.id === t.id ? { ...x, hecha: !hecha } : x)))
  }
  async function marcarMia(t) {
    const hecha = !t.hecha
    setMias((l) => l.map((x) => (x.id === t.id ? { ...x, hecha } : x)))
    if (previa) return
    const { error } = await supabase.rpc('damas_propia_marcar', { p_token: token, p_id: t.id, p_hecha: hecha })
    if (error) setMias((l) => l.map((x) => (x.id === t.id ? { ...x, hecha: !hecha } : x)))
  }
  async function agregar(e) {
    e.preventDefault()
    const texto = nueva.trim()
    if (!texto || guardando) return
    if (previa) { setMias((l) => [...l, { id: `p${Date.now()}`, texto, hecha: false, fecha: fechaNueva || null }]); setNueva(''); setFechaNueva(''); return }
    setGuardando(true)
    const { data, error } = await supabase.rpc('damas_propia_agregar', { p_token: token, p_texto: texto, p_fecha: fechaNueva || null })
    setGuardando(false)
    if (!error && data) { setMias((l) => [...l, data]); setNueva(''); setFechaNueva('') }
  }
  async function cambiarFecha(t, fecha) {
    setMias((l) => l.map((x) => (x.id === t.id ? { ...x, fecha: fecha || null } : x)))
    if (!previa) await supabase.rpc('damas_propia_fecha', { p_token: token, p_id: t.id, p_fecha: fecha || null })
  }
  async function borrar(t) {
    setMias((l) => l.filter((x) => x.id !== t.id))
    if (!previa) await supabase.rpc('damas_propia_borrar', { p_token: token, p_id: t.id })
  }

  const Item = ({ t, onMarcar, onBorrar, onFecha }) => {
    const ef = etiquetaFecha(t.fecha, t.hecha)
    return (
      <li>
        <button className={t.hecha ? 'hecha' : ''} onClick={() => onMarcar(t)}>
          <span className="ck-caja">{t.hecha ? '✓' : ''}</span>
          <span className="ck-texto">
            <span>{t.texto}</span>
            {t.nota && <small>{t.nota}</small>}
            {ef && !onFecha && <small className={`ck-fecha ${ef.clase}`}>📅 {ef.texto}</small>}
          </span>
        </button>
        {onFecha && (
          <label className={`ck-fecha-btn ${ef ? ef.clase : 'vacia'}`} title="Fecha (opcional)">
            {ef ? `📅 ${ef.texto.split(' · ')[0]}` : '📅'}
            <input type="date" value={t.fecha || ''} onChange={(e) => onFecha(t, e.target.value)} aria-label={`Fecha para ${t.texto}`} />
          </label>
        )}
        {onBorrar && <button className="ck-quitar" onClick={() => onBorrar(t)} aria-label={`Quitar ${t.texto}`}>✕</button>}
      </li>
    )
  }

  return (
    <section className="dm-tarjeta">
      <h2>Mi checklist</h2>
      {total > 0 && (
        <div className="ck-progreso">
          <div><span style={{ width: `${(hechas / total) * 100}%` }} /></div>
          <b>{hechas}/{total}</b>
        </div>
      )}

      {lista.length > 0 && (
        <div className="ck-grupo de-alicia">
          <p className="ck-grupo-titulo">💙 Lo que te pidió Alicia</p>
          {todasAlicia && <p className="ck-lista-todo">¡Lista con lo de Alicia! Ella ya lo sabe 💙</p>}
          <ul className="ck-lista">{[...lista].sort(porFecha).map((t) => <Item key={t.id} t={t} onMarcar={marcar} />)}</ul>
        </div>
      )}

      <div className="ck-grupo mias">
        <p className="ck-grupo-titulo">✍️ Mis pendientes</p>
        {mias.length > 0 && <ul className="ck-lista">{[...mias].sort(porFecha).map((t) => <Item key={t.id} t={t} onMarcar={marcarMia} onBorrar={borrar} onFecha={cambiarFecha} />)}</ul>}
        {mias.some((t) => t.fecha && !t.hecha && etiquetaFecha(t.fecha, false)?.clase === 'vencida') && <p className="ck-aviso">Tienes algo vencido; cámbiale la fecha si se movió ♡</p>}
        <form className="ck-agregar" onSubmit={agregar}>
          <input value={nueva} maxLength={200} onChange={(e) => setNueva(e.target.value)} placeholder="Agrega algo tuyo, ej. cita de uñas" />
          <label className={`ck-fecha-btn grande ${fechaNueva ? '' : 'vacia'}`} title="Fecha (opcional)">
            {fechaNueva ? `📅 ${etiquetaFecha(fechaNueva, true).texto}` : '📅'}
            <input type="date" value={fechaNueva} min={hoyISO()} onChange={(e) => setFechaNueva(e.target.value)} aria-label="Fecha (opcional)" />
          </label>
          <button disabled={!nueva.trim() || guardando}>＋</button>
        </form>
      </div>
      <p className="dm-ayuda">Lo de Alicia ella lo ve para saber cómo vas. Tus pendientes son para ti ♡</p>
    </section>
  )
}

// ---------------- Administración (app de la boda) ----------------

function EditarEvento({ evento, onCerrar }) {
  const d = useDatos()
  const [f, setF] = useState({ titulo: '', fecha: '', hora: '', lugar: '', nota: '', ...(evento ?? {}) })
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  async function guardar() {
    if (!f.titulo.trim() || !f.fecha) { setMsg('Ponle nombre y fecha'); return }
    const fila = { titulo: f.titulo.trim(), fecha: f.fecha, hora: f.hora?.trim() || null, lugar: f.lugar?.trim() || null, nota: f.nota?.trim() || null }
    try {
      if (evento?.id) await d.editar('damas_agenda', evento.id, fila)
      else await d.crear('damas_agenda', fila)
      onCerrar()
    } catch (e) { setMsg(e.message) }
  }
  return (
    <Sheet abierto onCerrar={onCerrar} titulo={evento?.id ? 'Editar fecha' : 'Nueva fecha'}>
      <Campo label="¿Qué es?"><input value={f.titulo} onChange={set('titulo')} placeholder="Ej. Prueba de vestidos" /></Campo>
      <Campo label="Fecha"><input type="date" value={f.fecha} onChange={set('fecha')} /></Campo>
      <Campo label="Hora (opcional)"><input value={f.hora ?? ''} onChange={set('hora')} placeholder="Ej. 3:00 pm" /></Campo>
      <Campo label="Lugar (opcional)"><input value={f.lugar ?? ''} onChange={set('lugar')} placeholder="Ej. Casa de Alicia" /></Campo>
      <Campo label="Nota para ellas (opcional)"><textarea rows={3} value={f.nota ?? ''} onChange={set('nota')} placeholder="Ej. Lleven sus zapatos" /></Campo>
      {msg && <div className="aviso error">{msg}</div>}
      <button className="btn grande" onClick={guardar}>Guardar</button>
      {evento?.id && <button className="enlace rojo" onClick={async () => { if (confirm('¿Quitar esta fecha?')) { await d.borrar('damas_agenda', evento.id); onCerrar() } }}>Quitar esta fecha</button>}
    </Sheet>
  )
}

export function AdminAgenda() {
  const d = useDatos()
  const [ev, setEv] = useState(null)
  const lista = [...d.damas_agenda].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const hoy = hoyISO()
  return (
    <section className="tarjeta">
      <div className="fila-entre">
        <h3>📅 Agenda de las chicas</h3>
        <button className="enlace" onClick={() => setEv({})}>＋ Fecha</button>
      </div>
      {!lista.length && <p className="ayuda">Agrega fechas como la prueba de vestidos, la despedida o el ensayo. Ellas las ven en su enlace y las pasan a su calendario con un toque.</p>}
      <ul className="dm-lista">
        {lista.map((e) => (
          <li key={e.id} style={{ opacity: e.fecha < hoy ? 0.5 : 1 }}>
            <button onClick={() => setEv(e)}>
              <span className="dm-lista-texto">
                <b>{e.titulo}</b>
                <small>{fechaBonita(e.fecha)}{e.hora ? ` · ${e.hora}` : ''}{e.lugar ? ` · ${e.lugar}` : ''}</small>
              </span>
              <span className="meta">›</span>
            </button>
          </li>
        ))}
      </ul>
      {ev && <EditarEvento evento={ev.id ? ev : null} onCerrar={() => setEv(null)} />}
    </section>
  )
}

export function AdminChecklist({ paleta }) {
  const d = useDatos()
  const [nueva, setNueva] = useState('')
  const [editando, setEditando] = useState(null)
  const chicas = d.damas.filter((x) => x.etapa === 'dama')
  const tareas = [...d.damas_tareas].sort((a, b) => (a.fecha || '9999').localeCompare(b.fecha || '9999') || a.orden - b.orden)
  const hecho = (dama, t) => d.damas_hechas.some((h) => h.dama_id === dama && h.tarea_id === t)
  const colorDe = (x) => paleta.find((p) => p.id === x.color_id)?.hex || '#CFC8BE'

  async function agregar() {
    if (!nueva.trim()) return
    await d.crear('damas_tareas', { texto: nueva.trim(), orden: tareas.length })
    setNueva('')
  }

  return (
    <section className="tarjeta">
      <h3>✅ Checklist de las chicas</h3>
      <p className="ayuda">Esta lista la ven todas y la marcan desde su enlace; aquí ves quién va al día. Además, cada una puede agregar sus propios pendientes (salen como "+2 suyas").</p>

      {chicas.length > 0 && tareas.length > 0 && (
        <div className="ck-resumen">
          {chicas.map((x) => {
            const n = tareas.filter((t) => hecho(x.id, t.id)).length
            const atrasadas = tareas.filter((t) => t.fecha && t.fecha < hoyISO() && !hecho(x.id, t.id)).length
            return (
              <div key={x.id} className="ck-chica">
                <span className="dm-punto" style={{ background: colorDe(x) }} />
                <span className="ck-nombre">{x.nombre.split(' ')[0]}</span>
                <span className="ck-barra"><span style={{ width: `${(n / tareas.length) * 100}%`, background: n === tareas.length ? '#5BAE7E' : undefined }} /></span>
                <b>{n}/{tareas.length}{atrasadas > 0 && <span className="ck-atrasada"> · ⚠️ {atrasadas}</span>}</b>
                {d.damas_propias.some((q) => q.dama_id === x.id) && (
                  <small className="ck-suyas">+{d.damas_propias.filter((q) => q.dama_id === x.id).length} suyas</small>
                )}
              </div>
            )
          })}
        </div>
      )}

      <ul className="ck-admin">
        {tareas.map((t) => {
          const quienes = chicas.filter((x) => hecho(x.id, t.id))
          return (
            <li key={t.id}>
              {editando === t.id ? (
                <input autoFocus defaultValue={t.texto}
                  onBlur={async (e) => { const v = e.target.value.trim(); setEditando(null); if (v && v !== t.texto) await d.editar('damas_tareas', t.id, { texto: v }) }}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
              ) : (
                <button className="ck-admin-texto" onClick={() => setEditando(t.id)}>
                  <span>{t.texto}</span>
                  <small>
                    {chicas.length ? `${quienes.length}/${chicas.length}` : ''}
                    <span className="ck-puntos">{chicas.map((x) => <i key={x.id} title={x.nombre} style={{ background: hecho(x.id, t.id) ? colorDe(x) : 'transparent', borderColor: colorDe(x) }} />)}</span>
                  </small>
                </button>
              )}
              <label className={`ck-fecha-btn ${t.fecha ? (etiquetaFecha(t.fecha, false)?.clase || '') : 'vacia'}`} title="Fecha límite (opcional)">
                {t.fecha ? `📅 ${etiquetaFecha(t.fecha, true).texto}` : '📅'}
                <input type="date" value={t.fecha || ''} onChange={(e) => d.editar('damas_tareas', t.id, { fecha: e.target.value || null })} aria-label={`Fecha para ${t.texto}`} />
              </label>
              <button className="btn-icono" aria-label={`Quitar ${t.texto}`} onClick={async () => { if (confirm(`¿Quitar "${t.texto}"?`)) await d.borrar('damas_tareas', t.id) }}>✕</button>
            </li>
          )
        })}
      </ul>
      <div className="ck-nueva">
        <input value={nueva} onChange={(e) => setNueva(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && agregar()} placeholder="Ej. Comprar ramo pequeño" />
        <button className="btn" onClick={agregar}>＋</button>
      </div>
    </section>
  )
}
