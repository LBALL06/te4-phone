-- TE4 1.2 (22 déc. 2026) — la mémoire de la carrière (les fiches de l'import « te4-1.2 »).
-- À lancer une fois dans l'éditeur SQL de Supabase (après te4-12.sql), APRÈS l'import des fiches. Aucun secret, aucun nom ici.
-- 1. gpt_memoire : le brief du matin lit les fiches de la 1.2 (atlas, guides, fils, déclarations, journalistes, face-à-face, défaites).
-- 2. gpt_regles : l'outil regles cherche aussi dans les déclarations publiques et les fils jamais fermés (le reste de la fonction ne change pas).
-- Pour revenir en arrière : relancer te4-regles.sql (gpt_regles d'avant) et « drop function public.gpt_memoire(text); ».

create or replace function public.gpt_memoire(code text)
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
  select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'type', f.type, 'titre', f.titre, 'texte', f.texte, 'tags', f.tags, 'data', f.data) order by f.id), '[]'::jsonb)
    into r
  from public.base_fiches f
  where f.type in ('declaration', 'fil')
     or f.id like 'atlas-%' or f.id like 'guide-%' or f.id like 'presse-%'
     or f.id in ('chiffres-face-a-face', 'chiffres-defaites');
  return r;
end;
$$;

-- (copie de te4-regles.sql, une seule ligne change : les types par défaut, avec 'declaration' et 'fil' à la fin)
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
    where x.type = any(coalesce(types, array['regle', 'personne', 'vie', 'sponsor', 'council', 'laver-cup', 'periode', 'calendrier', 'etat', 'journaliste', 'personnalite', 'monde', 'declaration', 'fil']))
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

revoke all on function public.gpt_memoire(text) from public;
revoke all on function public.gpt_regles(text, text[], text, text[], int) from public;
grant execute on function public.gpt_memoire(text) to anon, authenticated;
grant execute on function public.gpt_regles(text, text[], text, text[], int) to anon, authenticated;
