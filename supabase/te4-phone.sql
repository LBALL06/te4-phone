-- TE4 Phone : le carnet (à lancer une fois dans Supabase › SQL Editor › New query › Run)
-- On peut le relancer sans risque : il ne casse rien de ce qui existe.

-- 1. Le carnet : tout ce qui se passe sur le téléphone pendant la partie
create table if not exists public.carnet (
  collection text not null,
  id         text not null default replace(gen_random_uuid()::text, '-', ''),
  data       jsonb not null default '{}'::jsonb,
  de_lucas   boolean not null default true,   -- écrit depuis le téléphone
  lu         boolean not null default false,  -- déjà lu par le GPT
  cree       timestamptz not null default now(),
  maj        timestamptz not null default now(),
  primary key (collection, id)
);
create index if not exists carnet_a_lire on public.carnet (cree) where de_lucas and not lu;

-- 2. Le coin privé : le code du GPT et la règle « seul Lucas »
create schema if not exists prive;
create table if not exists prive.cle (valeur text primary key);
insert into prive.cle (valeur)
  select replace(gen_random_uuid()::text, '-', '')
  where not exists (select 1 from prive.cle);

-- Seul le premier compte créé dans Authentication (le tien) a accès au carnet
create or replace function prive.est_lucas()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select auth.uid() is not null
     and auth.uid() = (select u.id from auth.users u order by u.created_at limit 1);
$$;

revoke all on schema prive from public, anon, authenticated;
revoke all on all tables in schema prive from public, anon, authenticated;
grant usage on schema prive to authenticated;
revoke all on function prive.est_lucas() from public, anon;
grant execute on function prive.est_lucas() to authenticated;

-- 3. Les règles d'accès du carnet
alter table public.carnet enable row level security;
revoke all on public.carnet from anon;
grant select, insert, update, delete on public.carnet to authenticated;

drop policy if exists "lucas lit"      on public.carnet;
drop policy if exists "lucas ecrit"    on public.carnet;
drop policy if exists "lucas modifie"  on public.carnet;
drop policy if exists "lucas supprime" on public.carnet;
create policy "lucas lit"      on public.carnet for select to authenticated using ((select prive.est_lucas()));
create policy "lucas ecrit"    on public.carnet for insert to authenticated with check ((select prive.est_lucas()));
create policy "lucas modifie"  on public.carnet for update to authenticated using ((select prive.est_lucas())) with check ((select prive.est_lucas()));
create policy "lucas supprime" on public.carnet for delete to authenticated using ((select prive.est_lucas()));

-- 4. Le temps réel : le téléphone reçoit les nouveautés sans recharger
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'carnet'
  ) then
    alter publication supabase_realtime add table public.carnet;
  end if;
end $$;

-- 5. Ce que le GPT a le droit de faire (avec le code, rien d'autre)

-- Lire : l'heure de la partie et tout ce que Lucas a fait sur le téléphone depuis la dernière lecture
create or replace function public.gpt_lire(code text)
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
  with nouveaux as (
    update public.carnet c set lu = true
    where c.de_lucas and not c.lu
      and c.collection in ('msgs', 'posts', 'tweets', 'comments', 'mails', 'events')
    returning c.collection, c.id, c.data, c.cree
  )
  select jsonb_build_object(
    'heure_partie', (select s.data from public.carnet s where s.collection = 'save' and s.id = 'state'),
    'nouveaux', coalesce(
      (select jsonb_agg(jsonb_build_object('type', n.collection, 'id', n.id) || n.data order by n.cree) from nouveaux n),
      '[]'::jsonb)
  ) into r;
  return r;
end;
$$;

-- Relire une conversation (les derniers messages écrits dans le carnet)
create or replace function public.gpt_conversation(code text, conv text, nombre int default 30)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from prive.cle k where k.valeur = code) then
    raise exception 'code faux' using errcode = '28000';
  end if;
  return coalesce((
    select jsonb_agg(x.data order by x.cree)
    from (
      select c.data, c.cree from public.carnet c
      where c.collection = 'msgs' and c.data->>'conv' = conv
      order by c.cree desc
      limit least(greatest(nombre, 1), 200)
    ) x
  ), '[]'::jsonb);
end;
$$;

-- Écrire : les réponses, mails, posts… et avancer l'heure de la partie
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
    select e->>'type', (e - 'type') || jsonb_build_object('c', t), false, true
    from jsonb_array_elements(elements) e
    where jsonb_typeof(e) = 'object'
      and e->>'type' ~ '^[a-z_]{2,20}$'
      and e->>'type' not in ('save', 'notes', 'photos');
    get diagnostics n = row_count;
  end if;
  return jsonb_build_object('ecrits', n, 'heure_partie', (select s.data from public.carnet s where s.collection = 'save' and s.id = 'state'));
end;
$$;

revoke all on function public.gpt_lire(text) from public;
revoke all on function public.gpt_conversation(text, text, int) from public;
revoke all on function public.gpt_ecrire(text, jsonb, jsonb) from public;
grant execute on function public.gpt_lire(text) to anon, authenticated;
grant execute on function public.gpt_conversation(text, text, int) to anon, authenticated;
grant execute on function public.gpt_ecrire(text, jsonb, jsonb) to anon, authenticated;

-- 6. Le dossier de tes photos et vidéos (50 Mo par fichier)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('medias', 'medias', true, 52428800, array['image/*', 'video/*'])
on conflict (id) do nothing;

drop policy if exists "te4 medias lit"      on storage.objects;
drop policy if exists "te4 medias envoie"   on storage.objects;
drop policy if exists "te4 medias supprime" on storage.objects;
create policy "te4 medias lit"      on storage.objects for select to authenticated using (bucket_id = 'medias' and (select prive.est_lucas()));
create policy "te4 medias envoie"   on storage.objects for insert to authenticated with check (bucket_id = 'medias' and (select prive.est_lucas()));
create policy "te4 medias supprime" on storage.objects for delete to authenticated using (bucket_id = 'medias' and (select prive.est_lucas()));

-- 7. L'heure de départ de la partie (mardi 1er juin 2027, 23h50, Paris)
insert into public.carnet (collection, id, data, de_lucas, lu)
values ('save', 'state', '{"date": "2027-06-01", "heure": "23:50", "lieu": "Paris"}'::jsonb, false, true)
on conflict (collection, id) do nothing;

-- 8. Le code du GPT : il s'affiche en bas. Garde-le pour toi (il servira à l'étape 5).
select valeur as code_gpt from prive.cle;
