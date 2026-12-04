-- TE4 2.0 : la grosse base (à lancer une fois dans Supabase › SQL Editor › New query › Run)
-- On peut le relancer sans risque : il ne casse rien de ce qui existe et ne touche pas au carnet.
set client_min_messages = warning;
-- Il faut que le script du carnet (te4-phone.sql) ait déjà été lancé (la règle « seul Lucas »).

-- 1. Les tiroirs
create table if not exists public.base_joueurs (
  id       text primary key,                 -- atp-jannik-sinner, wta-elena-rybakina
  circuit  text not null check (circuit in ('ATP', 'WTA')),
  nom      text not null,
  abrege   text,                             -- « J.Sinner », comme dans les tableaux du jeu
  pays     text,
  age      int,
  statut   text not null default 'actif',    -- actif, retraite, regen, vivier
  infos    jsonb not null default '{}'::jsonb,
  maj      timestamptz not null default now()
);

create table if not exists public.base_classements (
  circuit   text not null check (circuit in ('ATP', 'WTA')),
  type      text not null check (type in ('technique', 'race')),
  date      date not null,                   -- le lundi du classement
  joueur_id text not null,
  nom       text not null,
  rang      int  not null,
  points    int,
  source    text,
  primary key (circuit, type, date, joueur_id)
);
create index if not exists base_classements_rang on public.base_classements (circuit, type, date, rang);

create table if not exists public.base_tournois (
  id           text primary key,             -- atp-2025-ao, wta-2027-rome
  circuit      text not null,
  annee        int  not null,
  semaine      int,
  nom          text not null,
  categorie    text,                         -- Grand Chelem, Masters 1000, WTA 500…
  surface      text,
  taille       int,
  champion     text,
  finaliste    text,
  score_finale text,
  source       text,
  infos        jsonb not null default '{}'::jsonb
);
create index if not exists base_tournois_annee on public.base_tournois (circuit, annee, semaine);

create table if not exists public.base_matchs (
  id         text primary key,
  tournoi_id text not null,
  circuit    text not null,
  tour       text not null,                  -- Q1…, T1, T2, T3, T4, 8e, QF, SF, F, RR1…
  ordre      int,
  date       date,
  joueur_a   text not null,
  joueur_b   text not null,
  vainqueur  text not null,
  score      text,                           -- du point de vue du vainqueur
  source     text,                           -- jeu, capture, stats, simulation
  doute      boolean not null default false,
  ref        text,
  stats      jsonb
);
create index if not exists base_matchs_tournoi on public.base_matchs (tournoi_id, ordre);
create index if not exists base_matchs_a on public.base_matchs (joueur_a);
create index if not exists base_matchs_b on public.base_matchs (joueur_b);

create table if not exists public.base_fiches (
  id     text primary key,                   -- personne-julien-morel, lieu-villa, sponsor-nike…
  type   text not null,                      -- personne, lieu, sponsor, council, monde, regle, lucas, elena…
  titre  text not null,
  texte  text not null default '',
  tags   text[] not null default '{}',
  data   jsonb not null default '{}'::jsonb,
  source text,
  maj    timestamptz not null default now()
);
create index if not exists base_fiches_type on public.base_fiches (type);

create table if not exists public.base_archives (
  id         text primary key,               -- 2027-042
  saison     int  not null,
  ordre      int  not null,
  titre      text not null,
  date_debut date,
  date_fin   date,
  texte      text not null
);
create index if not exists base_archives_ordre on public.base_archives (saison, ordre);

create table if not exists public.base_calendrier (
  id         text primary key,
  date_debut date not null,
  date_fin   date,
  type       text not null,                  -- tournoi, perso, anniversaire, council, sport…
  titre      text not null,
  lieu       text,
  circuit    text,
  details    jsonb not null default '{}'::jsonb
);
create index if not exists base_calendrier_date on public.base_calendrier (date_debut);

create table if not exists public.base_comptes (
  id         text primary key,               -- ig-juldetp, x-atptour
  plateforme text not null,                  -- instagram, x
  handle     text not null,
  nom        text,
  type       text,                           -- joueur, club, media, celebrite, officiel, proche…
  suivi      boolean not null default false, -- Lucas le suit
  public     boolean not null default true,
  note       text,
  data       jsonb not null default '{}'::jsonb
);

