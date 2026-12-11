-- TE4 2.1 — « le monde qui réagit » : ce que le serveur lit et écrit pour faire réagir le monde tout seul (posts, réponses,
-- tendances, articles, Instagram), à l'heure de la partie. À lancer une fois dans Supabase (SQL Editor), après te4-base.sql,
-- te4-jour.sql et te4-phone.sql. Rien d'autre ne change : le téléphone lit déjà base_posts et base_actu.

-- Ce que le serveur lit : l'heure de la partie, l'ordre de jeu et les résultats du jour (fiches), les matchs finis de la fenêtre,
-- les joueurs et leur rang, les face-à-face, la banque de phrases et les comptes (fiches privées), sa mémoire (monde-etat),
-- les posts qu'il a déjà écrits, ce que Lucas a fait sur son téléphone.
create or replace function public.gpt_monde_contexte(code text, du date, au date)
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
  select max(c.date) into dw from public.base_classements c where c.circuit = 'WTA' and c.type = 'technique' and c.date <= au;
  select max(c.date) into da from public.base_classements c where c.circuit = 'ATP' and c.type = 'technique' and c.date <= au;
  with m as (
    select x.*, coalesce(t.nom, k.titre) as tournoi_nom, coalesce(t.categorie, k.details->>'categorie') as categorie,
           coalesce(t.surface, k.details->>'surface') as surface, t.annee, t.taille
    from public.base_matchs x left join public.base_tournois t on t.id = x.tournoi_id left join public.base_calendrier k on k.id = x.tournoi_id
    where x.date between du and au and x.vainqueur is not null
  ), noms as (
    select joueur_a as nom from m union select joueur_b from m
    union select g->>'a' from public.base_fiches f, jsonb_array_elements(coalesce(f.data->'matchs', '[]'::jsonb)) g
      where f.type in ('odj', 'resultats-jour') and (f.data->>'date') between du::text and au::text
    union select g->>'b' from public.base_fiches f, jsonb_array_elements(coalesce(f.data->'matchs', '[]'::jsonb)) g
      where f.type in ('odj', 'resultats-jour') and (f.data->>'date') between du::text and au::text
  )
  select jsonb_build_object(
    'du', du, 'au', au,
    'etat', (select s.data from public.carnet s where s.collection = 'save' and s.id = 'state'),
    'fiches', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'type', f.type, 'titre', f.titre, 'data', f.data))
        from public.base_fiches f
        where (f.type in ('odj', 'resultats-jour') and (f.data->>'date') between du::text and au::text)
           or (f.type = 'odj' and (f.data->>'date') = (au + 1)::text)
           or f.type in ('monde-banque', 'monde-comptes', 'monde-etat', 'noms', 'abonnes', 'createurs', 'le-fil', 'monde-reglages')
           -- 1.1 : la journée d'aujourd'hui (les déclas du brief) pour l'outil reseaux
           or (f.type = 'journee' and f.id = 'journee-' || au::text)), '[]'::jsonb),
    -- 1.1 : les groupes WhatsApp et leurs membres, les contacts (qui répond dans un groupe), les messages des autres dans les groupes
    'groupes', (select t.data from public.base_telephone t where t.id = 'groups'),
    'igConvs', coalesce((select jsonb_object_agg(x->>'id', x->>'u') from public.base_telephone t,
        jsonb_array_elements(coalesce(t.data->'dm'->'invitations', '[]'::jsonb) || coalesce(t.data->'dm'->'principal', '[]'::jsonb)) x
        where t.id = 'ig' and x->>'id' is not null and x->>'u' is not null), '{}'::jsonb),
    'contacts', coalesce((select jsonb_agg(jsonb_build_object('id', c->>'id', 'nom', c->>'nom', 'full', c->>'full', 'lang', c->>'lang', 'cat', c->>'cat'))
        from public.base_telephone t, jsonb_array_elements(t.data) c where t.id = 'contacts'), '[]'::jsonb),
    'groupeMsgs', coalesce((select jsonb_agg(jsonb_build_object('type', c.collection, 'id', c.id) || c.data order by c.cree)
        from public.carnet c where c.collection = 'msgs' and not c.de_lucas
          and (coalesce(c.data->>'conv', '') like 'g\_%' or exists (select 1 from public.base_telephone t, jsonb_array_elements(t.data) g
                 where t.id = 'groups' and lower(g->>'nom') = lower(c.data->>'conv')))
          and coalesce(c.data->>'date', '') >= (du - 4)::text), '[]'::jsonb),
    'persosContacts', coalesce((select jsonb_agg(jsonb_build_object('nom', split_part(f.titre, ' — ', 1), 'texte', left(f.texte, 300)))
        from public.base_fiches f where f.type = 'personnalite' and split_part(f.titre, ' — ', 1) in
          (select c->>'full' from public.base_telephone t, jsonb_array_elements(t.data) c where t.id = 'contacts')), '[]'::jsonb),
    'matchs', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'tournoi_id', m.tournoi_id, 'circuit', m.circuit, 'tour', m.tour, 'date', m.date,
        'a', m.joueur_a, 'b', m.joueur_b, 'vainqueur', m.vainqueur, 'score', m.score, 'stats', m.stats, 'source', m.source,
        'tournoi', m.tournoi_nom, 'categorie', m.categorie, 'surface', m.surface, 'taille', m.taille)) from m), '[]'::jsonb),
    'joueurs', coalesce((select jsonb_agg(jsonb_build_object('nom', j.nom, 'circuit', j.circuit, 'pays', j.pays, 'age', j.age))
        from public.base_joueurs j where j.nom in (select nom from noms)), '[]'::jsonb),
    'rangs', coalesce((select jsonb_agg(jsonb_build_object('nom', c.nom, 'circuit', c.circuit, 'rang', c.rang))
        from public.base_classements c where c.type = 'technique' and c.nom in (select nom from noms)
          and ((c.circuit = 'WTA' and c.date = dw) or (c.circuit = 'ATP' and c.date = da))), '[]'::jsonb),
    -- les face-à-face des matchs de la fenêtre (avant la fenêtre, plus ceux de la fenêtre) et le parcours dans le tournoi
    'h2h', coalesce((select jsonb_agg(jsonb_build_object('a', p.a, 'b', p.b, 'va', p.va, 'vb', p.vb)) from (
        select m.joueur_a as a, m.joueur_b as b,
               count(*) filter (where h.vainqueur = m.joueur_a) as va, count(*) filter (where h.vainqueur = m.joueur_b) as vb
        from m join public.base_matchs h on ((h.joueur_a = m.joueur_a and h.joueur_b = m.joueur_b) or (h.joueur_a = m.joueur_b and h.joueur_b = m.joueur_a))
          and h.vainqueur is not null and (h.date is null or h.date <= m.date)
        group by m.joueur_a, m.joueur_b) p), '[]'::jsonb),
    'parcours', coalesce((select jsonb_agg(jsonb_build_object('tournoi_id', p.tournoi_id, 'tour', p.tour, 'date', p.date, 'vainqueur', p.vainqueur, 'a', p.joueur_a, 'b', p.joueur_b, 'score', p.score))
        from public.base_matchs p where p.tournoi_id in (select distinct tournoi_id from m) and p.vainqueur is not null and p.date <= au), '[]'::jsonb),
    -- les joueurs proches de Lucas (il les aime bien en retour : « lui » au moins 68) et leur compte Instagram
    'proches', coalesce((select jsonb_agg(jsonb_build_object('nom', f.data->>'nom', 'lui', (f.data->>'lui')::int, 'handle', c.handle))
        from public.base_fiches f left join public.base_comptes c on c.nom = f.data->>'nom' and c.plateforme = 'instagram' and c.type in ('tennis', 'sport', 'joueur')
        where f.type = 'relation' and coalesce((f.data->>'lui')::int, 0) >= 68), '[]'::jsonb),
    -- le haut des deux derniers classements du lundi, ATP et WTA (pour les posts du classement)
    'classements', coalesce((select jsonb_agg(jsonb_build_object('circuit', c.circuit, 'date', c.date, 'rang', c.rang, 'nom', c.nom, 'points', c.points) order by c.circuit, c.date, c.rang)
        from public.base_classements c
        where c.type = 'technique' and c.rang <= 20 and c.date in (
          select distinct d.date from public.base_classements d where d.circuit = c.circuit and d.type = 'technique' and d.date <= au order by d.date desc limit 2)), '[]'::jsonb),
    'posts', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'quand', p.quand, 'plateforme', p.plateforme, 'sujet', p.sujet, 'source', p.source,
        'texte', case when p.plateforme = 'tendance' then p.texte end))
        from public.base_posts p where p.quand >= (du - 7)::text and p.quand <= (au + 1)::text || ' 23:59'), '[]'::jsonb),
    'carnet', coalesce((select jsonb_agg(jsonb_build_object('type', c.collection, 'id', c.id) || c.data order by c.cree)
        from public.carnet c where c.de_lucas and c.collection in ('posts', 'tweets', 'msgs', 'comments')
          and coalesce(c.data->>'date', '') >= (du - 6)::text), '[]'::jsonb)
  ) into r;
  return r;
