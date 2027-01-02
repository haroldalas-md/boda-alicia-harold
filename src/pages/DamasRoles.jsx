import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useDatos } from '../lib/data'

// Roles del cortejo: Alicia escoge cuáles aplican y quién los lleva; cada chica ve los suyos al decir que sí
const GRUPOS = ['Antes de la boda', 'El día de la boda', 'En la fiesta', 'Para el recuerdo']

export function rolesDeDama(d, damaId) {
  const activos = d.damas_roles.filter((r) => r.activo)
  return activos
    .filter((r) => d.damas_roles_asignados.some((a) => a.rol_id === r.id && a.dama_id === damaId))
    .sort((a, b) => a.orden - b.orden)
    .map((r) => ({
      emoji: r.emoji, nombre: r.nombre, descripcion: r.descripcion, grupo: r.grupo,
      con: d.damas_roles_asignados.filter((a) => a.rol_id === r.id && a.dama_id !== damaId)
        .map((a) => d.damas.find((x) => x.id === a.dama_id)?.nombre.split(' ')[0]).filter(Boolean),
    }))
}

export function RolesDamas() {
  const d = useDatos()
  const [soloActivos, setSoloActivos] = useState(false)
  const [abierto, setAbierto] = useState(null)
  const [nuevo, setNuevo] = useState(null)
  const roles = [...d.damas_roles].sort((a, b) => a.orden - b.orden)
  const chicas = d.damas
  const asignadas = (id) => d.damas_roles_asignados.filter((a) => a.rol_id === id).map((a) => a.dama_id)
  const activos = roles.filter((r) => r.activo)

  async function alternarDama(rol, damaId) {
    const ya = d.damas_roles_asignados.some((a) => a.rol_id === rol.id && a.dama_id === damaId)
    if (ya) await supabase.from('damas_roles_asignados').delete().eq('rol_id', rol.id).eq('dama_id', damaId)
    else await supabase.from('damas_roles_asignados').insert({ rol_id: rol.id, dama_id: damaId })
    await d.recargar('damas_roles_asignados')
  }

  async function guardarNuevo() {
    if (!nuevo?.nombre?.trim()) return
    await d.crear('damas_roles', { nombre: nuevo.nombre.trim(), descripcion: nuevo.descripcion?.trim() || null, emoji: nuevo.emoji?.trim() || '💐', grupo: nuevo.grupo || GRUPOS[1], activo: true, orden: (roles.at(-1)?.orden ?? 0) + 1 })
    setNuevo(null)
  }

  const sinRol = chicas.filter((c) => !d.damas_roles_asignados.some((a) => a.dama_id === c.id && activos.some((r) => r.id === a.rol_id)))

  return (
    <section className="tarjeta ancha rl" id="dm-roles">
      <div className="fila-entre">
        <h3>🎀 Roles de las chicas</h3>
        <button className="enlace" onClick={() => setNuevo({ grupo: GRUPOS[1] })}>＋ Rol</button>
      </div>
      <p className="ayuda">Marca los roles que sí aplican y toca los nombres de quién los lleva. Cada chica ve sus roles en su espacio cuando ya dijo que sí.</p>
      <div className="rl-resumen">
        <span><b>{activos.length}</b> roles escogidos</span>
        {chicas.length > 0 && <span>{sinRol.length ? `Sin rol: ${sinRol.map((c) => c.nombre.split(' ')[0]).join(', ')}` : '✓ Todas tienen rol'}</span>}
        <label className="rl-filtro"><input type="checkbox" checked={soloActivos} onChange={(e) => setSoloActivos(e.target.checked)} /> Solo los escogidos</label>
      </div>

      {GRUPOS.map((g) => {
        const lista = roles.filter((r) => r.grupo === g && (!soloActivos || r.activo))
        if (!lista.length) return null
        return (
          <div key={g} className="rl-grupo">
            <p className="rl-grupo-tit">{g}</p>
            {lista.map((r) => {
              const quienes = asignadas(r.id)
              return (
                <div key={r.id} className={`rl-rol ${r.activo ? 'on' : ''}`}>
                  <div className="rl-fila">
                    <button className={`rl-check ${r.activo ? 'on' : ''}`} onClick={() => d.editar('damas_roles', r.id, { activo: !r.activo })} aria-label={r.activo ? 'Quitar' : 'Escoger'}>{r.activo ? '✓' : ''}</button>
                    <button className="rl-texto" onClick={() => setAbierto(abierto === r.id ? null : r.id)}>
                      <span className="rl-emoji">{r.emoji}</span>
                      <span><b>{r.nombre}</b><small>{r.descripcion}</small></span>
                    </button>
                  </div>
                  {r.activo && (
                    <div className="rl-chicas">
                      {chicas.map((c) => (
                        <button key={c.id} className={`rl-chica ${quienes.includes(c.id) ? 'on' : ''}`} onClick={() => alternarDama(r, c.id)}>
                          {quienes.includes(c.id) && '✓ '}{c.nombre.split(' ')[0]}
                        </button>
                      ))}
                      {!chicas.length && <small className="ayuda">Primero agrega a tus chicas.</small>}
                    </div>
                  )}
                  {abierto === r.id && <EditarRol rol={r} onListo={() => setAbierto(null)} />}
                </div>
              )
            })}
          </div>
        )
      })}

      {nuevo && (
        <div className="rl-editar">
          <div className="rl-editar-fila">
            <input className="rl-emoji-in" value={nuevo.emoji || ''} placeholder="💐" maxLength={4} onChange={(e) => setNuevo({ ...nuevo, emoji: e.target.value })} />
            <input value={nuevo.nombre || ''} placeholder="Nombre del rol" onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
          </div>
          <input value={nuevo.descripcion || ''} placeholder="Descripción corta" onChange={(e) => setNuevo({ ...nuevo, descripcion: e.target.value })} />
          <select value={nuevo.grupo} onChange={(e) => setNuevo({ ...nuevo, grupo: e.target.value })}>{GRUPOS.map((g) => <option key={g}>{g}</option>)}</select>
          <div className="fila-entre"><button className="btn secundario chico" onClick={() => setNuevo(null)}>Cancelar</button><button className="btn chico" onClick={guardarNuevo}>Agregar rol</button></div>
        </div>
      )}
    </section>
  )
}

