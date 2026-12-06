-- TE4 2.0 — étape 4 : les règles à la demande et la recherche dans les archives (outils regles et archives du serveur te4-mcp).
-- La recherche plein texte en français, sans tenir compte des accents ; les mots rares comptent plus que les mots fréquents.
-- Même code que le carnet (prive.cle). À lancer une fois dans Supabase › SQL Editor (après te4-phone.sql, te4-base.sql et te4-jour.sql). Aucun secret ici.

create schema if not exists extensions;
create extension if not exists unaccent with schema extensions;

do $$
begin
  if not exists (select 1 from pg_ts_config where cfgname = 'te4fr') then
    create text search configuration public.te4fr (copy = pg_catalog.french);
    alter text search configuration public.te4fr alter mapping for hword, hword_part, word with extensions.unaccent, french_stem;
  end if;
end $$;

create index if not exists base_archives_fts on public.base_archives using gin (to_tsvector('public.te4fr'::regconfig, titre || ' ' || texte));

drop function if exists public.gpt_regles(text, text, text, text[], text[], int);
drop function if exists public.gpt_regles(text, text[], text[], text[], int);
drop function if exists public.gpt_archives(text, text, text, date, date, int);

-- mots : les mots de la question (sans les mots vides) ; question : la question en minuscules, sans accents ;
-- les sujets reconnus dans la question (fiche « regles-sujets ») donnent un bonus aux fiches qui portent la même étiquette ;
-- types : les sortes de fiches (par défaut, toutes celles qui viennent des sources)
create or replace function public.gpt_regles(code text, mots text[], question text default '', types text[] default null, n int default 4)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  r jsonb;
  sujets text[];
  prenom text;
  q text := btrim(coalesce(question, ''));
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  -- « ma compagne » : les sources disent son prénom (fiche noms) ; le mot « compagne » seul ramènerait les fiches écrites sans nom
  select lower(f.data->>'partenaireCourt') into prenom from public.base_fiches f where f.id = 'noms';
  if prenom is not null and q ~ 'compagne' then
    mots := array(select distinct case when w ~ '^compagne' then prenom else w end from unnest(mots) w);
  end if;
  select coalesce(array_agg(distinct e.key), '{}') into sujets
  from public.base_fiches rf, jsonb_each(rf.data->'sujets') e, jsonb_array_elements_text(e.value) t
  where rf.id = 'regles-sujets' and (' ' || coalesce(question, '') || ' ') ~ ('[^a-z0-9]' || t || '[^a-z0-9]');
  with f as (
    select x.id, x.type, x.titre, x.texte, x.tags, x.data,
           to_tsvector('public.te4fr'::regconfig, x.titre || ' ' || coalesce(x.data->>'repere', '') || ' ' || x.texte) as v,
           to_tsvector('public.te4fr'::regconfig, x.titre || ' ' || coalesce(x.data->>'repere', '')) as vt
    from public.base_fiches x
    where x.type = any(coalesce(types, array['regle', 'personne', 'vie', 'sponsor', 'council', 'laver-cup', 'periode', 'calendrier', 'etat', 'journaliste', 'personnalite', 'monde']))
  ), m as (
    select distinct to_tsquery('public.te4fr'::regconfig, w) as tq
    from unnest(mots) w
    where w ~ '^[[:alnum:]]+$' and numnode(to_tsquery('public.te4fr'::regconfig, w)) > 0
  ), idf as (
    select m.tq, ln((select count(*) from f)::numeric / (1 + (select count(*) from f where f.v @@ m.tq))) + 0.2 as poids from m
  ), s as (
    select f.id, sum(case when f.v @@ idf.tq then idf.poids else 0 end) + 0.6 * sum(case when f.vt @@ idf.tq then idf.poids else 0 end) as sc
    from f cross join idf group by f.id
  ), c as (
    -- une question qui commence par un repère (« TENNIS ET MONDE § 3 », « MATCHS ET MÉDIAS § 3 ter ») : cette section d'abord
    select f.*, coalesce(s.sc, 0) + 0.25 * cardinality(array(select unnest(f.tags) intersect select unnest(sujets)))
           + case when q like '%§%' and q ~ ('^' || regexp_replace(lower(extensions.unaccent(split_part(coalesce(f.data->>'repere', ''), ' — ', 1))), '([.*+?^${}()|\[\]\\])', '\\\1', 'g') || '([^a-z0-9]|$)')
                  and coalesce(f.data->>'repere', '') like '%§%' then 5 else 0 end as score
    from f left join s on s.id = f.id
    where coalesce(s.sc, 0) > 0 or f.tags && sujets
       or (q like '%§%' and q ~ ('^' || regexp_replace(lower(extensions.unaccent(split_part(coalesce(f.data->>'repere', ''), ' — ', 1))), '([.*+?^${}()|\[\]\\])', '\\\1', 'g') || '([^a-z0-9]|$)')
           and coalesce(f.data->>'repere', '') like '%§%')
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'type', c.type, 'titre', c.titre, 'repere', c.data->>'repere', 'texte', c.texte,
                                               'score', round(c.score::numeric, 3)) order by c.score desc), '[]'::jsonb)
  into r
  from (select * from c order by score desc, length(texte) limit greatest(1, least(n, 12))) c;
  return r;
