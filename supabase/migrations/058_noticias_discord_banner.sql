-- 058 (sustituye la función de la 022): además del texto, el aviso lleva el BANNER de la noticia como imagen del mensaje.
--   Discord solo admite imágenes con dirección https pública (las guardadas en el bucket «downloads»); un banner incrustado (data:) no se puede enviar y se omite.
-- (descripción original) 022: cada noticia PÚBLICA nueva se publica también en el canal de noticias de Discord.
-- El enlace del webhook NO va en el código: se da de alta en Staff › Integraciones
--   Nombre: «Discord Noticias» (debe contener «discord») · Tipo: Webhook · Dirección: la URL del webhook · Estado: Sin comprobar u Operativa.
-- Las integraciones solo las ve quien tiene permiso (colección 'secure'). Si no hay integración, no hace nada. Nunca falla (no impide publicar).
-- Solo avisa de altas nuevas (no de ediciones) de noticias recientes (< 10 min), para no reenviar históricos al sincronizar. Idempotente.
create or replace function public.nx_on_news() returns trigger
language plpgsql security definer set search_path = public as $$
declare i jsonb; v_url text; v_title text; v_body text; v_ts bigint; v_img text; v_emb jsonb;
begin
  if new.coll <> 'news' or coalesce(new.data->>'aud','') <> 'public' then return null; end if;
  v_ts := coalesce(nullif(new.data->>'ts','')::numeric, 0)::bigint;
  if v_ts < (extract(epoch from now()) * 1000 - 600000)::bigint then return null; end if;
  select d.data into i from public.nx_docs d
   where d.coll = 'intg' and coalesce(d.data->>'st','') <> 'Desactivada'
     and d.data->>'k' = 'webhook' and lower(coalesce(d.data->>'n','')) like '%discord%'
     and coalesce(d.data->>'url','') ~* '^https://(discord|discordapp)\.com/api/webhooks/'
   order by d.updated_at desc limit 1;
  if i is null then return null; end if;
  v_url := i->>'url';
  v_title := left(coalesce(new.data->>'n',''), 250);
  v_body := left(coalesce(new.data->>'b',''), 1800);
  v_img := coalesce(new.data->>'banner','');
  v_emb := jsonb_build_object(
        'title', v_title, 'description', v_body, 'color', 8312609,
        'url', 'https://nexoraair.com/#noticias',
        'footer', jsonb_build_object('text', 'NEXORA AIR · Noticias'),
        'timestamp', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
  if v_img ~* '^https://[^[:space:]"<>]+$' then v_emb := v_emb || jsonb_build_object('image', jsonb_build_object('url', v_img)); end if;
  perform net.http_post(url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'User-Agent', 'NexoraAirVA/1.0'),
    body := jsonb_build_object(
      'username', 'NEXORA AIR',
      'allowed_mentions', jsonb_build_object('parse', jsonb_build_array()),
      'embeds', jsonb_build_array(v_emb)),
    timeout_milliseconds := 15000);
  return null;
exception when others then
  raise warning 'nx_on_news: %', sqlerrm;
  return null;
end $$;
revoke all on function public.nx_on_news() from public, anon, authenticated;
drop trigger if exists nx_news_discord on public.nx_docs;
create trigger nx_news_discord after insert on public.nx_docs
  for each row when (new.coll = 'news') execute function public.nx_on_news();
