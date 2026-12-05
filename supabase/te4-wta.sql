-- TE4 2.0 — étape 6 : la WTA entière par le serveur (le registre des points sur 52 semaines, le classement et la Race du lundi).
-- Même code que le carnet (prive.cle). À lancer une fois dans Supabase › SQL Editor (après te4-jour.sql). Aucun secret ici.

-- le registre : les points de chaque tournoi (fiches « wta-points »), ajoutés entre du (exclu) et au (inclus)
create or replace function public.gpt_wta_points(code text, du date, au date)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  return coalesce((select jsonb_agg(f.data order by f.data->>'date') from public.base_fiches f
                   where f.type = 'wta-points' and (f.data->>'date') > du::text and (f.data->>'date') <= au::text), '[]'::jsonb);
end;
$$;

-- le classement du lundi calculé par le serveur : il remplace celui de ce lundi-là (WTA seulement)
create or replace function public.gpt_wta_classement(code text, lignes jsonb)
returns int
language plpgsql security definer
set search_path = ''
as $$
declare
  n int := 0;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  delete from public.base_classements c
  where c.circuit = 'WTA' and (c.type, c.date) in (select distinct x->>'type', (x->>'date')::date from jsonb_array_elements(lignes) x);
  insert into public.base_classements (circuit, type, date, joueur_id, nom, rang, points, source)
  select 'WTA', x->>'type', (x->>'date')::date, x->>'joueur_id', x->>'nom', (x->>'rang')::int, (x->>'points')::int, 'serveur'
  from jsonb_array_elements(lignes) x
  on conflict (circuit, type, date, joueur_id) do update set nom = excluded.nom, rang = excluded.rang, points = excluded.points, source = excluded.source;
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.gpt_wta_points(text, date, date) from public;
revoke all on function public.gpt_wta_classement(text, jsonb) from public;
grant execute on function public.gpt_wta_points(text, date, date) to anon, authenticated;
grant execute on function public.gpt_wta_classement(text, jsonb) to anon, authenticated;
