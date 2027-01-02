import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../lib/supabase'
import { useDatos } from '../lib/data'

// Invitación para Osmar, el Best Man: tarjeta impresa + enlace animado (brindis al decir que sí)
const FOTOS = '/bm-464941117d8a'
export const RESPUESTAS = ['Sí', 'Claro que sí', 'Ya era hora']
const CLAUSULAS = [
  'Ser el wedding planner del día D.',
  'Llevarle un buen café al novio antes de la ceremonia.',
  'Mantener al novio sin sudor (y perfumado).',
  'Prender la pista de baile.',
  'Echar el grito más fuerte cuando suene el regional mexicano.',
  'Seguir siendo nakamas para siempre.',
]
const linkBestMan = (token) => `${location.origin}/b/${token}`
const L = '#1B2838'

/* ───────────── Dibujo: los dos de esmoquin en el asador ───────────── */
function Botella() {
  return (
    <g>
      <path d="M-3 -56 h6 v12 q7 6 7 14 v38 q0 4 -4 4 h-12 q-4 0 -4 -4 v-38 q0 -8 7 -14Z" fill="#9A5B1E" />
      <rect x="-4.5" y="-61" width="9" height="6" rx="1.2" fill="#E9B949" strokeWidth="1.4" />
      <rect x="-7" y="-20" width="14" height="14" rx="2" fill="#F3E6C4" strokeWidth="1.4" />
      <path d="M-4 -13 h8" stroke="#C4532A" strokeWidth="1.6" />
      <path d="M-1 -40 v16" stroke="#fff" strokeWidth="1.6" opacity=".55" />
    </g>
  )
}

