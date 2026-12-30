import { useState } from 'react'

/**
 * El recorrido de Alicia con sus bridesmaids, calculado con lo que ya hizo.
 * Cada chica pasa por 5 pasos: sorpresa lista → enviada → confirmó → impresa lista → dijo que sí.
 */
export function pasosDeChica(x, d) {
  const fotos = d.damas_fotos.filter((f) => f.dama_id === x.id).length
  const esDama = x.etapa === 'dama'
  const tareas = d.damas_tareas.length
  const hechas = d.damas_hechas.filter((h) => h.dama_id === x.id).length
  const sorpresa = { id: 'sorpresa', corto: 'Sorpresa', texto: 'Escribe sus mensajes y sube fotos de ustedes', hecho: esDama || ((x.mensajes || []).length > 0 && fotos > 0), accion: 'editar', boton: '✍️ Preparar su sorpresa' }
  const enviar = { id: 'enviar', corto: 'Enviada', texto: 'Mándale su sorpresa por WhatsApp', hecho: esDama || !!x.vista_en || !!x.confirmo_en, accion: 'whatsapp', boton: '💬 Enviar por WhatsApp' }
  const pasos = x.modo === 'distancia' && !esDama ? [
    sorpresa,
    enviar,
    { id: 'vio', corto: 'La abrió', texto: 'Esperando que abra su propuesta', hecho: !!x.vista_en, espera: true },
    { id: 'si', corto: '¡Sí!', texto: 'Esperando que responda "¡Sí, acepto!" en su enlace', hecho: esDama, espera: true },
  ] : [
    { id: 'sorpresa', corto: 'Sorpresa', texto: 'Escribe sus mensajes y sube fotos de ustedes', hecho: esDama || ((x.mensajes || []).length > 0 && fotos > 0), accion: 'editar', boton: '✍️ Preparar su sorpresa' },
    { id: 'enviar', corto: 'Enviada', texto: 'Mándale su sorpresa por WhatsApp', hecho: esDama || !!x.vista_en || !!x.confirmo_en, accion: 'whatsapp', boton: '💬 Enviar por WhatsApp' },
    { id: 'confirma', corto: 'Confirmó', texto: 'Esperando que abra el enlace y confirme la reunión', hecho: esDama || !!x.confirmo_en, espera: true },
    { id: 'impresa', corto: 'Impresa', texto: 'Escribe su carta y elige 4 fotos para la invitación impresa', hecho: esDama || (!!x.impresa_texto && fotos > 0), accion: 'editar', boton: '🖨️ Preparar su invitación' },
    { id: 'si', corto: '¡Sí!', texto: 'Pregúntale en persona y luego toca "¡Dijo que sí!"', hecho: esDama, accion: 'si', boton: '🎉 ¡Dijo que sí!' },
  ]
  // El siguiente paso que Alicia puede hacer (la espera no bloquea preparar la impresa)
  const siguiente = pasos.find((p) => !p.hecho && !p.espera) || null
  const esperando = pasos.find((p) => p.espera && !p.hecho && pasos[1].hecho) || null
  const total = pasos.length
  const listos = pasos.filter((p) => p.hecho).length
  return { pasos, siguiente, esperando, listos, total, esDama, checklist: { hechas: Math.min(hechas, tareas), total: tareas } }
}

export function pasosGenerales(d, cfg) {
  const algunaDama = d.damas.some((x) => x.etapa === 'dama')
  return [
    { id: 'chicas', fase: 1, texto: 'Agrega a tus chicas con su WhatsApp', hecho: d.damas.length > 0, accion: 'agregar', boton: '＋ Agregar' },
    { id: 'reunion', fase: 1, texto: 'Pon fecha, hora y lugar para reunirte con ellas', hecho: !!(cfg.damas_reunion_fecha || cfg.damas_reunion_lugar) || (d.damas.length > 0 && d.damas.every((x) => x.reunion_fecha || x.modo === 'distancia' || x.etapa === 'dama')), accion: 'reunion', boton: '📍 Poner la reunión' },
    { id: 'bienvenida', fase: 3, texto: 'Escribe la bienvenida que verán cuando digan que sí', hecho: !!cfg.damas_bienvenida, accion: 'bienvenida', boton: '✍️ Escribir', despues: !algunaDama },
    { id: 'vestidos', fase: 3, texto: 'Agrega ideas de vestidos (links de Pinterest)', hecho: d.vestidos.length > 0, accion: 'vestidos', boton: '👗 Agregar ideas', despues: !algunaDama },
    { id: 'agenda', fase: 3, texto: 'Pon las fechas importantes (prueba de vestidos, despedida…)', hecho: d.damas_agenda.length > 0, accion: 'agenda', boton: '📅 Agregar fecha', despues: !algunaDama },
  ]
}

/** Lista de todo lo pendiente, en orden: lo general y el siguiente paso de cada chica */
export function pendientesDamas(d, cfg) {
  const lista = []
  pasosGenerales(d, cfg).filter((p) => !p.hecho && !p.despues).forEach((p) => lista.push({ ...p, clave: p.id }))
  d.damas.forEach((x) => {
    const r = pasosDeChica(x, d)
    if (r.siguiente) lista.push({ ...r.siguiente, clave: `${x.id}-${r.siguiente.id}`, dama: x, texto: `${x.nombre.split(' ')[0]}: ${r.siguiente.texto.charAt(0).toLowerCase()}${r.siguiente.texto.slice(1)}` })
  })
  pasosGenerales(d, cfg).filter((p) => !p.hecho && p.despues).forEach((p) => lista.push({ ...p, clave: p.id, luego: true }))
  return lista
}

