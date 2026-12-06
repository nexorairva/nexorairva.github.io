-- Totales de la red para la portada pública (vuelos, minutos y millas completados). Sin datos personales.
-- Antes un visitante sin sesión veía 0 porque el Logbook es privado.
create or replace function public.nx_public_stats() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'fl', count(*),
    'mins', coalesce(sum(coalesce(nullif(data->>'mins','')::numeric,0)),0),
    'nm', coalesce(sum(coalesce(nullif(data->>'nm','')::numeric,0)),0))
  from public.nx_docs where coll = 'log' and data->>'status' = 'Completado'
$$;
revoke all on function public.nx_public_stats() from public;
grant execute on function public.nx_public_stats() to anon, authenticated;