function Persona({ x, y = 0, s = 1, espejo, piel, bigote, zapatos, pelo, herramienta, redonda, mano, brindis }) {
  const cara = redonda ? 'M-34 -28 Q-36 22 0 24 Q36 22 34 -28 Q32 -50 0 -52 Q-32 -50 -34 -28Z' : 'M-31 -30 Q-32 20 0 24 Q32 20 31 -30 Q30 -50 0 -52 Q-30 -50 -31 -30Z'
  const tr = 'transform .75s cubic-bezier(.34,1.3,.64,1), opacity .35s'
  return (
    <g transform={`translate(${x} ${y}) scale(${espejo ? -s : s} ${s})`} stroke={L} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M-30 150 L-34 262 L-8 262 L-2 178 L2 178 L8 262 L34 262 L30 150Z" fill="#20252D" />
      <path d="M-38 262 q-10 0 -10 10 h38 v-10Z M38 262 q10 0 10 10 h-38 v-10Z" fill={zapatos} />
      <path d="M-46 52 Q-50 40 -30 34 L30 34 Q50 40 46 52 L40 158 L-40 158Z" fill="#20252D" />
      <path d="M-16 34 L0 92 L16 34Z" fill="#fff" />
      <path d="M-16 34 L-26 70 L-4 100 L0 92Z M16 34 L26 70 L4 100 L0 92Z" fill="#363F4C" />
      <circle cx="0" cy="120" r="2.4" fill={L} /><circle cx="0" cy="136" r="2.4" fill={L} />
      <path d="M-14 40 L-2 45 L-14 50Z M14 40 L2 45 L14 50Z" fill="#8EC5E8" /><circle cx="0" cy="45" r="3" fill="#8EC5E8" />
      {/* brazo de afuera con la herramienta */}
      <path d="M-46 52 Q-60 96 -44 118 L-18 112 L-22 100 L-36 100 Q-38 80 -34 70Z" fill="#20252D" />
      {herramienta === 'espatula'
        ? <><path d="M-18 110 L-34 52" stroke="#8A6540" strokeWidth="4" /><path d="M-28 56 q-4 -22 -14 -24 q-8 4 -2 26Z" fill="#D9B07A" strokeWidth="1.8" /></>
        : <><path d="M-18 112 L-46 62 M-22 114 L-52 68" stroke="#A7B0BA" strokeWidth="3" /><path d="M-46 62 l-6 6" stroke="#A7B0BA" strokeWidth="3" /></>}
      <ellipse cx="-18" cy="108" rx="9" ry="8" fill={piel} />
      {/* brazo del centro con la cerveza: doblado o arriba para brindar */}
      <path d="M46 52 Q60 96 44 118 L18 112 L22 100 L36 100 Q38 80 34 70Z" fill="#20252D" style={{ opacity: brindis ? 0 : 1, transition: tr }} />
      <g style={{ opacity: brindis ? 1 : 0, transition: tr }}>
        <path d={`M38 58 L${mano[0]} ${mano[1] + 8}`} stroke={L} strokeWidth="25" />
        <path d={`M38 58 L${mano[0]} ${mano[1] + 8}`} stroke="#20252D" strokeWidth="20.5" />
      </g>
      <g className="bm-botella" style={{ transform: brindis ? `translate(${mano[0]}px, ${mano[1]}px) rotate(18deg)` : 'translate(18px, 108px) rotate(0deg)', transformOrigin: '0 0', transition: tr }}>
        <g className="bm-tilin"><Botella /><ellipse cx="0" cy="0" rx="9" ry="8" fill={piel} /></g>
      </g>
      <path d="M-9 20 v16 h18 v-16Z" fill={piel} />
      <ellipse cx="-31" cy="-14" rx="5" ry="8" fill={piel} /><ellipse cx="31" cy="-14" rx="5" ry="8" fill={piel} />
      <path d={cara} fill={piel} /><path d={pelo} fill="#2B2320" />
      <g fill="rgba(255,255,255,.35)" strokeWidth="2.6"><rect x="-27" y="-22" width="22" height="16" rx="4" /><rect x="5" y="-22" width="22" height="16" rx="4" /></g>
      <path d="M-5 -16 q5 -3 10 0" fill="none" />
      <circle cx="-16" cy="-14" r="2" fill={L} stroke="none" /><circle cx="16" cy="-14" r="2" fill={L} stroke="none" />
      <path d="M0 -4 q-2 6 2 7" fill="none" strokeWidth="1.6" />
      {bigote && <path d="M-12 6 Q-6 2 0 5 Q6 2 12 6 Q6 9 0 7 Q-6 9 -12 6Z" fill="#2B2320" strokeWidth="1.2" />}
      <path d={brindis ? `M-10 ${bigote ? 9 : 7} Q0 ${bigote ? 20 : 19} 10 ${bigote ? 9 : 7}Z` : `M-9 ${bigote ? 10 : 8} Q0 ${bigote ? 17 : 16} 9 ${bigote ? 10 : 8}`}
        fill={brindis ? '#fff' : 'none'} />
    </g>
  )
}

