-- TE4 2.0 — étape 8 : les relations (outil relation du serveur te4-mcp, et la note « Relations » du téléphone).
-- Et l'anonymat du compte X du joueur (outil anonymat, fiche anonymat-x, la note « Anonymat » du téléphone), en bas.
-- Les jauges vivent dans base_fiches (type relation : le joueur avec Lucas ; relation-autres : deux autres joueurs ;
-- relations-note : le dernier texte de la note écrit par le serveur). La note elle-même est dans le carnet (Notes du téléphone).
-- Même code que le carnet (prive.cle). À lancer une fois dans Supabase › SQL Editor (après te4-jour.sql). Aucun secret ici.

-- lire : les jauges, la note telle qu'elle est dans le téléphone, la date de la partie et le haut des classements
create or replace function public.gpt_relations_lire(code text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  jour date;
  da date;
  dw date;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  select coalesce((s.data->>'date')::date, current_date) into jour from public.carnet s where s.collection = 'save' and s.id = 'state';
  jour := coalesce(jour, current_date);
  select max(c.date) into da from public.base_classements c where c.circuit = 'ATP' and c.type = 'technique' and c.date <= jour;
  select max(c.date) into dw from public.base_classements c where c.circuit = 'WTA' and c.type = 'technique' and c.date <= jour;
  return jsonb_build_object(
    'jour', jour,
    'fiches', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'type', f.type, 'data', f.data))
        from public.base_fiches f where f.type in ('relation', 'relation-autres', 'relations-note', 'noms')), '[]'::jsonb),
    'persos', coalesce((select jsonb_agg(jsonb_build_object('nom', split_part(f.titre, ' — ', 1), 'texte', f.texte)) from public.base_fiches f where f.type = 'personnalite'), '[]'::jsonb),
    'note', (select n.data from public.carnet n where n.collection = 'notes' and n.id = 'relations'),
    'classementATP', coalesce((select jsonb_agg(jsonb_build_object('nom', c.nom, 'rang', c.rang, 'pays', j.pays) order by c.rang)
        from public.base_classements c left join public.base_joueurs j on j.id = c.joueur_id
        where c.circuit = 'ATP' and c.type = 'technique' and c.date = da and c.rang <= 100), '[]'::jsonb),
    'classementWTA', coalesce((select jsonb_agg(jsonb_build_object('nom', c.nom, 'rang', c.rang, 'pays', j.pays) order by c.rang)
        from public.base_classements c left join public.base_joueurs j on j.id = c.joueur_id
        where c.circuit = 'WTA' and c.type = 'technique' and c.date = dw and c.rang <= 100), '[]'::jsonb));
end;
$$;

-- écrire : les jauges (fiches) et la note « Relations » du téléphone
create or replace function public.gpt_relations_ecrire(code text, fiches jsonb default '[]'::jsonb, note text default null, quand text default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  nf int := 0;
  t bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  insert into public.base_fiches (id, type, titre, texte, tags, data, source)
  select x->>'id', x->>'type', coalesce(x->>'titre', x->>'id'), coalesce(x->>'texte', ''), '{}', coalesce(x->'data', '{}'::jsonb), 'serveur'
  from jsonb_array_elements(fiches) x
  where x->>'type' in ('relation', 'relation-autres', 'relations-note')
  on conflict (id) do update set type = excluded.type, titre = excluded.titre, data = excluded.data, source = excluded.source, maj = now();
  get diagnostics nf = row_count;
  if note is not null then
    insert into public.carnet (collection, id, data, de_lucas, lu)
    values ('notes', 'relations', jsonb_build_object('txt', left(note, 20000), 'd', quand, 'c', t, 'serveur', true), false, true)
    on conflict (collection, id) do update set data = excluded.data, maj = now();
  end if;
  return jsonb_build_object('fiches', nf, 'note', note is not null);
end;
$$;

revoke all on function public.gpt_relations_lire(text) from public;
revoke all on function public.gpt_relations_ecrire(text, jsonb, text, text) from public;
grant execute on function public.gpt_relations_lire(text) to anon, authenticated;
grant execute on function public.gpt_relations_ecrire(text, jsonb, text, text) to anon, authenticated;

-- l'anonymat du compte X du joueur (outil anonymat) : la jauge (fiche anonymat-x), les noms, la date de la partie, la note du téléphone
create or replace function public.gpt_anonymat_lire(code text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  jour date;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  select coalesce((s.data->>'date')::date, current_date) into jour from public.carnet s where s.collection = 'save' and s.id = 'state';
  return jsonb_build_object(
    'jour', coalesce(jour, current_date),
    'fiches', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'type', f.type, 'data', f.data))
        from public.base_fiches f where f.type in ('anonymat', 'noms')), '[]'::jsonb),
    'note', (select n.data from public.carnet n where n.collection = 'notes' and n.id = 'anonymat'));
end;
$$;

create or replace function public.gpt_anonymat_ecrire(code text, fiche jsonb default null, note text default null, quand text default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  t bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  if fiche is not null and fiche->>'type' = 'anonymat' then
    insert into public.base_fiches (id, type, titre, texte, tags, data, source)
    values (fiche->>'id', 'anonymat', coalesce(fiche->>'titre', fiche->>'id'), '', '{}', coalesce(fiche->'data', '{}'::jsonb), 'serveur')
    on conflict (id) do update set type = excluded.type, titre = excluded.titre, data = excluded.data, source = excluded.source, maj = now();
  end if;
  if note is not null then
    insert into public.carnet (collection, id, data, de_lucas, lu)
    values ('notes', 'anonymat', jsonb_build_object('txt', left(note, 20000), 'd', quand, 'c', t, 'serveur', true), false, true)
    on conflict (collection, id) do update set data = excluded.data, maj = now();
  end if;
  return jsonb_build_object('fiche', fiche is not null, 'note', note is not null);
end;
$$;

revoke all on function public.gpt_anonymat_lire(text) from public;
revoke all on function public.gpt_anonymat_ecrire(text, jsonb, text, text) from public;
grant execute on function public.gpt_anonymat_lire(text) to anon, authenticated;
grant execute on function public.gpt_anonymat_ecrire(text, jsonb, text, text) to anon, authenticated;
