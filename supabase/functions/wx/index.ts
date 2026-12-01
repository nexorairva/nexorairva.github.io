// Función Edge «wx»: METAR + TAF del Aviation Weather Center (NOAA) para el caso operacional.
// Sirve de intermediaria porque la NOAA no permite llamadas desde el navegador (CORS) y así se cachea (5 min).
// Despliegue: Supabase › Edge Functions › Deploy a new function › nombre «wx» › pegar este código. No necesita secretos ni cambia tablas.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const TTL = 5 * 60_000
const cache = new Map<string, { ts: number; m: unknown; f: unknown }>()
const BASE = 'https://aviationweather.gov/api/data/'
const get = async (path: string, ids: string[]) => {
  const r = await fetch(`${BASE}${path}?ids=${ids.join(',')}&format=json`, {
    headers: { 'User-Agent': 'NexoraAirVA/1.0 (nexoraair.com)' },
    signal: AbortSignal.timeout(8000),
  })
  if (r.status === 204) return []
  if (!r.ok) throw new Error('noaa ' + r.status)
  const j = await r.json()
  return Array.isArray(j) ? j : []
}
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } })
  try {
    const body = await req.json().catch(() => ({}))
    const ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map((x: unknown) => String(x).toUpperCase()).filter((x: string) => /^[A-Z]{4}$/.test(x)))].slice(0, 6) as string[]
    if (!ids.length) return out({ error: 'ids' }, 400)
    const now = Date.now()
    const need = ids.filter((i) => !cache.has(i) || now - cache.get(i)!.ts > TTL)
    if (need.length) {
      const [m, f] = await Promise.all([get('metar', need), get('taf', need)])
      for (const i of need) cache.set(i, { ts: now, m: (m as any[]).find((x) => x.icaoId === i) ?? null, f: (f as any[]).find((x) => x.icaoId === i) ?? null })
    }
    const pick = (k: 'm' | 'f') => ids.map((i) => cache.get(i)![k]).filter(Boolean)
    return out({ metar: pick('m'), taf: pick('f') })
  } catch (_e) {
    return out({ error: 'upstream' }, 502)
  }
})
