import { useEffect, useState } from 'react'
import Paisaje from '../components/Paisaje'
import Hortensia from '../components/Hortensia'

const AZUL = '#8ABAD3'

/** Dibujo del sello de lacre con el monograma (sin botón, para tarjetas impresas) */
export function SelloDibujo({ className = '' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <radialGradient id="sello-cera" cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#9DB5D3" />
          <stop offset=".55" stopColor="#5F7FA8" />
          <stop offset="1" stopColor="#3E5A82" />
        </radialGradient>
        <filter id="sello-borde">
          <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="6" />
        </filter>
      </defs>
      <circle cx="50" cy="50" r="44" fill="url(#sello-cera)" filter="url(#sello-borde)" />
      <circle cx="50" cy="50" r="33" fill="none" stroke="#2F4A70" strokeOpacity=".5" strokeWidth="1.4" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#C8D7EA" strokeOpacity=".45" strokeWidth=".8" />
      <text x="50" y="60" textAnchor="middle" className="sello-letras">A&amp;H</text>
    </svg>
  )
}

/** Sello de lacre con el monograma */
export function Sello({ onClick, className = '' }) {
  return (
    <button className={`sello ${className}`} onClick={onClick} aria-label="Abrir la invitación">
      <SelloDibujo />
    </button>
  )
}

/**
 * La invitación llega "cerrada": dos puertas con el sello. Al tocar el sello se abren
 * y aparece el paisaje con los nombres; luego se entra a la invitación.
 */
export function Sobre({ nombre, onEntrar }) {
  const [fase, setFase] = useState('cerrado') // cerrado → abriendo → abierto → saliendo
  useEffect(() => {
    if (fase === 'abriendo') {
      const t = setTimeout(() => setFase('abierto'), 1500)
      return () => clearTimeout(t)
    }
    if (fase === 'abierto') {
      const t = setTimeout(() => setFase('saliendo'), 5200)
      return () => clearTimeout(t)
    }
    if (fase === 'saliendo') {
      const t = setTimeout(onEntrar, 900)
      return () => clearTimeout(t)
    }
  }, [fase, onEntrar])

  return (
    <div className={`sobre fase-${fase}`}>
      {/* Lo de adentro: paisaje con los nombres */}
      <div className="sobre-dentro">
        <Paisaje color={AZUL} variante="completo" />
        <div className="sobre-nombres">
          <p className="sobre-para">Para {nombre}</p>
          <h1>Alicia</h1>
          <span>y</span>
          <h1>Harold</h1>
          <p className="sobre-fecha">24 · 04 · 2027</p>
        </div>
        <button className="sobre-entrar" onClick={() => setFase('saliendo')}>Ver la invitación ↓</button>
      </div>

      {/* Las puertas */}
      <div className="sobre-puerta izq" onClick={() => fase === 'cerrado' && setFase('abriendo')}>
        <div className="sobre-arte"><Paisaje color={AZUL} variante="cielo" /></div>
      </div>
      <div className="sobre-puerta der" onClick={() => fase === 'cerrado' && setFase('abriendo')}>
        <div className="sobre-arte"><Paisaje color={AZUL} variante="cielo" /></div>
      </div>
      <Sello className="sobre-sello" onClick={() => fase === 'cerrado' && setFase('abriendo')} />
      {fase === 'cerrado' && <p className="sobre-toca">Toca el sello para abrir</p>}
    </div>
  )
}

/** Íconos en acuarela para los títulos */
export function IconoPin() {
  return (
    <svg viewBox="0 0 40 52" className="iv-icono" aria-hidden>
      <defs>
        <radialGradient id="pin-g" cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#B9D3E6" />
          <stop offset="1" stopColor="#5C7EA6" />
        </radialGradient>
      </defs>
      <path d="M20 50 C 20 50 4 30 4 18 A 16 16 0 0 1 36 18 C 36 30 20 50 20 50 Z" fill="url(#pin-g)" opacity=".9" />
      <circle cx="20" cy="18" r="6" fill="#F6F2EA" />
    </svg>
  )
}
export function IconoSobre() {
  return (
    <svg viewBox="0 0 64 44" className="iv-icono ancho" aria-hidden>
      <rect x="2" y="4" width="60" height="38" rx="3" fill="#F8F1E3" stroke="#D9CCB4" />
      <path d="M2 6 L32 28 L62 6" fill="#EFE4CF" stroke="#D9CCB4" />
      <circle cx="32" cy="27" r="6" fill="#5F7FA8" />
      <text x="32" y="29.5" textAnchor="middle" fontSize="5" fill="#E4ECF6" fontFamily="'Pinyon Script', cursive">A&amp;H</text>
    </svg>
  )
}

/** Cierre: marco de encaje ovalado sobre el paisaje */
export function Cierre() {
  return (
    <section className="iv-cierre">
      <Paisaje color={AZUL} variante="completo" className="iv-cierre-fondo" />
      <div className="iv-encaje">
        <svg viewBox="0 0 200 260" aria-hidden className="iv-encaje-marco">
          <defs>
            <filter id="encaje-sombra"><feDropShadow dx="0" dy="3" stdDeviation="4" floodOpacity=".18" /></filter>
          </defs>
          <g filter="url(#encaje-sombra)">
            {Array.from({ length: 64 }, (_, i) => {
              const a = (i / 64) * Math.PI * 2
              return <circle key={i} cx={100 + Math.cos(a) * 92} cy={130 + Math.sin(a) * 122} r="7.5" fill="#FBFAF7" />
            })}
            <ellipse cx="100" cy="130" rx="92" ry="122" fill="#FBFAF7" />
          </g>
          {Array.from({ length: 64 }, (_, i) => {
            const a = (i / 64) * Math.PI * 2
            return <circle key={i} cx={100 + Math.cos(a) * 92} cy={130 + Math.sin(a) * 122} r="2.2" fill="none" stroke="#D8DEE8" strokeWidth=".7" />
          })}
          <ellipse cx="100" cy="130" rx="80" ry="110" fill="none" stroke="#DCE3EC" strokeWidth=".8" strokeDasharray="1.5 2.5" />
        </svg>
        <div className="iv-encaje-texto">
          <p className="iv-caps chica">¡No podemos esperar a celebrar contigo!</p>
          <p className="iv-encaje-nombres">Alicia</p>
          <p className="iv-caps chica">y</p>
          <p className="iv-encaje-nombres">Harold</p>
          <p className="iv-encaje-fecha">24.04.2027</p>
        </div>
        <Hortensia color={AZUL} semilla={5} className="iv-encaje-flor f1" />
        <Hortensia color={AZUL} semilla={10} hojas={false} className="iv-encaje-flor f2" />
      </div>
    </section>
  )
}