end;
$$;

-- Ce que le serveur écrit, en une fois (tout ou rien) : les posts (base_posts, source « monde-auto »), les articles (base_actu),
-- sa mémoire (fiche monde-etat) et ce qui va dans le téléphone de Lucas (commentaires sur ses posts, demandes en DM, réponses
-- de fans : carnet, déjà lus pour le narrateur). Un id déjà écrit ne s'écrit pas deux fois.
create or replace function public.gpt_monde_ecrire(code text, posts jsonb default '[]'::jsonb, actu jsonb default '[]'::jsonb,
  fiches jsonb default '[]'::jsonb, elements jsonb default '[]'::jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  np int := 0; na int := 0; nf int := 0; ne int := 0;
  t bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  insert into public.base_posts (id, plateforme, quand, compte, nom, verifie, sujet, type, texte, media, image, stats, reponses, tags, source)
  select x->>'id', x->>'plateforme', x->>'quand', x->>'compte', x->>'nom', coalesce((x->>'verifie')::boolean, false), x->>'sujet', x->>'type',
         coalesce(x->>'texte', ''), x->'media', x->'image', coalesce(x->'stats', '{}'::jsonb), coalesce(x->'reponses', '[]'::jsonb),
         coalesce((select array_agg(v) from jsonb_array_elements_text(coalesce(x->'tags', '[]'::jsonb)) v), '{}'), 'monde-auto'
  from jsonb_array_elements(posts) x
  where x->>'plateforme' in ('x', 'ig', 'tendance')
  on conflict (id) do nothing;
  get diagnostics np = row_count;
  insert into public.base_actu (id, quand, type, circuit, titre, chapo, texte, tags, source)
  select x->>'id', x->>'quand', coalesce(x->>'type', 'resultat'), x->>'circuit', x->>'titre', x->>'chapo', coalesce(x->>'texte', ''),
         coalesce((select array_agg(v) from jsonb_array_elements_text(coalesce(x->'tags', '[]'::jsonb)) v), '{}'), 'monde-auto'
  from jsonb_array_elements(actu) x
  on conflict (id) do nothing;
  get diagnostics na = row_count;
  insert into public.base_fiches (id, type, titre, texte, tags, data, source)
  select x->>'id', x->>'type', coalesce(x->>'titre', x->>'id'), '', '{}', coalesce(x->'data', '{}'::jsonb), 'serveur'
  from jsonb_array_elements(fiches) x
  where x->>'type' = 'monde-etat'
  on conflict (id) do update set data = excluded.data, source = excluded.source, maj = now();
  get diagnostics nf = row_count;
  insert into public.carnet (collection, id, data, de_lucas, lu)
  select e->>'type', e->>'id', (e - 'type' - 'id') || jsonb_build_object('c', t), false, true
  from jsonb_array_elements(elements) e
  where jsonb_typeof(e) = 'object' and e->>'type' in ('monde', 'msgs') and coalesce(e->>'id', '') ~ '^monde-[a-z0-9-]{4,80}$'
  on conflict (collection, id) do nothing;
  get diagnostics ne = row_count;
  return jsonb_build_object('posts', np, 'actu', na, 'fiches', nf, 'carnet', ne);
end;
$$;

revoke all on function public.gpt_monde_contexte(text, date, date) from public;
revoke all on function public.gpt_monde_ecrire(text, jsonb, jsonb, jsonb, jsonb) from public;
grant execute on function public.gpt_monde_contexte(text, date, date) to anon, authenticated;
grant execute on function public.gpt_monde_ecrire(text, jsonb, jsonb, jsonb, jsonb) to anon, authenticated;