export function Duo({ brindis, choque }) {
  return (
    <svg viewBox="-10 -76 320 358" className={`bm-duo ${choque ? 'choque' : ''}`} aria-label="Harold y Osmar de esmoquin en el asador">
      <ellipse cx="150" cy="272" rx="150" ry="7" fill="rgba(27,40,56,.10)" />
      <g stroke={L} strokeWidth="2" strokeLinejoin="round">
        <rect x="120" y="150" width="60" height="120" fill="#A34F3A" />
        <path d="M120 170 h60 M120 190 h60 M120 210 h60 M120 230 h60 M120 250 h60 M150 150 v20 M135 170 v20 M165 170 v20 M150 190 v20 M135 210 v20 M165 210 v20 M150 230 v20 M135 250 v20 M165 250 v20" stroke="#7E3A2B" strokeWidth="1.2" />
        <rect x="114" y="140" width="72" height="12" fill="#5B6570" />
        <path className="bm-fuego" d="M124 140 q6 -22 12 -6 q4 -18 12 -2 q6 -20 12 0 q5 -14 12 6Z" fill="#F08A3A" stroke="#C4532A" />
        <path className="bm-fuego b" d="M134 140 q4 -10 8 -2 q4 -10 8 0 q4 -8 8 2Z" fill="#F7C64A" stroke="none" />
      </g>
      <g className="bm-humo" fill="none" stroke="#B7C1CB" strokeWidth="2.4" strokeLinecap="round" opacity=".8">
        <path d="M140 112 q-8 -12 2 -22 q8 -10 -2 -22" /><path d="M160 108 q8 -12 -2 -22 q-8 -10 2 -20" />
      </g>
      <g stroke={L} strokeWidth="1.8" strokeLinejoin="round">
        <path d="M12 272 Q4 200 16 150 Q24 210 22 272Z" fill="#6E8F5A" /><path d="M22 272 Q26 180 40 140 Q40 210 32 272Z" fill="#8AA86D" />
        <path d="M32 272 Q44 210 58 178 Q50 230 40 272Z" fill="#6E8F5A" />
        <path d="M288 272 Q296 210 284 166 Q278 220 280 272Z" fill="#8AA86D" /><path d="M280 272 Q272 200 262 176 Q264 230 272 272Z" fill="#6E8F5A" />
      </g>
      <g className="bm-radio" stroke={L} strokeWidth="1.8" strokeLinejoin="round">
        <path d="M276 232 L292 214" fill="none" />
        <rect x="258" y="232" width="44" height="32" rx="5" fill="#C4532A" />
        <circle cx="271" cy="249" r="9" fill="#3A3F47" /><circle cx="271" cy="249" r="3.5" fill="#8A929C" />
        <rect x="285" y="240" width="11" height="6" rx="1.5" fill="#F3E6C4" strokeWidth="1.2" />
        <circle cx="288" cy="254" r="2" fill="#F3E6C4" strokeWidth="1" /><circle cx="294" cy="254" r="2" fill="#F3E6C4" strokeWidth="1" />
      </g>
      <g className="bm-notas" fill={L} stroke="none">
        <g className="n1"><ellipse cx="262" cy="214" rx="4" ry="3" /><path d="M265 214 V198 l6 2" stroke={L} strokeWidth="1.8" fill="none" /></g>
        <g className="n2"><ellipse cx="282" cy="200" rx="4" ry="3" /><path d="M285 200 V184 l7 3" stroke={L} strokeWidth="1.8" fill="none" /></g>
        <g className="n3"><ellipse cx="300" cy="212" rx="3.5" ry="2.6" /><path d="M303 212 V198" stroke={L} strokeWidth="1.8" fill="none" /></g>
      </g>
      <Persona x={82} y={18} s={0.93} piel="#D9A47E" bigote redonda zapatos="#3A3F47" herramienta="espatula" mano={[50, -13]} brindis={brindis}
        pelo="M-34 -26 Q-38 -64 0 -62 Q38 -64 34 -26 Q28 -44 10 -42 Q-6 -50 -20 -42 Q-30 -40 -34 -26Z" />
      <Persona x={218} espejo piel="#F3D5BD" zapatos="#F7F7F7" herramienta="pinzas" mano={[49, 10]} brindis={brindis}
        pelo="M-34 -28 Q-36 -62 0 -64 Q36 -62 34 -28 Q30 -46 14 -48 Q0 -40 -18 -46 Q-30 -44 -34 -28Z" />
      {choque && (
        <g className="bm-salud" transform="translate(150 -50)">
          <g className="bm-chispa">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M0 -14 L0 -26" transform={`rotate(${a})`} stroke="#E9B949" strokeWidth="3" strokeLinecap="round" />)}
          </g>
          {[[-10, -6], [8, -10], [-2, -16], [12, 2], [-14, 4]].map(([cx, cy], i) => <circle key={i} className="bm-espuma" cx={cx} cy={cy} r={4 + (i % 3)} fill="#FFF8E6" stroke="#E9D9B0" strokeWidth="1" style={{ animationDelay: `${i * 60}ms` }} />)}
        </g>
      )}
    </svg>
  )
}

