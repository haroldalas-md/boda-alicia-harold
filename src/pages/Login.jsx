import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [modo, setModo] = useState('entrar')
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [msg, setMsg] = useState(null)
  const [ocupado, setOcupado] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setOcupado(true); setMsg(null)
    const correo = email.trim().toLowerCase()
    if (modo === 'recuperar') {
      const { error } = await supabase.auth.resetPasswordForEmail(correo, { redirectTo: window.location.origin })
      setOcupado(false)
      setMsg(error
        ? { error: true, t: error.message.includes('rate') || error.status === 429 ? 'Ya te enviamos un correo hace poco. Espera un minuto e intenta otra vez.' : error.message }
        : { t: `Listo. Te enviamos un correo a ${correo}. Toca el enlace y aquí mismo eliges tu nueva contraseña. Si no llega, revisa Spam o Promociones.` })
      return
    }
    const datos = { email: correo, password: clave }
    const { data, error } = modo === 'entrar'
      ? await supabase.auth.signInWithPassword(datos)
      : await supabase.auth.signUp({ ...datos, options: { emailRedirectTo: window.location.origin } })
    setOcupado(false)
    if (error) {
      const t = error.message
      setMsg({ error: true, t: t.includes('Invalid login') ? 'Correo o contraseña incorrectos.'
        : t.includes('not confirmed') ? 'Primero confirma tu correo con el enlace que te enviamos.'
        : t.includes('acceso') || t.includes('Database error') ? 'Este correo no tiene acceso a la app de la boda.'
        : t })
    } else if (modo === 'crear' && !data?.session) {
      setMsg({ t: 'Listo. Revisa tu correo, toca el enlace de confirmación y vuelve aquí para entrar.' })
      setModo('entrar')
    }
  }

  return (
    <div className="login">
      <div className="login-anillos">💍</div>
      <h1>Alicia & Harold</h1>
      <p className="sub">24 de abril de 2027 · Casa Ávila</p>
      <form onSubmit={enviar} className="tarjeta">
        <label className="campo"><span>Correo</span>
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        {modo !== 'recuperar' && (
          <label className="campo"><span>Contraseña</span>
            <input type="password" autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} minLength={6}
              value={clave} onChange={(e) => setClave(e.target.value)} required />
          </label>
        )}
        {modo === 'recuperar' && <p className="ayuda">Escribe tu correo y te mandamos un enlace para elegir una contraseña nueva.</p>}
        {msg && <div className={`aviso ${msg.error ? 'error' : ''}`}>{msg.t}</div>}
        <button className="btn grande" disabled={ocupado}>
          {ocupado ? 'Un momento…' : modo === 'entrar' ? 'Entrar' : modo === 'crear' ? 'Crear mi cuenta' : 'Enviarme el enlace'}
        </button>
        {modo === 'entrar' && (
          <button type="button" className="enlace" onClick={() => { setModo('recuperar'); setMsg(null) }}>¿Olvidaste tu contraseña?</button>
        )}
        <button type="button" className="enlace" onClick={() => { setModo(modo === 'entrar' ? 'crear' : 'entrar'); setMsg(null) }}>
          {modo === 'entrar' ? 'Primera vez: crear cuenta' : '← Volver a entrar'}
        </button>
      </form>
    </div>
  )
}

/** Después de tocar el enlace del correo: elegir la contraseña nueva */
export function NuevaClave({ onListo }) {
  const [clave, setClave] = useState('')
  const [otra, setOtra] = useState('')
  const [ver, setVer] = useState(false)
  const [msg, setMsg] = useState(null)
  const [ocupado, setOcupado] = useState(false)

  async function guardar(e) {
    e.preventDefault()
    if (clave.length < 6) { setMsg('Usa al menos 6 caracteres.'); return }
    if (clave !== otra) { setMsg('Las dos contraseñas no coinciden.'); return }
    setOcupado(true); setMsg(null)
    const { error } = await supabase.auth.updateUser({ password: clave })
    setOcupado(false)
    if (error) {
      setMsg(error.message.includes('different') ? 'Elige una contraseña distinta a la anterior.'
        : error.message.includes('session') ? 'El enlace ya venció. Pide uno nuevo desde "¿Olvidaste tu contraseña?".'
        : error.message)
      return
    }
    onListo()
  }

  return (
    <div className="login">
      <div className="login-anillos">🔑</div>
      <h1>Nueva contraseña</h1>
      <p className="sub">Elige una que puedas recordar 💙</p>
      <form onSubmit={guardar} className="tarjeta">
        <label className="campo"><span>Contraseña nueva</span>
          <input type={ver ? 'text' : 'password'} autoComplete="new-password" minLength={6} value={clave} onChange={(e) => setClave(e.target.value)} required autoFocus />
        </label>
        <label className="campo"><span>Repítela</span>
          <input type={ver ? 'text' : 'password'} autoComplete="new-password" minLength={6} value={otra} onChange={(e) => setOtra(e.target.value)} required />
        </label>
        <button type="button" className="enlace" onClick={() => setVer((x) => !x)}>{ver ? '🙈 Ocultar' : '👁 Mostrar contraseña'}</button>
        {msg && <div className="aviso error">{msg}</div>}
        <button className="btn grande" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar y entrar'}</button>
      </form>
    </div>
  )
}
