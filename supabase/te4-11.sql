-- TE4 1.1 (11 déc. 2026) : ce que la 1.1 ajoute au serveur te4-mcp.
-- À lancer dans Supabase › SQL Editor, après te4-jour.sql (nouvelle version) et te4-monde.sql. Aucun secret ici.

-- L'outil tableau : le tableau et les scores d'un tournoi (ATP ou WTA), pour le narrateur.
-- Sans ids : les tournois de l'année (calendrier et base) pour trouver le bon. Avec ids : le détail (le tableau du serveur,
-- ses résultats écrits à part, les matchs de la base).
create or replace function public.gpt_tableau(code text, annee int default null, ids text[] default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  jour date; an int;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  select (s.data->>'date')::date into jour from public.carnet s where s.collection = 'save' and s.id = 'state';
  jour := coalesce(jour, current_date);
  an := coalesce(annee, extract(year from jour)::int);
  if ids is null then
    return jsonb_build_object('jour', jour, 'annee', an,
      'calendrier', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'titre', c.titre, 'lieu', c.lieu, 'circuit', c.circuit, 'date_debut', c.date_debut, 'date_fin', c.date_fin, 'details', c.details))
          from public.base_calendrier c where c.type = 'tournoi' and extract(year from c.date_debut)::int = an), '[]'::jsonb),
      'tournois', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'nom', t.nom, 'circuit', t.circuit, 'annee', t.annee, 'taille', t.taille, 'champion', t.champion))
          from public.base_tournois t where t.annee = an), '[]'::jsonb));
  end if;
  return jsonb_build_object('jour', jour, 'annee', an,
    'tableaux', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'titre', f.titre, 'data', f.data)) from public.base_fiches f
        where f.type = 'tableau' and f.id = any(array(select 'tableau-' || x from unnest(ids) x))), '[]'::jsonb),
    'resultatsTableaux', coalesce((select jsonb_agg(z.x) from (
        select jsonb_build_object('tournoi', f.data->>'tournoi', 'date', f.data->>'date', 'cle', m->>'cle', 'a', m->>'a', 'b', m->>'b',
               'vainqueur', m->>'vainqueur', 'score', m->>'score', 'ref', m->>'ref', 'fin', m->>'fin',
               'secours', coalesce((m->>'secours')::boolean, false), 'source', coalesce(m->>'source', 'resultats')) as x
          from public.base_fiches f cross join lateral jsonb_array_elements(coalesce(f.data->'matchs', '[]'::jsonb)) m
          where f.type = 'resultats-jour' and m->>'vainqueur' is not null and m->>'cle' is not null and (f.data->>'tournoi') = any(ids)
        union all
        select jsonb_build_object('tournoi', m.tournoi_id, 'date', m.date, 'cle', substr(m.id, length(m.tournoi_id) + 2), 'a', m.joueur_a, 'b', m.joueur_b,
               'vainqueur', m.vainqueur, 'score', m.score, 'ref', m.ref, 'secours', false, 'source', 'base')
          from public.base_matchs m where m.tournoi_id = any(ids) and m.vainqueur is not null and m.id like m.tournoi_id || '-%') z), '[]'::jsonb),
    'tournois', coalesce((select jsonb_agg(to_jsonb(t)) from public.base_tournois t where t.id = any(ids)), '[]'::jsonb),
    'matchs', coalesce((select jsonb_agg(to_jsonb(m) order by m.ordre) from public.base_matchs m where m.tournoi_id = any(ids)), '[]'::jsonb));
end;
$$;
revoke all on function public.gpt_tableau(text, int, text[]) from public;
grant execute on function public.gpt_tableau(text, int, text[]) to anon, authenticated;

-- Les réactions (emojis) de Lucas sur ses messages : lireCarnet les transmet au narrateur, une seule fois chacune.
-- Le téléphone les garde dans save/reacts ({ r: { id du message : emoji } }) ; le serveur garde ce qu'il a déjà transmis (serveur/reacts-vus).
create or replace function public.gpt_reactions(code text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  cur jsonb; vus jsonb; nouv jsonb;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  select s.data->'r' into cur from public.carnet s where s.collection = 'save' and s.id = 'reacts';
  select s.data->'r' into vus from public.carnet s where s.collection = 'serveur' and s.id = 'reacts-vus';
  cur := coalesce(cur, '{}'::jsonb);
  -- la première fois : ce qui existe déjà est d'avant (des jours passés), rien n'est transmis
  if vus is null then
    insert into public.carnet (collection, id, data, de_lucas, lu) values ('serveur', 'reacts-vus', jsonb_build_object('r', cur), false, true)
    on conflict (collection, id) do update set data = excluded.data, maj = now();
    return '[]'::jsonb;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', z.k, 'emoji', z.v, 'message', z.msg,
           -- les noms affichés dans le téléphone (un groupe, un contact)
           'conv_nom', coalesce((select g->>'nom' from public.base_telephone t, jsonb_array_elements(t.data) g where t.id = 'groups' and g->>'id' = z.msg->>'conv' limit 1),
                                (select c->>'full' from public.base_telephone t, jsonb_array_elements(t.data) c where t.id = 'contacts' and c->>'id' = z.msg->>'conv' limit 1)),
           'de_nom', coalesce((select c->>'full' from public.base_telephone t, jsonb_array_elements(t.data) c where t.id = 'contacts' and c->>'id' = z.msg->>'de' limit 1),
                              (select t.data->>(z.msg->>'de') from public.base_telephone t where t.id = 'extra')))), '[]'::jsonb)
    into nouv
    from (select e.k, e.v, coalesce((select m.data from public.carnet m where m.collection = 'msgs' and m.id = e.k),
                                    (select x from public.base_telephone t, jsonb_array_elements(t.data) x where t.id = 'msgs' and x->>'id' = e.k limit 1)) as msg
            from jsonb_each_text(cur) e(k, v) where (vus->>e.k) is distinct from e.v) z;
  insert into public.carnet (collection, id, data, de_lucas, lu) values ('serveur', 'reacts-vus', jsonb_build_object('r', cur), false, true)
  on conflict (collection, id) do update set data = excluded.data, maj = now();
  return nouv;
