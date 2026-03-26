-- ============================================================
-- IASO Website — Supabase Schema
-- Run this in the Supabase SQL Editor:
--   https://supabase.com/dashboard → your project → SQL Editor
-- ============================================================

-- Competitions table
-- Each contest is one row. Name is free-form (e.g. "Mars 2026", "Spécial rentrée").
-- is_active = true means voting is currently open for that competition.
-- Only one competition should be active at a time — enforced in the app.
create table public.competitions (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  is_active  boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.competitions enable row level security;

create policy "competitions_public_read"
  on public.competitions for select using (true);

create policy "competitions_auth_insert"
  on public.competitions for insert
  with check (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );

create policy "competitions_auth_update"
  on public.competitions for update
  using (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );

create policy "competitions_auth_delete"
  on public.competitions for delete
  using (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );


-- Profiles table
-- Auto-populated by trigger whenever a user signs in.
-- Gives the admin a list of known users to attribute memes to.
-- is_admin = true grants full write access across the app (set manually in the dashboard).
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text,
  display_name text,
  is_admin     boolean not null default false,
  is_approved  boolean not null default false
);

alter table public.profiles enable row level security;

create policy "profiles_public_read"
  on public.profiles for select using (true);

create policy "profiles_admin_update"
  on public.profiles for update
  using (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );

-- Auto-create/update profile on every sign-in
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      new.email
    )
  )
  on conflict (id) do update set
    email        = excluded.email,
    display_name = excluded.display_name;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- Memes table
-- Each meme optionally belongs to one competition. Uploaded by the admin only.
-- owner_name is the display name of the meme's creator (denormalized, set by admin).
create table public.memes (
  id             uuid primary key default gen_random_uuid(),
  competition_id uuid references public.competitions(id) on delete set null,
  owner_name     text,
  title          text,
  image_url      text not null,
  storage_path   text not null,
  vote_count     integer,
  created_at     timestamptz not null default now()
);

alter table public.memes enable row level security;

create policy "memes_public_read"
  on public.memes for select using (true);

create policy "memes_auth_insert"
  on public.memes for insert
  with check (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );

create policy "memes_auth_update"
  on public.memes for update
  using (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );

create policy "memes_auth_delete"
  on public.memes for delete
  using (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );


-- Votes table
-- Up to 3 votes per user per competition, but never the same meme twice.
-- The max-3 rule is enforced by a trigger below (Postgres can't express
-- COUNT-based limits as a plain CHECK constraint).
create table public.votes (
  id             uuid primary key default gen_random_uuid(),
  meme_id        uuid not null references public.memes(id) on delete cascade,
  user_id        uuid not null references auth.users(id) on delete cascade,
  competition_id uuid not null references public.competitions(id) on delete cascade,
  created_at     timestamptz not null default now(),
  -- Prevent voting for the same meme more than once
  constraint votes_unique_per_meme unique (user_id, meme_id)
);

alter table public.votes enable row level security;

create policy "votes_read_own"
  on public.votes for select using (auth.uid() = user_id);

create policy "votes_insert_own"
  on public.votes for insert
  with check (auth.uid() = user_id);

-- Trigger: reject the insert if the user already has 3 votes in this competition
create or replace function public.check_vote_limit()
returns trigger language plpgsql as $$
begin
  if (
    select count(*)
    from public.votes
    where user_id = new.user_id
      and competition_id = new.competition_id
  ) >= 3 then
    raise exception 'Vous avez déjà voté pour 3 mèmes dans cette compétition.';
  end if;
  return new;
end;
$$;

create trigger enforce_vote_limit
  before insert on public.votes
  for each row execute function public.check_vote_limit();

-- Trigger: keep memes.vote_count in sync with the votes table
create or replace function update_meme_vote_count()
returns trigger as $$
begin
  if TG_OP = 'INSERT' then
    update public.memes set vote_count = coalesce(vote_count, 0) + 1 where id = NEW.meme_id;
  elsif TG_OP = 'DELETE' then
    update public.memes set vote_count = greatest(coalesce(vote_count, 0) - 1, 0) where id = OLD.meme_id;
  end if;
  return null;
end;
$$ language plpgsql security definer;

create trigger votes_update_meme_count
  after insert or delete on public.votes
  for each row execute function update_meme_vote_count();


-- Winners table
-- Up to 3 winners per competition (places 1, 2, 3).
-- place is enforced to be 1, 2, or 3; each place is unique per competition.
create table public.winners (
  id             uuid primary key default gen_random_uuid(),
  meme_id        uuid not null references public.memes(id),
  competition_id uuid not null references public.competitions(id),
  place          smallint not null check (place in (1, 2, 3)),
  created_at     timestamptz not null default now(),
  constraint winners_one_per_place     unique (competition_id, place),
  constraint winners_one_meme_per_comp unique (competition_id, meme_id)
);

alter table public.winners enable row level security;

create policy "winners_public_read"
  on public.winners for select using (true);

create policy "winners_auth_insert"
  on public.winners for insert
  with check (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );

create policy "winners_auth_delete"
  on public.winners for delete
  using (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );


-- ============================================================
-- Storage
-- ============================================================
-- Go to Storage in your Supabase dashboard and create a bucket
-- named exactly:  memes
-- Set it to PUBLIC so images are accessible without auth.
--
-- Then add an upload policy in the SQL editor:
--
-- create policy "memes_storage_insert"
--   on storage.objects for insert
--   with check (
--     bucket_id = 'memes' and
--     exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
--   );
-- ============================================================
