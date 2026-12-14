import { useEffect, useMemo, useState } from 'react'
import { useDatos } from '../lib/data'
import { supabase } from '../lib/supabase'
import { subirFotoDama, urlFotoDama } from '../lib/files'
import { dinero } from '../lib/format'
import { Barra, Campo, Chips, Sheet, Vacio } from '../components/ui'

const EMOJIS = ['🛍️', '🎁', '💐', '👗', '💄', '🕯️', '🎀', '🍽️', '🏡', '✨']

function tiendaDe(url) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '')
    const conocidas = { temu: 'Temu', shein: 'Shein', amazon: 'Amazon', aliexpress: 'AliExpress', etsy: 'Etsy', walmart: 'Walmart', pinterest: 'Pinterest', 'pin.it': 'Pinterest' }
    const k = Object.keys(conocidas).find((x) => h.includes(x))
    return k ? conocidas[k] : h.split('.')[0]
  } catch { return null }
}

const subtotal = (i) => Number(i.precio) * Number(i.cantidad)
const linkLista = (l) => `${window.location.origin}/l/${l.token}`

// Las fotos de compras viven en el bucket público (nombre aleatorio) para poder compartir la lista
export function Foto({ path, className }) {
  return path ? <img src={urlFotoDama(path)} alt="" className={className} loading="lazy" /> : <div className={`img-vacia ${className || ''}`}>🛍️</div>
}

export function resumenLista(items) {
  const total = items.reduce((s, i) => s + subtotal(i), 0)
  const comprado = items.filter((i) => i.comprado).reduce((s, i) => s + subtotal(i), 0)
  return { total, comprado, falta: total - comprado, piezas: items.reduce((s, i) => s + Number(i.cantidad), 0) }
}

// ---------- Crear / editar lista ----------
function EditarLista({ lista, onCerrar, onBorrada }) {
  const d = useDatos()
  const [f, setF] = useState({ nombre: lista?.nombre ?? '', emoji: lista?.emoji ?? '🛍️', presupuesto: lista?.presupuesto ?? '' })
  const [msg, setMsg] = useState(null)
  async function guardar() {
    if (!f.nombre.trim()) return setMsg('Ponle nombre a la lista')
    const fila = { nombre: f.nombre.trim(), emoji: f.emoji, presupuesto: f.presupuesto === '' ? null : Number(f.presupuesto) }
    try {
      if (lista?.id) await d.editar('listas_compra', lista.id, fila)
      else await d.crear('listas_compra', { ...fila, orden: d.listas_compra.length })
      onCerrar()
    } catch (e) { setMsg(e.message) }
  }
  const [copiado, setCopiado] = useState(false)
  async function duplicar() {
    const nueva = await d.crear('listas_compra', { nombre: `${lista.nombre} (copia)`, emoji: lista.emoji, presupuesto: lista.presupuesto, orden: d.listas_compra.length })
    const items = d.compras_items.filter((i) => i.lista_id === lista.id)
    for (const i of items) {
      const { id, created_at, lista_id, ...resto } = i // eslint-disable-line no-unused-vars
      await d.crear('compras_items', { ...resto, lista_id: nueva.id, comprado: false })
    }
    onCerrar()
  }
  async function compartir(on) {
    await d.editar('listas_compra', lista.id, { compartida: on })
    if (on) { try { await navigator.clipboard.writeText(linkLista(lista)); setCopiado(true); setTimeout(() => setCopiado(false), 1500) } catch { /* */ } }
  }
  async function borrar() {
    if (!confirm(`¿Borrar la lista "${lista.nombre}" con todo lo que tiene?`)) return
    await d.borrar('listas_compra', lista.id)
    onBorrada?.()
    onCerrar()
  }
  return (
    <Sheet abierto onCerrar={onCerrar} titulo={lista?.id ? 'Editar lista' : 'Nueva lista'}>
      <Campo label="Nombre"><input autoFocus value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Ej. Regalos para bridesmaids" /></Campo>
      <Campo label="Ícono">
        <div className="cp-emojis">
          {EMOJIS.map((e) => <button key={e} className={f.emoji === e ? 'activo' : ''} onClick={() => setF({ ...f, emoji: e })}>{e}</button>)}
        </div>
      </Campo>
      <Campo label="Presupuesto (opcional)">
        <input type="number" inputMode="decimal" min="0" step="0.01" value={f.presupuesto} onChange={(e) => setF({ ...f, presupuesto: e.target.value })} placeholder="$0.00" />
      </Campo>
      {msg && <div className="aviso error">{msg}</div>}
      <button className="btn grande" onClick={guardar}>Guardar</button>
      {lista?.id && (
        <>
          <h3 className="dm-sub-admin">Compartir</h3>
          <label className="interruptor">
            <input type="checkbox" checked={!!lista.compartida} onChange={(e) => compartir(e.target.checked)} /> Cualquiera con el enlace puede verla (sin editar)
          </label>
          {lista.compartida && (
            <div className="acciones">
              <button className="btn secundario" onClick={() => compartir(true)}>{copiado ? '✓ Copiado' : '🔗 Copiar enlace'}</button>
              <a className="btn secundario" href={`https://wa.me/?text=${encodeURIComponent(`${lista.emoji} ${lista.nombre}\n${linkLista(lista)}`)}`}>💬 WhatsApp</a>
            </div>
          )}
          <button className="btn secundario" onClick={duplicar}>📄 Duplicar lista</button>
          <button className="enlace rojo" onClick={borrar}>Borrar lista</button>
        </>
      )}
    </Sheet>
  )
}

