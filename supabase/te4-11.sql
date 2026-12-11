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
