-- TE4 2.0 — étape 6 : l'ATP du jeu dans la base (outil resultatsATP du serveur te4-mcp).
-- Le narrateur recopie les captures que l'utilisateur lui donne : le tableau d'un tournoi et ses résultats.
-- Même code que le carnet (prive.cle). À lancer une fois dans Supabase › SQL Editor (après te4-jour.sql). Aucun secret ici.

-- ce qu'il faut pour reconnaître un tournoi et des noms : les tournois ATP de l'année, le calendrier ATP, les joueurs ATP, la date de la partie
create or replace function public.gpt_atp_contexte(code text, annee int default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  jour date;
  an int;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  select coalesce((s.data->>'date')::date, current_date) into jour from public.carnet s where s.collection = 'save' and s.id = 'state';
  jour := coalesce(jour, current_date);
  an := coalesce(annee, extract(year from jour)::int);
  return jsonb_build_object(
    'jour', jour, 'annee', an,
    'tournois', coalesce((select jsonb_agg(to_jsonb(t)) from public.base_tournois t where t.circuit = 'ATP' and t.annee = an), '[]'::jsonb),
    'calendrier', coalesce((select jsonb_agg(to_jsonb(c)) from public.base_calendrier c
        where c.circuit = 'ATP' and c.type = 'tournoi' and extract(year from c.date_debut)::int = an), '[]'::jsonb),
    'joueurs', coalesce((select jsonb_agg(jsonb_build_object('id', j.id, 'nom', j.nom, 'pays', j.pays)) from public.base_joueurs j where j.circuit = 'ATP'), '[]'::jsonb));
end;
$$;

-- le tournoi (créé ou mis à jour : son tableau, son champion) et ses matchs (source « jeu (narrateur) »)
create or replace function public.gpt_atp_ecrire(code text, tournoi jsonb, matchs jsonb default '[]'::jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  nm int := 0;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  if tournoi->>'circuit' is distinct from 'ATP' then
    raise exception 'seulement l''ATP';
  end if;
  insert into public.base_tournois (id, circuit, annee, semaine, nom, categorie, surface, taille, champion, finaliste, score_finale, source, infos)
  values (tournoi->>'id', 'ATP', (tournoi->>'annee')::int, (tournoi->>'semaine')::int, tournoi->>'nom', tournoi->>'categorie', tournoi->>'surface',
          (tournoi->>'taille')::int, tournoi->>'champion', tournoi->>'finaliste', tournoi->>'score_finale', coalesce(tournoi->>'source', 'jeu (narrateur)'), coalesce(tournoi->'infos', '{}'::jsonb))
  on conflict (id) do update set taille = coalesce(excluded.taille, public.base_tournois.taille), champion = coalesce(excluded.champion, public.base_tournois.champion),
    finaliste = coalesce(excluded.finaliste, public.base_tournois.finaliste), score_finale = coalesce(excluded.score_finale, public.base_tournois.score_finale),
    infos = public.base_tournois.infos || excluded.infos;
  insert into public.base_matchs (id, tournoi_id, circuit, tour, ordre, date, joueur_a, joueur_b, vainqueur, score, source, doute, ref, stats)
  select x->>'id', tournoi->>'id', 'ATP', x->>'tour', (x->>'ordre')::int, (x->>'date')::date, x->>'joueur_a', x->>'joueur_b', x->>'vainqueur', x->>'score',
         'jeu (narrateur)', coalesce((x->>'doute')::boolean, false), x->>'ref', x->'stats'
  from jsonb_array_elements(matchs) x
  on conflict (id) do update set tour = excluded.tour, ordre = excluded.ordre, date = coalesce(excluded.date, public.base_matchs.date), joueur_a = excluded.joueur_a, joueur_b = excluded.joueur_b,
    vainqueur = coalesce(excluded.vainqueur, public.base_matchs.vainqueur), score = coalesce(excluded.score, public.base_matchs.score), doute = excluded.doute;
  get diagnostics nm = row_count;
  return jsonb_build_object('matchs', nm);
end;
$$;

revoke all on function public.gpt_atp_contexte(text, int) from public;
revoke all on function public.gpt_atp_ecrire(text, jsonb, jsonb) from public;
grant execute on function public.gpt_atp_contexte(text, int) to anon, authenticated;
grant execute on function public.gpt_atp_ecrire(text, jsonb, jsonb) to anon, authenticated;