/* ───────────── Tarjeta (misma en el enlace y en la impresión) ───────────── */
export function Frente({ interactiva, elegida, onElegir, brindis, choque }) {
  return (
    <div className="bm-c bm-frente">
      <div className="bm-franja" />
      <div className="bm-cab"><span>PARA <b>OSMAR</b></span><span>Nº 001</span></div>
      <div className="bm-titulo">
        <small>¿QUIERES SER MI</small>
        <b>BEST <em>MAN?</em></b>
      </div>
      <div className="bm-sello">PREGUNTA<br />SERIA</div>
      <div className="bm-dibujo"><Duo brindis={brindis} choque={choque} /></div>
      {choque && <><div className="bm-salud-txt">¡Salud, compa!</div><div className="bm-ajua">¡AJÚA!</div></>}
      <div className="bm-ops">
        {RESPUESTAS.map((r) => (
          interactiva
            ? <button key={r} className={`bm-ck ${elegida === r ? 'si' : ''}`} onClick={() => onElegir(r)} disabled={!!elegida}><i>{elegida === r ? '✓' : ''}</i>{r}</button>
            : <span key={r} className="bm-ck"><i />{r}</span>
        ))}
      </div>
      <div className="bm-pie"><span>HAROLD &amp; ALICIA</span><span>24 · 04 · 27</span></div>
    </div>
  )
}

export function Reverso({ firma, fecha }) {
  const fotos = [['onepiece', 'evidencia A', -5, '25%'], ['paz', 'evidencia B', 2, '40%'], ['asador', 'evidencia C', 6, '35%']]
  return (
    <div className="bm-c bm-reverso">
      <div className="bm-franja" />
      <div className="bm-cab"><span>CONTRATO <b>OFICIAL</b></span><span>BEST MAN</span></div>
      <div className="bm-polas">
        {fotos.map(([f, pie, rot, pos]) => (
          <div key={f} className="bm-pola" style={{ transform: `rotate(${rot}deg)` }}>
            <div className="bm-cinta" />
            <i style={{ backgroundImage: `url(${FOTOS}/${f}.jpg)`, backgroundPosition: `center ${pos}` }} />
            <em>{pie}</em>
          </div>
        ))}
      </div>
      <h3>Cláusulas <small>NO NEGOCIABLES</small></h3>
      <ol className="bm-cl">{CLAUSULAS.map((c, i) => <li key={i}><b>{String(i + 1).padStart(2, '0')}</b>{c}</li>)}</ol>
      <div className="bm-firmas">
        <div>{firma && <span className="bm-firma">Harold</span>}EL NOVIO</div>
        <div>{firma && <span className="bm-firma">{firma}</span>}EL BEST MAN{fecha && <small> · {fecha}</small>}</div>
      </div>
    </div>
  )
}

// Escala la tarjeta (360×466) al ancho disponible
function Escala({ children, max = 1.3 }) {
  const ref = useRef(null)
  const [k, setK] = useState(1)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const medir = () => setK(Math.min(max, el.clientWidth / 360))
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [max])
  return (
    <div ref={ref} className="bm-escala" style={{ height: 466 * k }}>
      <div style={{ transform: `scale(${k})`, transformOrigin: 'top left', width: 360 }}>{children}</div>
    </div>
  )
}

function Confeti() {
  const colores = ['#8EC5E8', '#3E86C1', '#E9B949', '#F3EEE4', '#1B2838', '#D9A47E']
  return (
    <div className="bm-confeti" aria-hidden>
      {Array.from({ length: 44 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, background: colores[i % colores.length], animationDelay: `${(i % 11) * 0.12}s`, animationDuration: `${2.4 + (i % 5) * 0.35}s` }} />
      ))}
    </div>
  )
}

const fmtFecha = (iso) => iso && new Date(iso).toLocaleDateString('es-SV', { day: 'numeric', month: 'short', year: 'numeric' })

