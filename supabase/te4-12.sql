-- TE4 1.2 (12 déc. 2026) — la cote du joueur dans son pays (cachée) et les débats qui le concernent.
-- À lancer une fois dans l'éditeur SQL de Supabase (après te4-11.sql). Aucun nom dans ce fichier : tout vient de la base.

-- Lire : l'heure de la partie, les fiches de la cote (l'état, le départ, la banque des débats, les noms),
-- ses matchs des 14 derniers jours (avec le tournoi et sa catégorie) et les semaines spéciales du calendrier autour du jour.
create or replace function public.gpt_cote_lire(code text, le date default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  jour date;
  joueur text;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  select (s.data->>'date')::date into jour from public.carnet s where s.collection = 'save' and s.id = 'state';
  jour := coalesce(le, jour, current_date);
  select f.data->>'joueur' into joueur from public.base_fiches f where f.type = 'noms' limit 1;
  return jsonb_build_object(
    'jour', jour,
    'fiches', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'type', f.type, 'titre', f.titre, 'data', f.data))
        from public.base_fiches f where f.type in ('cote', 'cote-depart', 'debats', 'noms')), '[]'::jsonb),
    'matchs', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'tour', m.tour, 'date', m.date, 'a', m.joueur_a, 'b', m.joueur_b,
          'vainqueur', m.vainqueur, 'score', m.score, 'tournoi', coalesce(t.nom, k.titre), 'categorie', coalesce(t.categorie, k.details->>'categorie')) order by m.date)
        from public.base_matchs m left join public.base_tournois t on t.id = m.tournoi_id left join public.base_calendrier k on k.id = m.tournoi_id
        where joueur is not null and m.date between jour - 14 and jour - 1 and m.vainqueur is not null
          and (m.joueur_a = joueur or m.joueur_b = joueur)), '[]'::jsonb),
    'semaines', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'du', c.date_debut, 'au', c.date_fin, 'titre', c.titre, 'categorie', c.details->>'categorie'))
        from public.base_calendrier c
        where c.type = 'tournoi' and upper(coalesce(c.details->>'categorie', '')) in ('COUPE DAVIS', 'EXHIBITION', 'JEUX OLYMPIQUES')
          and c.date_debut between jour - 3 and jour + 1), '[]'::jsonb));
end;
$$;

-- Écrire : seulement l'état de la cote (une fiche, toujours la même)
create or replace function public.gpt_cote_ecrire(code text, fiche jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  if fiche is null or fiche->>'type' <> 'cote' or coalesce(fiche->>'id', '') !~ '^cote-[a-z]+$' then
    raise exception 'fiche refusée' using errcode = '22023';
  end if;
  insert into public.base_fiches (id, type, titre, texte, tags, data, source)
  values (fiche->>'id', 'cote', coalesce(fiche->>'titre', 'La cote'), '', '{}', coalesce(fiche->'data', '{}'::jsonb), 'serveur')
  on conflict (id) do update set type = excluded.type, titre = excluded.titre, data = excluded.data, source = excluded.source, maj = now();
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.gpt_cote_lire(text, date) from public;
revoke all on function public.gpt_cote_ecrire(text, jsonb) from public;
grant execute on function public.gpt_cote_lire(text, date) to anon, authenticated;
grant execute on function public.gpt_cote_ecrire(text, jsonb) to anon, authenticated;