// ---------- Agregar / editar artículo ----------
function EditarItem({ item, lista, onCerrar }) {
  const d = useDatos()
  const nuevo = !item?.id
  const [f, setF] = useState({
    enlace: item?.enlace ?? '', titulo: item?.titulo ?? '', path: item?.path ?? null, tienda: item?.tienda ?? null,
    precio: item?.precio ?? '', cantidad: item?.cantidad ?? 1, nota: item?.nota ?? '', comprado: item?.comprado ?? false,
    para: item?.para ?? [], lista_id: item?.lista_id ?? lista.id,
  })
  // Al escoger chicas, la cantidad sigue el número de chicas (si no la cambió a mano)
  function togglePara(ids) {
    setF((x) => {
      const sigue = Number(x.cantidad) === Math.max(1, x.para.length)
      return { ...x, para: ids, cantidad: sigue && ids.length ? ids.length : x.cantidad }
    })
  }
  const [estado, setEstado] = useState(null)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  async function leerLink() {
    const url = f.enlace.trim()
    if (!url) return
    setF((x) => ({ ...x, tienda: tiendaDe(url) }))
    setEstado({ t: 'Buscando la foto…' })
    const { data, error } = await supabase.functions.invoke('pin-preview', { body: { url, destino: 'compras' } })
    if (error || data?.error) {
      setEstado({ error: true, t: 'No pude traer la foto de ese link (Temu a veces la bloquea). Puedes subir una captura.' })
      return
    }
    setF((x) => ({ ...x, path: data.path, titulo: x.titulo || (data.title || '').slice(0, 140), enlace: data.enlace || url }))
    setEstado(null)
  }

  async function subirCaptura(e) {
    const a = e.target.files?.[0]; e.target.value = ''
    if (!a) return
    setEstado({ t: 'Subiendo…' })
    try { const path = await subirFotoDama(a, 'compras'); setF((x) => ({ ...x, path })); setEstado(null) } catch (err) { setEstado({ error: true, t: err.message }) }
  }

  async function guardar() {
    const precio = Number(f.precio)
    if (!(precio >= 0) || f.precio === '') return setEstado({ error: true, t: 'Escribe el precio de cada uno' })
    const fila = {
      lista_id: f.lista_id, para: f.para, enlace: f.enlace.trim() || null, titulo: f.titulo.trim() || null, path: f.path, tienda: f.tienda || (f.enlace ? tiendaDe(f.enlace) : null),
      precio, cantidad: Math.max(1, parseInt(f.cantidad, 10) || 1), nota: f.nota.trim() || null, comprado: f.comprado,
    }
    try {
      if (nuevo) await d.crear('compras_items', fila)
      else await d.editar('compras_items', item.id, fila)
      onCerrar()
    } catch (e) { setEstado({ error: true, t: e.message }) }
  }

  async function duplicar() {
    const { id, created_at, ...resto } = item // eslint-disable-line no-unused-vars
    await d.crear('compras_items', { ...resto, comprado: false })
    onCerrar()
  }

  async function borrar() {
    if (!confirm('¿Quitar este artículo?')) return
    await d.borrar('compras_items', item.id)
    onCerrar()
  }

  const total = (Number(f.precio) || 0) * (parseInt(f.cantidad, 10) || 1)

  return (
    <Sheet abierto onCerrar={onCerrar} titulo={nuevo ? 'Agregar a la lista' : 'Editar artículo'}>
      <Campo label="Link del producto (Temu, Shein, Amazon…)">
        <div className="vs-agregar">
          <input value={f.enlace} onChange={set('enlace')} onBlur={() => nuevo && !f.path && f.enlace.trim() && leerLink()} placeholder="Pega aquí el link" inputMode="url" />
          <button className="btn secundario" onClick={leerLink} disabled={!f.enlace.trim()}>Traer foto</button>
        </div>
      </Campo>
      {f.path && <Foto path={f.path} className="cp-foto-grande" />}
      <label className="enlace">📷 {f.path ? 'Cambiar foto' : 'Subir captura'}<input type="file" accept="image/*" hidden onChange={subirCaptura} /></label>
      {estado && <div className={`aviso ${estado.error ? 'error' : ''}`}>{estado.t}</div>}
      <Campo label="¿Qué es?"><input value={f.titulo} onChange={set('titulo')} placeholder="Ej. Bata de satín con nombre" /></Campo>
      <div className="dos-col">
        <Campo label="Precio de cada uno"><input type="number" inputMode="decimal" min="0" step="0.01" value={f.precio} onChange={set('precio')} placeholder="$0.00" /></Campo>
        <Campo label="Cantidad"><input type="number" inputMode="numeric" min="1" step="1" value={f.cantidad} onChange={set('cantidad')} /></Campo>
      </div>
      <div className="cp-total-item"><span>Total</span><b>{dinero(total)}</b></div>
      <Campo label="Nota (talla, color, para quién…)"><input value={f.nota} onChange={set('nota')} placeholder="Ej. Color celeste, talla M" /></Campo>
      {d.damas.length > 0 && (
        <Campo label="¿Para quién es? (opcional)">
          <div className="dm-elegir">
            <button className={`dm-op ${f.para.length === d.damas.length ? 'activo' : ''}`}
              onClick={() => togglePara(f.para.length === d.damas.length ? [] : d.damas.map((x) => x.id))}>Todas las chicas</button>
            {d.damas.map((x) => {
              const on = f.para.includes(x.id)
              return (
                <button key={x.id} className={`dm-op ${on ? 'activo' : ''}`}
                  onClick={() => togglePara(on ? f.para.filter((y) => y !== x.id) : [...f.para, x.id])}>
                  {x.nombre.split(' ')[0]}
                </button>
              )
            })}
          </div>
        </Campo>
      )}
      {!nuevo && d.listas_compra.length > 1 && (
        <Campo label="Lista">
          <select value={f.lista_id} onChange={set('lista_id')}>
            {d.listas_compra.map((l) => <option key={l.id} value={l.id}>{l.emoji} {l.nombre}</option>)}
          </select>
        </Campo>
      )}
      <label className="interruptor"><input type="checkbox" checked={f.comprado} onChange={(e) => setF((x) => ({ ...x, comprado: e.target.checked }))} /> Ya lo compré</label>
      <button className="btn grande" onClick={guardar}>{nuevo ? 'Agregar' : 'Guardar'}</button>
      {!nuevo && <button className="btn secundario" onClick={duplicar}>📄 Duplicar artículo</button>}
      {!nuevo && <button className="enlace rojo" onClick={borrar}>Quitar de la lista</button>}
    </Sheet>
  )
}