/* ───────────── Página pública /b/<token> ───────────── */
export default function BestManLink({ token, previa, onCerrar }) {
  const [v, setV] = useState(previa ? { nombre: 'Osmar' } : undefined)
  const [elegida, setElegida] = useState(null)
  const [brindis, setBrindis] = useState(false)
  const [choque, setChoque] = useState(false)
  const [fiesta, setFiesta] = useState(false)
  const [fecha, setFecha] = useState(null)
  const [foto, setFoto] = useState(0)
  const contrato = useRef(null)

  useEffect(() => {
    if (previa) return
    supabase.rpc('bestman_obtener', { p_token: token }).then(({ data, error }) => {
      if (error || !data) { setV(null); return }
      setV(data)
      if (data.respuesta) { setElegida(data.respuesta); setFecha(data.respondio_en); setBrindis(true); setChoque(true) }
    })
  }, [token, previa])

  async function elegir(r) {
    if (elegida) return
    setElegida(r)
    navigator.vibrate?.(30)
    setTimeout(() => setBrindis(true), 250)
    setTimeout(() => { setChoque(true); setFiesta(true); navigator.vibrate?.([40, 40, 80]) }, 1050)
    setTimeout(() => contrato.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 3200)
    if (previa) { setFecha(new Date().toISOString()); return }
    const { data } = await supabase.rpc('bestman_responder', { p_token: token, p_respuesta: r })
    setFecha(data || new Date().toISOString())
  }

  function otraVez() { setBrindis(false); setChoque(false); setTimeout(() => { setBrindis(true); setTimeout(() => setChoque(true), 800) }, 700) }

  if (v === undefined) return <div className="bm-pagina bm-centro">Abriendo…</div>
  if (v === null) return <div className="bm-pagina bm-centro"><p>No encontramos este enlace. Pídele a Harold que te lo mande otra vez.</p></div>

  const fotos = ['onepiece', 'paz', 'asador']
  return (
    <div className="bm-pagina">
      {fiesta && <Confeti />}
      {onCerrar && <button className="bm-cerrar" onClick={onCerrar}>✕ Cerrar vista previa</button>}
      <div className="bm-col">
        <Escala><Frente interactiva elegida={elegida} onElegir={elegir} brindis={brindis} choque={choque} /></Escala>
        <p className="bm-ayuda">{elegida ? (choque ? '¡Ajúa! ¡Salud, compa! 🍻' : '…') : 'Marca tu respuesta en la tarjeta 👆'}</p>
        {choque && <button className="bm-enlace" onClick={otraVez}>Brindar otra vez 🍻</button>}

        <div className="bm-carrusel">
          <div className="bm-tira" style={{ transform: `translateX(-${foto * 100}%)` }}>
            {fotos.map((f) => <img key={f} src={`${FOTOS}/${f}.jpg`} alt="Harold y Osmar" />)}
          </div>
          <button className="bm-flecha izq" onClick={() => setFoto((foto + fotos.length - 1) % fotos.length)} aria-label="Anterior">‹</button>
          <button className="bm-flecha der" onClick={() => setFoto((foto + 1) % fotos.length)} aria-label="Siguiente">›</button>
          <div className="bm-puntos">{fotos.map((f, i) => <i key={f} className={i === foto ? 'on' : ''} />)}</div>
        </div>

        {elegida && (
          <div ref={contrato} className="bm-contrato">
            <p className="bm-ayuda">Contrato firmado ✍️</p>
            <Escala><Reverso firma={v.nombre} fecha={fmtFecha(fecha)} /></Escala>
          </div>
        )}
      </div>
    </div>
  )
}