end;
$$;
revoke all on function public.gpt_reactions(text) from public;
grant execute on function public.gpt_reactions(text) to anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- La technique secrète (1.1, 11 déc. 2026) : lire et écrire sa fiche (type technique ; le téléphone ne l'écrase jamais à l'import)
create or replace function public.gpt_technique_lire(code text)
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
  select (s.data->>'date')::date into jour from public.carnet s where s.collection = 'save' and s.id = 'state';
  return jsonb_build_object(
    'jour', coalesce(jour, current_date),
    'fiches', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'type', f.type, 'titre', f.titre, 'data', f.data))
        from public.base_fiches f where f.type in ('technique', 'noms')), '[]'::jsonb));
end;
$$;

create or replace function public.gpt_technique_ecrire(code text, fiche jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  if fiche is null or fiche->>'type' <> 'technique' or coalesce(fiche->>'id', '') !~ '^technique-' then
    raise exception 'fiche refusée' using errcode = '22023';
  end if;
  insert into public.base_fiches (id, type, titre, texte, tags, data, source)
  values (fiche->>'id', 'technique', coalesce(fiche->>'titre', fiche->>'id'), '', '{}', coalesce(fiche->'data', '{}'::jsonb), 'serveur')
  on conflict (id) do update set type = excluded.type, titre = excluded.titre, data = excluded.data, source = excluded.source, maj = now();
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.gpt_technique_lire(text) from public;
revoke all on function public.gpt_technique_ecrire(text, jsonb) from public;
grant execute on function public.gpt_technique_lire(text) to anon, authenticated;
grant execute on function public.gpt_technique_ecrire(text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Écrire (1.1) : un message envoyé à un groupe sous son nom (« Grand Slam Player Advisory Council ») plutôt que son id
-- (g_council) partait dans une conversation à part : le nom est ramené à l'id du groupe. (Remplace celle de te4-phone.sql.)
create or replace function public.gpt_ecrire(code text, heure_partie jsonb default null, elements jsonb default '[]'::jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  n int := 0;
  t bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  if heure_partie is not null and jsonb_typeof(heure_partie) = 'object' then
    insert into public.carnet (collection, id, data, de_lucas, lu)
    values ('save', 'state', heure_partie, false, true)
    on conflict (collection, id) do update
      set data = public.carnet.data || excluded.data, maj = now();
  end if;
  if elements is not null and jsonb_typeof(elements) = 'array' then
    insert into public.carnet (collection, data, de_lucas, lu)
    select e->>'type',
           case when e->>'type' = 'msgs' and g.id is not null then jsonb_set((e - 'type'), '{conv}', to_jsonb(g.id)) else (e - 'type') end
             || jsonb_build_object('c', t), false, true
    from jsonb_array_elements(elements) e
    left join lateral (
      select x->>'id' as id from public.base_telephone b, jsonb_array_elements(case when jsonb_typeof(b.data) = 'array' then b.data else '[]'::jsonb end) x
      where b.id = 'groups' and lower(btrim(x->>'nom')) = lower(btrim(e->>'conv')) and x->>'id' <> (e->>'conv') limit 1
    ) g on true
    where jsonb_typeof(e) = 'object'
      and e->>'type' ~ '^[a-z_]{2,20}$'
      and e->>'type' not in ('save', 'notes', 'photos');
    get diagnostics n = row_count;
  end if;
  return jsonb_build_object('ecrits', n, 'heure_partie', (select s.data from public.carnet s where s.collection = 'save' and s.id = 'state'));
end;
$$;
revoke all on function public.gpt_ecrire(text, jsonb, jsonb) from public;
grant execute on function public.gpt_ecrire(text, jsonb, jsonb) to anon, authenticated;
