import { createClient } from '@supabase/supabase-js'

// Se lee antes de que Supabase limpie la dirección: el enlace del correo trae type=recovery
export const llegoDeRecuperacion = typeof window !== 'undefined' && /type=recovery/.test(window.location.hash)

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const configurado = Boolean(url && key)

export const supabase = configurado
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
  : null