/* ───────────── En la app: estado, enlace e impresión ───────────── */
export function BestManAdmin() {
  const [b, setB] = useState(undefined)
  const [copiado, setCopiado] = useState(false)
  const [previa, setPrevia] = useState(false)
  const [imprimir, setImprimir] = useState(false)
  const d = useDatos()

  useEffect(() => {
    supabase.from('best_man').select('*').order('created_at').limit(1).then(({ data }) => setB(data?.[0] || null))
  }, [d.actividad])

  if (!b) return null
  const link = linkBestMan(b.token)
  async function copiar() {
    try { await navigator.clipboard.writeText(link); setCopiado(true); setTimeout(() => setCopiado(false), 1500) } catch { /* nada */ }
  }
  const estado = b.respondio_en ? `✅ Dijo que sí ("${b.respuesta}") · ${fmtFecha(b.respondio_en)}` : b.vista_en ? '👀 Ya abrió el enlace' : '✉️ Todavía no lo abre'
  const texto = encodeURIComponent(`${b.nombre}, tengo una pregunta seria para ti 🍻\n${link}`)

  return (
    <section className="tarjeta ancha bm-admin">
      <div className="fila-entre"><h3>🤵 Best Man · {b.nombre}</h3></div>
      <p className="ayuda">{estado}</p>
      <div className="bm-admin-mini" onClick={() => setPrevia(true)}><Escala max={0.5}><Frente /></Escala></div>
      <div className="bm-admin-botones">
        <button className="btn secundario chico" onClick={() => setPrevia(true)}>👀 Ver enlace</button>
        <button className="btn secundario chico" onClick={copiar}>{copiado ? '✓ Copiado' : '🔗 Copiar enlace'}</button>
        <a className="btn secundario chico" href={`https://wa.me/?text=${texto}`} target="_blank" rel="noreferrer">WhatsApp</a>
        <button className="btn chico" onClick={() => setImprimir(true)}>🖨️ Imprimir tarjeta</button>
      </div>
      {previa && createPortal(<div className="bm-previa"><BestManLink previa onCerrar={() => setPrevia(false)} /></div>, document.body)}
      {imprimir && <ImprimirBestMan onCerrar={() => setImprimir(false)} />}
    </section>
  )
}

function ImprimirBestMan({ onCerrar }) {
  const ref = useRef(null)
  const [pdf, setPdf] = useState(null)
  const [zoom, setZoom] = useState(() => Math.min(1, (window.innerWidth - 24) / 816))

  useEffect(() => {
    const f = () => setZoom(Math.min(1, (window.innerWidth - 24) / 816))
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])

  async function descargar() {
    const vista = ref.current
    setPdf('armando')
    vista.classList.add('exportando')
    try {
      const [{ toCanvas }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')])
      await document.fonts.ready
      const hojas = [...vista.querySelectorAll('.bm-hoja')]
      const doc = new jsPDF({ orientation: 'portrait', unit: 'in', format: 'letter' })
      for (let i = 0; i < hojas.length; i++) {
        const op = { pixelRatio: 3, backgroundColor: '#ffffff', width: 816, height: 1056 }
        await toCanvas(hojas[i], op)
        const c = await toCanvas(hojas[i], op)
        if (i > 0) doc.addPage('letter', 'portrait')
        doc.addImage(c.toDataURL('image/jpeg', 0.93), 'JPEG', 0, 0, 8.5, 11)
      }
      doc.save('tarjeta-best-man.pdf')
      setPdf(null)
    } catch (e) {
      console.error(e)
      setPdf('No se pudo armar el PDF. Inténtalo otra vez.')
    } finally {
      vista.classList.remove('exportando')
    }
  }

  return createPortal(
    <div className="carta-vista imp-vista" ref={ref}>
      <div className="carta-barra no-imprimir">
        <button className="btn secundario" onClick={onCerrar}>✕ Cerrar</button>
        <button className="btn" onClick={descargar} disabled={pdf === 'armando'}>{pdf === 'armando' ? '⏳ Armando PDF…' : '📄 Descargar PDF'}</button>
        <button className="btn secundario" onClick={() => window.print()}>🖨️ Imprimir</button>
      </div>
      <div className="imp-panel no-imprimir">
        <p className="imp-tip">Hoja carta, doble cara (voltear por el lado largo). Imprime al <b>100 % / tamaño real</b> y corta por la línea punteada: queda de 4.25 × 5.5 in.</p>
        {pdf && pdf !== 'armando' && <div className="aviso error">{pdf}</div>}
      </div>
      {['frente', 'reverso'].map((cara) => (
        <div key={cara} className="imp-escala" style={{ zoom }}>
          <div className="bm-hoja">
            <div className={`bm-lugar ${cara === 'frente' ? 'izq' : 'der'}`}>
              <div className="bm-lugar-escala">{cara === 'frente' ? <Frente /> : <Reverso />}</div>
            </div>
            <div className="bm-corte v" /><div className="bm-corte h" />
          </div>
        </div>
      ))}
    </div>,
    document.body,
  )
}
