import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

export const LETRAS = [
  { valor: 'clasica', label: 'Clásica' },
  { valor: 'romantica', label: 'Romántica' },
  { valor: 'moderna', label: 'Moderna' },
]

/** Hoja tamaño carta con los detalles de la boda para una bridesmaid */
export function Carta({ dama, cfg = {}, paleta = [] }) {
  const principal = paleta.find((c) => c.rol === 'principal') || paleta[0]
  const acento = cfg.carta_acento || principal?.hex || '#CAD2DB'
  const fondo = cfg.carta_fondo || '#FBF8F4'
  const suyo = paleta.find((c) => c.id === dama?.color_id)
  const nombre = (dama?.nombre || 'Amiga').split(' ')[0]
  const itinerario = (cfg.inv_itinerario || '').split('\n').map((x) => x.trim()).filter(Boolean)
  const parrafos = (t) => (t || '').split('\n').map((x) => x.trim()).filter(Boolean)

  return (
    <article className={`carta letra-${cfg.carta_letra || 'clasica'}`} style={{ background: fondo, '--acento': acento }}>
      <div className="carta-cinta">{paleta.map((c) => <span key={c.id} style={{ background: c.hex }} />)}</div>

      <header className="carta-cabeza">
        <p className="carta-caps">{cfg.carta_titulo || 'Para mi bridesmaid'}</p>
        <h1>Querida {nombre}</h1>
      </header>

      <div className="carta-texto">
        {parrafos(cfg.carta_texto).map((p, i) => <p key={i}>{p}</p>)}
        {parrafos(dama?.carta).map((p, i) => <p key={`d${i}`}>{p}</p>)}
      </div>

      <section className="carta-detalles">
        <div>
          <p className="carta-caps">La boda</p>
          <p className="carta-grande">Sábado 24 de abril de 2027</p>
          {cfg.inv_hora && <p>{cfg.inv_hora}</p>}
          <p>{cfg.inv_lugar || 'Casa Ávila, El Boquerón'}</p>
        </div>
        {itinerario.length > 0 && (
          <div>
            <p className="carta-caps">Itinerario</p>
            <ul>{itinerario.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </div>
        )}
        {cfg.inv_vestimenta && (
          <div>
            <p className="carta-caps">Vestimenta</p>
            <p>{cfg.inv_vestimenta}</p>
          </div>
        )}
        {suyo && (
          <div>
            <p className="carta-caps">Tu color</p>
            <p className="carta-suyo"><span style={{ background: suyo.hex }} />{suyo.nombre}{suyo.pantone ? ` · Pantone ${suyo.pantone}` : ''}</p>
          </div>
        )}
      </section>

      {paleta.length > 0 && (
        <section className="carta-paleta">
          <p className="carta-caps">{paleta.length === 1 ? 'Nuestro color' : 'Nuestros colores'}</p>
          <div>
            {paleta.map((c) => (
              <figure key={c.id}>
                <span style={{ background: c.hex }} />
                <figcaption><b>{c.nombre}</b>{c.pantone && <small>{c.pantone}</small>}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <footer className="carta-firma">
        <p>Con amor,</p>
        <p className="carta-nombre">Alicia</p>
        <p className="carta-caps carta-pie">Alicia &amp; Harold · 24 · 04 · 2027</p>
      </footer>
    </article>
  )
}

/** Vista previa a pantalla completa con botón de imprimir (o guardar como PDF) */
export default function VistaCarta({ dama, cfg, paleta, onCerrar }) {
  const medir = () => Math.min(1, (window.innerWidth - 24) / 816)
  const [zoom, setZoom] = useState(medir)
  useEffect(() => {
    const f = () => setZoom(medir())
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return createPortal(
    <div className="carta-vista">
      <div className="carta-barra no-imprimir">
        <button className="btn secundario" onClick={onCerrar}>✕ Cerrar</button>
        <button className="btn" onClick={() => window.print()}>🖨️ Imprimir o guardar PDF</button>
      </div>
      <div className="carta-escala" style={{ zoom }}><Carta dama={dama} cfg={cfg} paleta={paleta} /></div>
    </div>,
    document.body,
  )
}
