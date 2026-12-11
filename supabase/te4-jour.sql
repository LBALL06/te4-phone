-- TE4 2.0 — étape 3 : le brief du matin (outil nouvelleJournee du serveur te4-mcp).
-- Trois fonctions, avec le même code que le carnet (prive.cle) : lire le contexte d'un jour, lire des matchs, enregistrer la journée.
-- À lancer une fois dans Supabase › SQL Editor (après te4-phone.sql et te4-base.sql). Aucun secret ici.

-- depuis : le premier jour à rattraper (la WTA du serveur, quand des jours ont été sautés) : le calendrier et les tableaux remontent jusque-là
drop function if exists public.gpt_jour_contexte(text, date);
create or replace function public.gpt_jour_contexte(code text, jour date, depuis date default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  r jsonb;
  dw date; da date;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  select max(c.date) into dw from public.base_classements c where c.circuit = 'WTA' and c.type = 'technique' and c.date <= jour;
  select max(c.date) into da from public.base_classements c where c.circuit = 'ATP' and c.type = 'technique' and c.date <= jour;
  select jsonb_build_object(
    'jour', jour,
    'dateWTA', dw,
    'dateATP', da,
    'etat', (select s.data from public.carnet s where s.collection = 'save' and s.id = 'state'),
    'fiches', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'type', f.type, 'titre', f.titre, 'texte', f.texte, 'tags', f.tags, 'data', f.data))
        from public.base_fiches f
        where f.type in ('ue', 'circuit', 'arelire', 'journaliste', 'entourage', 'cercles', 'programme', 'meteo-canon', 'noms', 'a-faire-te4', 'reglages-jour', 'wta-surfaces', 'wta-etat', 'wta-vivier', 'wta-regens-banque', 'wta-potentiels', 'reglages-regles', 'relation', 'relation-autres', 'relations-note', 'sujets', 'technique', 'dossier')
           or (f.type = 'tableau' and coalesce(f.data->>'au', '9999') >= (least(jour, coalesce(depuis, jour)) - 2)::text)
           or (f.type = 'journee' and f.id >= 'journee-' || (jour - 400)::text and f.id < 'journee-' || jour::text)
           or (f.type = 'journee' and f.id = 'journee-' || jour::text)
           or (f.type = 'odj' and (f.data->>'date') in (jour::text, (jour + 1)::text))
           or (f.type = 'resultats-jour' and (f.data->>'date') >= (least(jour, coalesce(depuis, jour)) - 1)::text and (f.data->>'date') <= jour::text)), '[]'::jsonb),
    -- 1.1 (11 déc. 2026) : les résultats écrits à part des tableaux en cours (fiches resultats-jour et matchs WTA de la base), en bref :
    -- le serveur remet dans le tableau ce qui y manque (un import l'avait remis à un état ancien)
    'resultatsTableaux', coalesce((select jsonb_agg(z.x) from (
        select jsonb_build_object('tournoi', f.data->>'tournoi', 'date', f.data->>'date', 'cle', m->>'cle', 'a', m->>'a', 'b', m->>'b',
               'vainqueur', m->>'vainqueur', 'score', m->>'score', 'ref', m->>'ref', 'fin', m->>'fin',
               'secours', coalesce((m->>'secours')::boolean, false), 'source', coalesce(m->>'source', 'resultats')) as x
          from public.base_fiches f cross join lateral jsonb_array_elements(coalesce(f.data->'matchs', '[]'::jsonb)) m
          where f.type = 'resultats-jour' and m->>'vainqueur' is not null and m->>'cle' is not null
            and exists (select 1 from public.base_fiches t where t.type = 'tableau' and t.id = 'tableau-' || (f.data->>'tournoi')
                          and coalesce(t.data->>'au', '9999') >= (least(jour, coalesce(depuis, jour)) - 2)::text)
        union all
        select jsonb_build_object('tournoi', m.tournoi_id, 'date', m.date, 'cle', substr(m.id, length(m.tournoi_id) + 2), 'a', m.joueur_a, 'b', m.joueur_b,
               'vainqueur', m.vainqueur, 'score', m.score, 'ref', m.ref, 'secours', false, 'source', 'base')
          from public.base_matchs m
          where m.circuit = 'WTA' and m.vainqueur is not null and m.id like m.tournoi_id || '-%'
            and exists (select 1 from public.base_fiches t where t.type = 'tableau' and t.id = 'tableau-' || m.tournoi_id
                          and coalesce(t.data->>'au', '9999') >= (least(jour, coalesce(depuis, jour)) - 2)::text)) z), '[]'::jsonb),
    'calendrier', coalesce((select jsonb_agg(to_jsonb(c)) from public.base_calendrier c
        where c.date_debut <= jour + 1 and coalesce(c.date_fin, c.date_debut) >= least(jour, coalesce(depuis, jour)) - 1), '[]'::jsonb),
    'tournois', coalesce((select jsonb_agg(to_jsonb(t)) from public.base_tournois t where t.annee = extract(year from jour)::int), '[]'::jsonb),
    'classementWTA', coalesce((select jsonb_agg(jsonb_build_object('nom', c.nom, 'rang', c.rang, 'points', c.points, 'age', j.age, 'pays', j.pays) order by c.rang)
        from public.base_classements c left join public.base_joueurs j on j.id = c.joueur_id
        where c.circuit = 'WTA' and c.type = 'technique' and c.date = dw), '[]'::jsonb),
    'classementATP', coalesce((select jsonb_agg(jsonb_build_object('nom', c.nom, 'rang', c.rang, 'points', c.points, 'age', j.age, 'pays', j.pays) order by c.rang)
        from public.base_classements c left join public.base_joueurs j on j.id = c.joueur_id
        where c.circuit = 'ATP' and c.type = 'technique' and c.date = da and c.rang <= 300), '[]'::jsonb),
    -- la note « Relations » du téléphone, telle qu'elle est (l'utilisateur peut y changer ses chiffres)
    'noteRelations', (select n.data from public.carnet n where n.collection = 'notes' and n.id = 'relations'),
    -- les noms qui ont une fiche de personnalité (une joueuse qui entre dans le top 75 sans fiche : Claude l'écrit)
    'personnalites', coalesce((select jsonb_agg(split_part(f.titre, ' — ', 1)) from public.base_fiches f where f.type = 'personnalite'), '[]'::jsonb),
    -- leur personnalité (pour « À croiser » : comment la personne est, sans aller chercher)
    'persos', coalesce((select jsonb_agg(jsonb_build_object('nom', split_part(f.titre, ' — ', 1), 'texte', left(f.texte, 400))) from public.base_fiches f where f.type = 'personnalite'), '[]'::jsonb),
    -- 1.1 : les matchs d'hier, partout (qui a parlé après son match : les déclas du brief)
    'matchsHier', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'circuit', m.circuit, 'tour', m.tour, 'date', m.date, 'a', m.joueur_a, 'b', m.joueur_b,
          'vainqueur', m.vainqueur, 'score', m.score, 'tournoi', coalesce(t.nom, k.titre), 'categorie', coalesce(t.categorie, k.details->>'categorie')))
        from public.base_matchs m left join public.base_tournois t on t.id = m.tournoi_id left join public.base_calendrier k on k.id = m.tournoi_id
        where m.date = jour - 1 and m.vainqueur is not null), '[]'::jsonb),
    'actu', coalesce((select jsonb_agg(jsonb_build_object('quand', a.quand, 'titre', a.titre) order by a.quand)
        from public.base_actu a where a.quand like jour::text || '%'), '[]'::jsonb)
  ) into r;
  return r;
