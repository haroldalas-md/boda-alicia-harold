// Vista previa del enlace de cada bridesmaid (WhatsApp, iMessage…): pone su nombre en el título.
// La llave es la pública (anon) que ya va en la app; la función solo devuelve nombre y etapa.
const SB = 'https://qrqktdipgonfittvimye.supabase.co'
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFycWt0ZGlwZ29uZml0dHZpbXllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUxMTQyMzQsImV4cCI6MjExMDY5MDIzNH0.paPcGr71DZMFRHqxpNaNZMHwD9TX_d_MwGhu7MUJK1c'

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

export default async (request, context) => {
  const res = await context.next()
  const url = new URL(request.url)
  const m = url.pathname.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i)
  if (!m || !(res.headers.get('content-type') || '').includes('text/html')) return res

  let info = null
  try {
    const r = await fetch(`${SB}/rest/v1/rpc/damas_vista_previa`, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: m[1] }),
    })
    if (r.ok) info = await r.json()
  } catch {
    /* sin vista previa personalizada */
  }

  const nombre = info?.nombre ? esc(info.nombre) : null
  const esDama = info?.etapa === 'dama'
  const titulo = nombre ? (esDama ? `${nombre}, tu espacio de bridesmaid 💐` : `${nombre}, te preparé algo 💙`) : 'Te preparé algo 💙'
  const desc = esDama ? 'El color, los vestidos, la agenda y tu checklist. Con amor, Alicia' : 'Ábrelo cuando tengas un momento tranquilo. Con amor, Alicia'
  const img = `${url.origin}/og-damas.jpg`
  const tags = `
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${titulo}" />
    <meta property="og:description" content="${desc}" />
    <meta property="og:image" content="${img}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:url" content="${esc(url.href)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="description" content="${desc}" />
  `
  const html = (await res.text()).replace(/<title>[\s\S]*?<\/title>/, `<title>${titulo}</title>`).replace('</head>', `${tags}</head>`)
  const headers = new Headers(res.headers)
  headers.delete('content-length')
  return new Response(html, { status: res.status, headers })
}

export const config = { path: '/d/*' }
