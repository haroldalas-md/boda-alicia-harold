// Vista previa del enlace del Best Man (WhatsApp, iMessage…)
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

export default async (request, context) => {
  const res = await context.next()
  if (!(res.headers.get('content-type') || '').includes('text/html')) return res
  const url = new URL(request.url)
  const titulo = 'Osmar, tengo una pregunta seria 🍻'
  const desc = 'Ábrelo y marca tu respuesta. — Harold'
  const tags = `
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${titulo}" />
    <meta property="og:description" content="${desc}" />
    <meta property="og:image" content="${url.origin}/og-bestman.jpg" />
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

export const config = { path: '/b/*' }