export const contarPendientesDamas = (d, cfg) => pendientesDamas(d, cfg).filter((p) => !p.luego).length

// ---------------- Componentes ----------------

const LLAVE = 'dm-guia-vista'

/** Explicación corta de cómo funciona, la primera vez (y cuando la pida) */
export function GuiaDamas({ abierta, onCerrar }) {
  if (!abierta) return null
  return (
    <section className="tarjeta dm-guia">
      <div className="fila-entre">
        <h3>¿Cómo funciona? 💙</h3>
        <button className="enlace" onClick={onCerrar}>Entendido</button>
      </div>
      <ol className="dm-guia-fases">
        <li>
          <b>1 · La sorpresa</b>
          <span>Para cada chica escribes mensajes y subes fotos de ustedes. Le mandas su enlace por WhatsApp: verá la sorpresa y una invitación para verse contigo. <i>No dice nada de bridesmaids.</i></span>
        </li>
        <li>
          <b>2 · En persona</b>
          <span>Prepara su invitación impresa (su carta y sus fotos), imprímela y llévala a la reunión para preguntarle.</span>
        </li>
        <li>
          <b>3 · ¡Dijo que sí!</b>
          <span>Tocas "¡Dijo que sí!" y su mismo enlace se convierte en su espacio: el color, los vestidos, la agenda y su checklist.</span>
        </li>
      </ol>
      <p className="ayuda">Abajo siempre verás "Lo que sigue": los pasos que te faltan, con un botón para hacer cada uno.</p>
    </section>
  )
}

export function useGuia() {
  const [abierta, setAbierta] = useState(() => {
    try { return !localStorage.getItem(LLAVE) } catch { return true }
  })
  return {
    abierta,
    abrir: () => setAbierta(true),
    cerrar: () => { setAbierta(false); try { localStorage.setItem(LLAVE, '1') } catch { /* nada */ } },
  }
}

/** "Lo que sigue": los pendientes con su botón */
export function LoQueSigue({ d, cfg, onAccion }) {
  const [verTodo, setVerTodo] = useState(false)
  const lista = pendientesDamas(d, cfg)
  const ahora = lista.filter((p) => !p.luego)
  const luego = lista.filter((p) => p.luego)
  const generales = pasosGenerales(d, cfg)
  const total = generales.length + d.damas.reduce((s, x) => s + pasosDeChica(x, d).total, 0)
  const listos = generales.filter((p) => p.hecho).length + d.damas.reduce((s, x) => s + pasosDeChica(x, d).listos, 0)
  const visibles = verTodo ? ahora : ahora.slice(0, 4)

  return (
    <section className="tarjeta dm-sigue">
      <div className="fila-entre">
        <h3>✨ Lo que sigue</h3>
        <span className="pill">{listos}/{total} listos</span>
      </div>
      <div className="dm-sigue-barra"><span style={{ width: `${total ? (listos / total) * 100 : 0}%` }} /></div>
      {!ahora.length ? (
        <p className="dm-sigue-listo">¡Vas al día! 🎉 {d.damas.some((x) => x.etapa !== 'dama') ? 'Espera a que confirmen y pregúntales en persona.' : 'Todas ya son tus bridesmaids.'}</p>
      ) : (
        <ul className="dm-sigue-lista">
          {visibles.map((p, n) => (
            <li key={p.clave} className={n === 0 ? 'primero' : ''}>
              <span className="dm-sigue-num">{n + 1}</span>
              <span className="dm-sigue-texto">{p.texto}</span>
              {p.accion && <button className={`btn ${n === 0 ? '' : 'secundario'} chico`} onClick={() => onAccion(p.accion, p.dama)}>{p.boton}</button>}
            </li>
          ))}
        </ul>
      )}
      {ahora.length > 4 && <button className="enlace" onClick={() => setVerTodo((x) => !x)}>{verTodo ? 'Ver menos' : `Ver los ${ahora.length} pendientes`}</button>}
      {luego.length > 0 && (
        <p className="ayuda">Para cuando alguna diga que sí: {luego.map((p) => p.texto.toLowerCase()).join(' · ')}.</p>
      )}
    </section>
  )
}

/** Puntos de avance de una chica y su siguiente paso */
export function AvanceChica({ x, d, onAccion }) {
  const r = pasosDeChica(x, d)
  return (
    <div className="dm-avance">
      <ol className={`dm-pasos ${r.pasos.length === 4 ? 'cuatro' : ''}`}>
        {r.pasos.map((p) => (
          <li key={p.id} className={p.hecho ? 'hecho' : r.siguiente?.id === p.id ? 'actual' : r.esperando?.id === p.id ? 'espera' : ''}>
            <i>{p.hecho ? '✓' : ''}</i><span>{p.corto}</span>
          </li>
        ))}
      </ol>
      {r.esDama ? (
        <p className="dm-avance-texto">💐 Ya es tu bridesmaid{r.checklist.total ? ` · checklist ${r.checklist.hechas}/${r.checklist.total}` : ''}</p>
      ) : (
        <>
          {r.esperando && <p className="dm-avance-espera">⏳ {x.modo === 'distancia' ? (x.vista_en ? 'Ya la abrió, falta que responda' : 'Aún no abre su enlace') : x.vista_en ? 'Ya abrió su sorpresa, falta que confirme' : 'Aún no abre su enlace'}</p>}
          {r.siguiente && (
            <div className="dm-avance-sig">
              <span><b>Sigue:</b> {r.siguiente.texto}</span>
              <button className="btn chico" onClick={() => onAccion(r.siguiente.accion, x)}>{r.siguiente.boton}</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