// ---------- Checklist por bridesmaid ----------
function PorChica({ items }) {
  const d = useDatos()
  const paleta = Object.fromEntries(d.paleta.map((c) => [c.id, c.hex]))
  return (
    <div className="cp-chicas">
      {d.damas.map((x) => {
        const suyos = items.filter((i) => i.para?.includes(x.id))
        if (!suyos.length) return null
        const listos = suyos.filter((i) => i.comprado).length
        const valor = suyos.reduce((s, i) => s + Number(i.precio), 0)
        return (
          <section key={x.id} className="tarjeta compacta">
            <div className="fila-entre">
              <b><span className="dm-punto" style={{ background: paleta[x.color_id] || '#E8E2DA' }} /> {x.nombre.split(' ')[0]}</b>
              <span className={`pill ${listos === suyos.length ? 'verde' : ''}`}>{listos}/{suyos.length} listos</span>
            </div>
            <ul className="cp-chica-lista">
              {suyos.map((i) => (
                <li key={i.id} className={i.comprado ? 'si' : ''}>
                  <button onClick={() => d.editar('compras_items', i.id, { comprado: !i.comprado })}>{i.comprado ? '✓' : '○'}</button>
                  <span>{i.titulo || 'Sin nombre'}</span>
                  <small>{dinero(i.precio)}</small>
                </li>
              ))}
            </ul>
            <p className="detalle">Valor de su regalo: <b>{dinero(valor)}</b></p>
          </section>
        )
      })}
      {d.damas.every((x) => !items.some((i) => i.para?.includes(x.id))) && <Vacio emoji="💐" texto="Asigna los artículos a cada chica al editarlos." />}
    </div>
  )
}