function EditarRol({ rol, onListo }) {
  const d = useDatos()
  const [f, setF] = useState({ emoji: rol.emoji, nombre: rol.nombre, descripcion: rol.descripcion || '' })
  async function guardar() {
    if (!f.nombre.trim()) return
    await d.editar('damas_roles', rol.id, { emoji: f.emoji.trim() || '💐', nombre: f.nombre.trim(), descripcion: f.descripcion.trim() || null })
    onListo()
  }
  async function borrar() {
    if (!confirm(`¿Borrar el rol "${rol.nombre}"?`)) return
    await d.borrar('damas_roles', rol.id); await d.recargar('damas_roles_asignados')
  }
  return (
    <div className="rl-editar">
      <div className="rl-editar-fila">
        <input className="rl-emoji-in" value={f.emoji} maxLength={4} onChange={(e) => setF({ ...f, emoji: e.target.value })} />
        <input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} />
      </div>
      <input value={f.descripcion} placeholder="Descripción corta" onChange={(e) => setF({ ...f, descripcion: e.target.value })} />
      <div className="fila-entre"><button className="enlace peligro" onClick={borrar}>Borrar rol</button><button className="btn chico" onClick={guardar}>Guardar</button></div>
    </div>
  )
}

/* En el espacio de cada bridesmaid */
export function MisRoles({ token, roles: rolesPrevia }) {
  const [roles, setRoles] = useState(rolesPrevia ?? null)
  useEffect(() => {
    if (rolesPrevia) { setRoles(rolesPrevia); return }
    if (!token) return
    supabase.rpc('damas_mis_roles', { p_token: token }).then(({ data }) => setRoles(data || []))
  }, [token, rolesPrevia])
  if (!roles?.length) return null
  return (
    <section className="dm-tarjeta dm-roles">
      <h2>{roles.length === 1 ? 'Tu rol' : 'Tus roles'}</h2>
      <p className="dm-ayuda">Lo que Alicia te encargó con mucho cariño.</p>
      <ul>
        {roles.map((r, i) => (
          <li key={i}>
            <span className="dm-rol-emoji">{r.emoji}</span>
            <span>
              <b>{r.nombre}</b>
              {r.descripcion && <small>{r.descripcion}</small>}
              {r.con?.length > 0 && <em>Junto con {r.con.join(' y ')}</em>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
