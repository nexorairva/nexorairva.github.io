-- 043 · Límite de tamaño del avatar del piloto (profiles.data->>'avatar')
-- El avatar (emoji o imagen JPEG ~72 px en data URL) se guarda en la parte pública del perfil y lo descarga todo el mundo:
-- se limita en la base de datos para que nadie pueda inflar la carga de la web. «not valid» = solo comprueba escrituras nuevas.
alter table public.profiles drop constraint if exists profiles_avatar_len;
alter table public.profiles add constraint profiles_avatar_len check (length(coalesce(data->>'avatar', '')) <= 14000) not valid;