// ---------- Una lista ----------
function Lista({ lista, onVolver }) {
  const d = useDatos()
  const [orden, setOrden] = useState('pendientes')
  const [vista, setVista] = useState('articulos')
  const ORDENES = {
    pendientes: (a, b) => (a.comprado - b.comprado) || (a.created_at || '').localeCompare(b.created_at || ''),
    barato: (a, b) => Number(a.precio) - Number(b.precio),
    caro: (a, b) => subtotal(b) - subtotal(a),
    recientes: (a, b) => (b.created_at || '').localeCompare(a.created_at || ''),
  }
  const items = d.compras_items.filter((i) => i.lista_id === lista.id).sort(ORDENES[orden])
  const conChicas = items.some((i) => i.para?.length)
  const r = resumenLista(items)
  const pres = Number(lista.presupuesto) || 0
  const pasado = pres > 0 && r.total > pres
  const [item, setItem] = useState(null)
  const [editar, setEditar] = useState(false)

  return (
    <div className="pagina">
      <div className="fila-entre">
        <button className="enlace" onClick={onVolver}>← Mis listas</button>
        <button className="enlace" onClick={() => setEditar(true)}>Editar</button>
      </div>
      <h1 className="titulo">{lista.emoji} {lista.nombre}</h1>

      <section className="tarjeta cp-resumen">
        <div className="stats">
          <div><span className="et">Total</span><b>{dinero(r.total)}</b></div>
          <div><span className="et">Comprado</span><b className="verde">{dinero(r.comprado)}</b></div>
          <div><span className="et">Falta comprar</span><b>{dinero(r.falta)}</b></div>
        </div>
        {pres > 0 && (
          <>
            <Barra valor={r.total} total={pres} alerta={pasado} />
            <p className="detalle">
              Presupuesto {dinero(pres)} · {pasado ? <b className="rojo">te pasas por {dinero(r.total - pres)}</b> : <>te quedan <b>{dinero(pres - r.total)}</b></>}
            </p>
          </>
        )}
        <p className="detalle">{items.length} {items.length === 1 ? 'artículo' : 'artículos'} · {r.piezas} {r.piezas === 1 ? 'pieza' : 'piezas'}</p>
      </section>

      {conChicas && (
        <Chips valor={vista} onCambio={setVista} opciones={[{ valor: 'articulos', label: '🛍️ Artículos' }, { valor: 'chicas', label: '💐 Por bridesmaid' }]} />
      )}
      {vista === 'chicas' && conChicas ? <PorChica items={items} /> : (
      <>
      {items.length > 1 && (
        <Chips valor={orden} onCambio={setOrden} opciones={[
          { valor: 'pendientes', label: 'Pendientes primero' }, { valor: 'barato', label: 'Precio ↑' },
          { valor: 'caro', label: 'Total ↓' }, { valor: 'recientes', label: 'Recientes' }]} />
      )}
      {!items.length && <Vacio emoji={lista.emoji} texto="Agrega el primer artículo con el botón ＋. Pega el link de Temu y escribe el precio." />}
      <ul className="cp-items">
        {items.map((i) => (
          <li key={i.id} className={i.comprado ? 'comprado' : ''}>
            <button className="cp-check" onClick={() => d.editar('compras_items', i.id, { comprado: !i.comprado })} aria-label="Marcar comprado">{i.comprado ? '✓' : ''}</button>
            <button className="cp-item" onClick={() => setItem(i)}>
              <Foto path={i.path} className="cp-foto" />
              <span className="cp-texto">
                <b>{i.titulo || 'Sin nombre'}</b>
                <small>{dinero(i.precio)} × {i.cantidad}{i.tienda ? ` · ${i.tienda}` : ''}</small>
                {i.nota && <small className="cp-nota">{i.nota}</small>}
                {!!i.para?.length && <small className="cp-para">💐 {i.para.length === d.damas.length ? 'Todas las chicas' : i.para.map((id) => d.damas.find((x) => x.id === id)?.nombre.split(' ')[0]).filter(Boolean).join(', ')}</small>}
              </span>
              <span className="cp-sub">{dinero(subtotal(i))}</span>
            </button>
            {i.enlace && <a className="cp-abrir" href={i.enlace} target="_blank" rel="noreferrer" aria-label="Abrir en la tienda">↗</a>}
          </li>
        ))}
      </ul>
      </>
      )}

      <button className="fab" onClick={() => setItem({})} aria-label="Agregar">＋</button>
      {item && <EditarItem item={item.id ? item : null} lista={lista} onCerrar={() => setItem(null)} />}
      {editar && <EditarLista lista={lista} onCerrar={() => setEditar(false)} onBorrada={onVolver} />}
    </div>
  )
}