-- le contenu du téléphone (contacts, groupes, messages, posts, mails…) : sorti de la page publique (étape 2a)
create table if not exists public.base_telephone (
  id   text primary key,                     -- contacts, msgs, ig, x, img…
  data jsonb not null,
  maj  timestamptz not null default now()
);

-- « À la une » d'ATP·WTA Live : les articles, montrés quand l'heure de la partie arrive (étape 2a)
create table if not exists public.base_actu (
  id      text primary key,
  quand   text not null,                     -- heure de la partie : « 2027-06-01 22:30 »
  type    text not null default 'info',      -- resultat, classement, avant, record, portrait, souvenir, citation, jeunes, info
  circuit text,
  titre   text not null,
  chapo   text,
  texte   text not null default '',
  tags    text[] not null default '{}',
  source  text,
  maj     timestamptz not null default now()
);
create index if not exists base_actu_quand on public.base_actu (quand);

-- les posts des autres (X, Instagram) et les tendances, montrés quand l'heure de la partie arrive (étape 2b)
create table if not exists public.base_posts (
  id         text primary key,
  plateforme text not null check (plateforme in ('x', 'ig', 'tendance')),
  quand      text not null,                  -- heure de la partie : « 2027-06-02 14:05 »
  compte     text not null,                  -- le pseudo, sans @
  nom        text,
  verifie    boolean not null default false,
  sujet      text,                           -- tennis, foot, nba, f1, rugby, hockey, actu, culture…
  type       text,                           -- actu, debat, souvenir, sondage, stat, blague, reaction, info
  texte      text not null default '',
  media      jsonb,                          -- X : vs, stat, video… ; Insta : collab, reel
  image      jsonb,                          -- Insta : une description de la photo, jamais une image inventée
  stats      jsonb not null default '{}'::jsonb, -- X : rep, rt, lk, vues ; Insta : lk, com ; tendance : posts
  reponses   jsonb not null default '[]'::jsonb, -- [[pseudo, texte, j'aime, profondeur]]
  tags       text[] not null default '{}',
  source     text,
  maj        timestamptz not null default now()
);
create index if not exists base_posts_quand on public.base_posts (plateforme, quand);

create table if not exists public.base_imports (
  id      bigserial primary key,
  quand   timestamptz not null default now(),
  fichier text,
  resume  jsonb not null default '{}'::jsonb
);

-- 2. Les règles d'accès : comme le carnet, seul ton compte lit et écrit
do $$
declare t text;
begin
  foreach t in array array['base_joueurs','base_classements','base_tournois','base_matchs','base_fiches',
                           'base_archives','base_calendrier','base_comptes','base_imports','base_telephone','base_actu','base_posts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "lucas lit" on public.%I', t);
    execute format('drop policy if exists "lucas ecrit" on public.%I', t);
    execute format('drop policy if exists "lucas modifie" on public.%I', t);
    execute format('drop policy if exists "lucas supprime" on public.%I', t);
    execute format('create policy "lucas lit" on public.%I for select to authenticated using ((select prive.est_lucas()))', t);
    execute format('create policy "lucas ecrit" on public.%I for insert to authenticated with check ((select prive.est_lucas()))', t);
    execute format('create policy "lucas modifie" on public.%I for update to authenticated using ((select prive.est_lucas())) with check ((select prive.est_lucas()))', t);
    execute format('create policy "lucas supprime" on public.%I for delete to authenticated using ((select prive.est_lucas()))', t);
  end loop;
end $$;
grant usage, select on sequence public.base_imports_id_seq to authenticated;

-- 3. Le résumé de la base (la page Données l'affiche)
create or replace function public.base_resume()
returns jsonb
language sql stable
set search_path = ''
as $$
  select jsonb_build_object(
    'joueurs',     (select count(*) from public.base_joueurs),
    'classements', (select count(*) from public.base_classements),
    'tournois',    (select count(*) from public.base_tournois),
    'matchs',      (select count(*) from public.base_matchs),
    'fiches',      (select count(*) from public.base_fiches),
    'archives',    (select count(*) from public.base_archives),
    'calendrier',  (select count(*) from public.base_calendrier),
    'comptes',     (select count(*) from public.base_comptes),
    'imports',     (select count(*) from public.base_imports)
  );
$$;
revoke all on function public.base_resume() from public, anon;
grant execute on function public.base_resume() to authenticated;

select 'La base est prête' as resultat;