end;
$$;

-- la recherche dans les archives (les journées des archives SAISON) et dans les détails tirés des chats (fiches « detail »)
create or replace function public.gpt_archives(code text, mots text[], du date default null, au date default null, n int default 5)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  r jsonb;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  with tout as (
    select 'archive'::text as genre, x.id, x.titre, x.date_debut as d1, coalesce(x.date_fin, x.date_debut) as d2, x.texte,
           to_tsvector('public.te4fr'::regconfig, x.titre || ' ' || x.texte) as v
    from public.base_archives x
    union all
    select 'detail', f.id, f.titre, (f.data->>'date')::date, coalesce((f.data->>'au')::date, (f.data->>'date')::date), f.texte,
           to_tsvector('public.te4fr'::regconfig, f.titre || ' ' || f.texte)
    from public.base_fiches f where f.type = 'detail'
  ), m as (
    select distinct to_tsquery('public.te4fr'::regconfig, w) as tq
    from unnest(mots) w
    where w ~ '^[[:alnum:]]+$' and numnode(to_tsquery('public.te4fr'::regconfig, w)) > 0
  ), idf as (
    select m.tq, ln((select count(*) from tout)::numeric / (1 + (select count(*) from tout where tout.v @@ m.tq))) + 0.2 as poids from m
  ), s as (
    select t.genre, t.id, t.titre, t.d1, t.d2, t.texte,
           sum(case when t.v @@ idf.tq then idf.poids else 0 end) + case when t.genre = 'detail' then 0.1 else 0 end as score
    from tout t cross join idf
    where (du is null or t.d2 is null or t.d2 >= du) and (au is null or t.d1 is null or t.d1 <= au)
    group by t.genre, t.id, t.titre, t.d1, t.d2, t.texte
  ), q as (select to_tsquery('public.te4fr'::regconfig, coalesce(nullif(string_agg(tq::text, ' | '), ''), 'rien_du_tout')) as a from m)
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'genre', c.genre, 'titre', c.titre, 'du', c.d1, 'au', c.d2, 'longueur', length(c.texte),
           'extrait', ts_headline('public.te4fr'::regconfig, c.texte, (select a from q),
                                  'MaxFragments=3, MinWords=15, MaxWords=45, FragmentDelimiter=" … ", StartSel="", StopSel=""'))
         order by c.score desc), '[]'::jsonb)
  into r
  from (select * from s where score > 0.15 order by score desc, d1 desc nulls last limit greatest(1, least(n, 10))) c;
  return r;
end;
$$;

-- une ou plusieurs journées d'archive, détails ou fiches, en entier
create or replace function public.gpt_archive(code text, ids text[])
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  return coalesce((
    select jsonb_agg(x order by x->>'id') from (
      select jsonb_build_object('id', a.id, 'genre', 'archive', 'titre', a.titre, 'du', a.date_debut, 'au', a.date_fin, 'texte', a.texte) x
      from public.base_archives a where a.id = any(ids)
      union all
      select jsonb_build_object('id', f.id, 'genre', f.type, 'titre', f.titre, 'du', f.data->>'date', 'au', f.data->>'au', 'repere', f.data->>'repere', 'texte', f.texte)
      from public.base_fiches f where f.id = any(ids) and f.type not in ('ue', 'circuit', 'journee')
    ) s), '[]'::jsonb);
end;
$$;

revoke all on function public.gpt_regles(text, text[], text, text[], int) from public;
revoke all on function public.gpt_archives(text, text[], date, date, int) from public;
revoke all on function public.gpt_archive(text, text[]) from public;
grant execute on function public.gpt_regles(text, text[], text, text[], int) to anon, authenticated;
grant execute on function public.gpt_archives(text, text[], date, date, int) to anon, authenticated;
grant execute on function public.gpt_archive(text, text[]) to anon, authenticated;
