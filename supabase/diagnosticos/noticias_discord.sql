-- Diagnóstico: ¿por qué una noticia no llega a Discord? Ejecutar en Supabase › SQL Editor (solo lee, no cambia nada).
-- 1) ¿Existe el disparador de la migración 022? (debe salir 1 fila)
select tgname, tgenabled from pg_trigger where tgname = 'nx_news_discord';
-- 2) ¿Está activada pg_net? (debe salir 1 fila)
select extname from pg_extension where extname = 'pg_net';
-- 3) ¿Hay una integración válida? Debe llamarse «…Discord…», tipo Webhook, no Desactivada y la URL empezar por https://discord.com/api/webhooks/
select data->>'n' as nombre, data->>'k' as tipo, data->>'st' as estado,
       left(coalesce(data->>'url',''), 45) as url_inicio,
       (coalesce(data->>'url','') ~* '^https://(discord|discordapp)\.com/api/webhooks/') as url_valida
  from public.nx_docs where coll = 'intg';
-- 4) Últimas noticias: audiencia y edad (solo avisa si aud = public y tiene menos de 10 minutos al sincronizarse)
select data->>'n' as titulo, data->>'aud' as aud,
       round((extract(epoch from now())*1000 - coalesce(nullif(data->>'ts','')::numeric,0))/60000) as minutos_desde_publicada
  from public.nx_docs where coll = 'news' order by updated_at desc limit 5;
-- 5) Respuestas de Discord a los últimos envíos (204 = enviado; 401/404 = URL del webhook mal o borrada; 429 = demasiados envíos)
select id, status_code, left(coalesce(content,''), 120) as respuesta, error_msg, created
  from net._http_response order by created desc limit 8;
