-- La 032 no eliminó las conversaciones que se quedaron sin mensajes (en una misma
-- sentencia la comprobación "sin mensajes" ve los datos anteriores al borrado).
delete from public.nx_threads t
where not exists (select 1 from public.nx_msgs g where g.thread_id = t.id);