// ---------- Todas las listas ----------
export default function Compras({ ir }) {
  const d = useDatos()
  const [abierta, setAbierta] = useState(null)
  const [nueva, setNueva] = useState(false)
  const listas = useMemo(() => [...d.listas_compra].sort((a, b) => a.orden - b.orden), [d.listas_compra])
  const lista = listas.find((l) => l.id === abierta)
  if (lista) return <Lista lista={lista} onVolver={() => setAbierta(null)} />

  const todo = resumenLista(d.compras_items)
  return (
    <div className="pagina">
      <button className="enlace" onClick={() => ir('inicio')} style={{ alignSelf: 'flex-start' }}>← Inicio</button>
      <h1 className="titulo">Compras 🛍️</h1>
      <p className="ayuda">Haz listas, pega los links de Temu (o de cualquier tienda) y ve cuánto llevas.</p>
      {listas.length > 0 && (
        <section className="tarjeta">
          <div className="stats">
            <div><span className="et">En listas</span><b>{dinero(todo.total)}</b></div>
            <div><span className="et">Comprado</span><b className="verde">{dinero(todo.comprado)}</b></div>
            <div><span className="et">Falta</span><b>{dinero(todo.falta)}</b></div>
          </div>
        </section>
      )}
      {!listas.length && <Vacio emoji="🛍️" texto="Crea tu primera lista, por ejemplo: Regalos para bridesmaids." />}
      {listas.map((l) => {
        const items = d.compras_items.filter((i) => i.lista_id === l.id)
        const r = resumenLista(items)
        const pres = Number(l.presupuesto) || 0
        return (
          <button key={l.id} className="tarjeta cp-lista" onClick={() => setAbierta(l.id)}>
            <div className="fila-entre">
              <h3>{l.emoji} {l.nombre}{l.compartida && <span className="pill">🔗</span>}</h3>
              <b>{dinero(r.total)}</b>
            </div>
            {pres > 0 && <Barra valor={r.total} total={pres} alerta={r.total > pres} />}
            <p className="detalle">
              {items.length} {items.length === 1 ? 'artículo' : 'artículos'} · comprado {dinero(r.comprado)}
              {pres > 0 && ` · presupuesto ${dinero(pres)}`}
            </p>
          </button>
        )
      })}
      <button className="fab" onClick={() => setNueva(true)} aria-label="Nueva lista">＋</button>
      {nueva && <EditarLista onCerrar={() => setNueva(false)} />}
    </div>
  )
}