end;
$$;

create or replace function public.gpt_jour_matchs(code text, tournois text[])
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  return coalesce((select jsonb_agg(to_jsonb(m) order by m.tournoi_id, m.ordre) from public.base_matchs m where m.tournoi_id = any(tournois)), '[]'::jsonb);
end;
$$;

-- fiches : [{id, type, titre, texte, tags, data}] ; matchs : lignes de base_matchs ; actu : lignes de base_actu ; meteo : « 24 °C · Ensoleillé »
create or replace function public.gpt_jour_ecrire(code text, jour date, fiches jsonb default '[]'::jsonb, matchs jsonb default '[]'::jsonb, actu jsonb default '[]'::jsonb, meteo text default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  nf int := 0; nm int := 0; na int := 0;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  insert into public.base_fiches (id, type, titre, texte, tags, data, source)
  select x->>'id', x->>'type', coalesce(x->>'titre', x->>'id'), coalesce(x->>'texte', ''),
         coalesce((select array_agg(t) from jsonb_array_elements_text(coalesce(x->'tags', '[]'::jsonb)) t), '{}'), coalesce(x->'data', '{}'::jsonb), 'serveur'
  from jsonb_array_elements(fiches) x
  on conflict (id) do update set type = excluded.type, titre = excluded.titre, texte = excluded.texte, tags = excluded.tags, data = excluded.data, source = excluded.source, maj = now();
  get diagnostics nf = row_count;
  insert into public.base_matchs (id, tournoi_id, circuit, tour, ordre, date, joueur_a, joueur_b, vainqueur, score, source, doute, ref, stats)
  select x->>'id', x->>'tournoi_id', x->>'circuit', x->>'tour', (x->>'ordre')::int, (x->>'date')::date, x->>'joueur_a', x->>'joueur_b', x->>'vainqueur', x->>'score', 'simulation', false, x->>'ref', x->'stats'
  from jsonb_array_elements(matchs) x
  on conflict (id) do update set vainqueur = excluded.vainqueur, score = excluded.score, date = excluded.date, ref = excluded.ref, stats = excluded.stats;
  get diagnostics nm = row_count;
  insert into public.base_actu (id, quand, type, circuit, titre, chapo, texte, tags, source)
  select x->>'id', x->>'quand', coalesce(x->>'type', 'info'), x->>'circuit', x->>'titre', x->>'chapo', coalesce(x->>'texte', ''),
         coalesce((select array_agg(t) from jsonb_array_elements_text(coalesce(x->'tags', '[]'::jsonb)) t), '{}'), 'serveur'
  from jsonb_array_elements(actu) x
  on conflict (id) do nothing;
  get diagnostics na = row_count;
  if meteo is not null then
    update public.carnet set data = data || jsonb_build_object('meteo', meteo) where collection = 'save' and id = 'state';
  end if;
  return jsonb_build_object('fiches', nf, 'matchs', nm, 'actu', na);
end;
$$;

revoke all on function public.gpt_jour_contexte(text, date, date) from public;
revoke all on function public.gpt_jour_matchs(text, text[]) from public;
revoke all on function public.gpt_jour_ecrire(text, date, jsonb, jsonb, jsonb, text) from public;
grant execute on function public.gpt_jour_contexte(text, date, date) to anon, authenticated;
grant execute on function public.gpt_jour_matchs(text, text[]) to anon, authenticated;
grant execute on function public.gpt_jour_ecrire(text, date, jsonb, jsonb, jsonb, text) to anon, authenticated;

-- l'outil classement (6 déc. 2026) : le dernier classement publié à la date de la partie (ATP du jeu, WTA du serveur), technique ou Race
drop function if exists public.gpt_classement(text, text, text);
create or replace function public.gpt_classement(code text, circuit text default 'ATP', sorte text default 'technique', le date default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  jour date;
  d date;
  dp date;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  select coalesce((s.data->>'date')::date, current_date) into jour from public.carnet s where s.collection = 'save' and s.id = 'state';
  jour := coalesce(jour, current_date);
  -- le classement en vigueur au jour de la partie (ou à la date demandée)
  select max(c.date) into d from public.base_classements c where c.circuit = gpt_classement.circuit and c.type = sorte and c.date <= coalesce(le, jour);
  select max(c.date) into dp from public.base_classements c where c.circuit = gpt_classement.circuit and c.type = sorte and c.date < d;
  return jsonb_build_object('jour', jour, 'date', d, 'avant', dp,
    'lignes', coalesce((select jsonb_agg(jsonb_build_object('rang', c.rang, 'nom', c.nom, 'points', c.points, 'pays', j.pays, 'age', j.age,
        'avant', (select p.rang from public.base_classements p where p.circuit = c.circuit and p.type = c.type and p.date = dp and p.nom = c.nom limit 1)) order by c.rang)
      from public.base_classements c left join public.base_joueurs j on j.id = c.joueur_id
      where c.circuit = gpt_classement.circuit and c.type = sorte and c.date = d), '[]'::jsonb));
end;
$$;
revoke all on function public.gpt_classement(text, text, text, date) from public;
grant execute on function public.gpt_classement(text, text, text, date) to anon, authenticated;

-- Les résultats WTA du jour pour le narrateur (relecture du 6 déc. 2026) : lireCarnet les donne une fois finis, à l'heure de la partie.
-- Renvoie les résultats de la veille et du jour, et le repère de la dernière lecture ; puis avance le repère (carnet, collection serveur).
create or replace function public.gpt_wta_du_jour(code text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  st jsonb;
  avant jsonb;
  jour date;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  select s.data into st from public.carnet s where s.collection = 'save' and s.id = 'state';
  jour := coalesce((st->>'date')::date, current_date);
  select s.data into avant from public.carnet s where s.collection = 'serveur' and s.id = 'wta-lu';
  insert into public.carnet (collection, id, data, de_lucas, lu)
  values ('serveur', 'wta-lu', jsonb_build_object('date', st->>'date', 'heure', st->>'heure'), false, true)
  on conflict (collection, id) do update set data = excluded.data, maj = now();
  return jsonb_build_object('etat', st, 'avant', avant,
    'fiches', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'titre', f.titre, 'date', f.data->>'date',
        'matchs', (select coalesce(jsonb_agg(jsonb_build_object('a', m->>'a', 'b', m->>'b', 'vainqueur', m->>'vainqueur', 'score', m->>'score',
            'tour', m->>'tour', 'fin', m->>'fin', 'compagne', m->'compagne', 'secours', m->'secours', 'attente', m->'attente', 'abandon', m->'abandon')), '[]'::jsonb)
          from jsonb_array_elements(coalesce(f.data->'matchs', '[]'::jsonb)) m)))
      from public.base_fiches f
      where f.type = 'resultats-jour' and f.data->>'circuit' = 'WTA'
        and (f.data->>'date')::date between jour - 1 and jour), '[]'::jsonb));
end;
$$;
revoke all on function public.gpt_wta_du_jour(text) from public;
grant execute on function public.gpt_wta_du_jour(text) to anon, authenticated;
