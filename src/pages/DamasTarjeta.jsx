import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import '@fontsource/bodoni-moda/500.css'
import '@fontsource/pinyon-script/400.css'
import { urlFotoDama } from '../lib/files'
import { useAjustes } from './Invitados'
import Hortensia from '../components/Hortensia'
import { SelloDibujo } from './InvitacionPartes'

export const ASPECTO_TARJETA = 1.3

export const TEXTO_TARJETA =
  'Has sido una parte muy especial de mi vida y no me imagino mi gran día sin ti a mi lado. Tu amor y tu apoyo significan todo para mí.'

// Tinta: el color elegido, oscurecido para que se lea bien sobre el papel claro
const tintaDe = (hex) => `color-mix(in srgb, ${hex} 42%, #1E2B44)`

/** Tarjeta 5×7 "¿Quieres ser mi bridesmaid?" — foto en blanco y negro, letras grandes y caligrafía */
export function Tarjeta({ nombre, foto, cfg = {}, principal = '#9BB3CF', estiloFoto, onFoto }) {
  const tinta = tintaDe(cfg.tarjeta_tinta || principal)
  const titulo = cfg.tarjeta_titulo || 'Bridesmaid'
  return (
    <article className="tj" style={{ background: cfg.tarjeta_fondo || '#EDEBE9', '--tinta': tinta }}>
      <Hortensia className="tj-flor tj-flor-arriba" color="#8ABAD3" semilla={3} />
      <Hortensia className="tj-flor tj-flor-abajo" color="#8ABAD3" semilla={8} />
      <p className="tj-para">{cfg.tarjeta_para || 'Para mi mejor amiga'}</p>
      <h1 className="tj-nombre">{nombre}</h1>
      {foto ? (
        <div className="tj-arco"><div className={`tj-foto ${onFoto ? 'ajustable' : ''}`} onClick={onFoto}><img src={foto} alt="" style={estiloFoto} /></div></div>
      ) : (
        <div className="tj-arco"><div className="tj-foto tj-sin-foto">Agrega una foto de ustedes en su ficha</div></div>
      )}
      <p className="tj-grande">¿Quieres<br />ser mi</p>
      <p className={`tj-script ${titulo.length > 11 ? 'larga' : ''}`}>{titulo}?</p>
      <p className="tj-texto">{cfg.tarjeta_texto || TEXTO_TARJETA}</p>
      <div className="tj-pie">
        <SelloDibujo className="tj-sello" />
        <p className="tj-fecha">{cfg.tarjeta_fecha || '24 de abril 2027'}</p>
      </div>
    </article>
  )
}

/** Vista a pantalla completa: elegir foto, ajustar textos y color, e imprimir o guardar PDF */
export default function VistaTarjeta({ dama, fotos = [], paleta = [], onCerrar }) {
  const [cfg, guardar] = useAjustes()
  const claves = ['tarjeta_para', 'tarjeta_titulo', 'tarjeta_texto', 'tarjeta_fecha', 'tarjeta_tinta', 'tarjeta_fondo']
  const [f, setF] = useState(() => Object.fromEntries(claves.map((k) => [k, cfg[k] ?? ''])))
  const [n, setN] = useState(0)
  const [editar, setEditar] = useState(false)
  const [msg, setMsg] = useState(null)
  const principal = (paleta.find((c) => c.rol === 'principal') || paleta[0])?.hex || '#9BB3CF'
  const nombre = (dama?.nombre || 'Amiga').split(' ')[0]
  const foto = fotos[n] ? urlFotoDama(fotos[n].path) : null
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  const medir = () => Math.min(1, (window.innerWidth - 24) / 480)
  const [zoom, setZoom] = useState(medir)
  useEffect(() => {
    const r = () => setZoom(medir())
    window.addEventListener('resize', r)
    return () => window.removeEventListener('resize', r)
  }, [])

  async function guardarCambios() {
    try { await guardar(f); setEditar(false); setMsg(null) } catch (e) { setMsg(e.message) }
  }

  return createPortal(
    <div className="carta-vista tj-vista">
      <div className="carta-barra no-imprimir">
        <button className="btn secundario" onClick={onCerrar}>✕ Cerrar</button>
        <button className="btn" onClick={() => window.print()}>🖨️ Imprimir o guardar PDF</button>
      </div>

      <div className="tj-escala" style={{ zoom }}><Tarjeta nombre={nombre} foto={foto} cfg={f} principal={principal} /></div>

      <div className="tj-panel no-imprimir">
        {fotos.length > 1 && (
          <div className="fila-entre">
            <button className="btn secundario" onClick={() => setN((x) => (x - 1 + fotos.length) % fotos.length)}>‹ Foto</button>
            <span className="meta">Foto {n + 1} de {fotos.length}</span>
            <button className="btn secundario" onClick={() => setN((x) => (x + 1) % fotos.length)}>Foto ›</button>
          </div>
        )}
        {!editar ? (
          <button className="btn secundario" onClick={() => setEditar(true)}>✏️ Cambiar textos o color</button>
        ) : (
          <div className="tj-editor">
            <label>Arriba<input value={f.tarjeta_para} placeholder="Para mi mejor amiga" onChange={set('tarjeta_para')} /></label>
            <label>Palabra en caligrafía<input value={f.tarjeta_titulo} placeholder="Bridesmaid" onChange={set('tarjeta_titulo')} /></label>
            <label>Mensaje<textarea rows={3} value={f.tarjeta_texto} placeholder={TEXTO_TARJETA} onChange={set('tarjeta_texto')} /></label>
            <label>Fecha<input value={f.tarjeta_fecha} placeholder="24 de abril 2027" onChange={set('tarjeta_fecha')} /></label>
            <span className="tj-etiqueta">Color de las letras</span>
            <div className="dm-elegir">
              <button className={`dm-op ${!f.tarjeta_tinta ? 'activo' : ''}`} onClick={() => setF((x) => ({ ...x, tarjeta_tinta: '' }))}>El principal</button>
              {paleta.map((c) => (
                <button key={c.id} className={`dm-op ${f.tarjeta_tinta === c.hex ? 'activo' : ''}`} onClick={() => setF((x) => ({ ...x, tarjeta_tinta: c.hex }))} aria-label={c.nombre}>
                  <span className="dm-punto" style={{ background: tintaDe(c.hex) }} />
                </button>
              ))}
            </div>
            <span className="tj-etiqueta">Papel</span>
            <div className="dm-elegir">
              {['#EDEBE9', '#FBF8F4', '#FFFFFF', ...paleta.map((c) => `color-mix(in srgb, ${c.hex} 18%, #FBFAF8)`)].map((h, i) => (
                <button key={i} className={`dm-op ${(f.tarjeta_fondo || '#EDEBE9') === h ? 'activo' : ''}`} onClick={() => setF((x) => ({ ...x, tarjeta_fondo: h }))}>
                  <span className="dm-punto" style={{ background: h }} />
                </button>
              ))}
            </div>
            <p className="ayuda">Los textos y el color sirven para todas; el nombre y la foto son de cada una.</p>
            {msg && <div className="aviso error">{msg}</div>}
            <button className="btn" onClick={guardarCambios}>Guardar para todas</button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
