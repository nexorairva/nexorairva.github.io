-- 044 · El avatar del piloto pasa de foto de 72 px a 128 px (más nítida a 40 px) y admite personajes Nexora («nx:clave»).
-- Se sube el límite de tamaño del avatar (profiles.data->>'avatar') de 14000 a 30000 caracteres. «not valid» = solo comprueba escrituras nuevas.
alter table public.profiles drop constraint if exists profiles_avatar_len;
alter table public.profiles add constraint profiles_avatar_len check (length(coalesce(data->>'avatar', '')) <= 30000) not valid;