export function TarjetaCompras({ ir }) {
  const d = useDatos()
  const r = resumenLista(d.compras_items)
  return (
    <section className="tarjeta" onClick={() => ir('compras')}>
      <div className="fila-entre">
        <h3>Compras 🛍️</h3>
        {d.listas_compra.length > 0 && <span className="pill">{d.listas_compra.length} {d.listas_compra.length === 1 ? 'lista' : 'listas'}</span>}
      </div>
      <p className="detalle">
        {d.compras_items.length ? <>En listas <b>{dinero(r.total)}</b> · falta comprar <b>{dinero(r.falta)}</b></> : 'Listas de Temu con presupuesto: regalos, decoración…'}
      </p>
    </section>
  )
}

// ---------- Vista pública de una lista compartida (/l/…) ----------
export function ListaPublica({ token }) {
  const [l, setL] = useState(undefined)
  useEffect(() => { supabase.rpc('lista_publica', { p_token: token }).then(({ data, error }) => setL(error ? null : data)) }, [token])
  if (l === undefined) return <div className="centro cargando">Abriendo la lista…</div>
  if (l === null) return <div className="centro"><p>Esta lista no existe o ya no está compartida.</p></div>
  const r = resumenLista(l.items)
  return (
    <div className="contenido cp-publica">
      <div className="pagina">
        <p className="ayuda centro-texto">Boda de Alicia &amp; Harold 💙</p>
        <h1 className="titulo centro-texto">{l.emoji} {l.nombre}</h1>
        <section className="tarjeta">
          <div className="stats">
            <div><span className="et">Total</span><b>{dinero(r.total)}</b></div>
            <div><span className="et">Comprado</span><b className="verde">{dinero(r.comprado)}</b></div>
            <div><span className="et">Falta</span><b>{dinero(r.falta)}</b></div>
          </div>
        </section>
        <ul className="cp-items">
          {l.items.map((i, k) => (
            <li key={k} className={i.comprado ? 'comprado' : ''}>
              <span className="cp-check">{i.comprado ? '✓' : ''}</span>
              <a className="cp-item" href={i.enlace || undefined} target="_blank" rel="noreferrer">
                <Foto path={i.path} className="cp-foto" />
                <span className="cp-texto">
                  <b>{i.titulo || 'Sin nombre'}</b>
                  <small>{dinero(i.precio)} × {i.cantidad}{i.tienda ? ` · ${i.tienda}` : ''}</small>
                  {i.nota && <small className="cp-nota">{i.nota}</small>}
                  {!!i.para?.length && <small className="cp-para">💐 {i.para.join(', ')}</small>}
                </span>
                <span className="cp-sub">{dinero(subtotal(i))}</span>
              </a>
              <span />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
