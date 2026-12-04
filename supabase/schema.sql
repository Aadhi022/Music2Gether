-- Groic / Music2Gather Supabase schema
-- Run this in Supabase SQL Editor (New query), then click Run.

create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  emoji text default '🎧',
  color text,
  created_at timestamptz default now()
);

create table public.rooms (
  id text primary key,
  name text not null,
  description text default '',
  host_id uuid references public.profiles(id) on delete cascade,
  genres text[] default '{}',
  capacity int default 10,
  track_id text,
  is_playing boolean default false,
  position int default 0,
  playing_updated_at timestamptz default now(),
  admin_only boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table public.room_members (
  room_id text references public.rooms(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  is_host boolean default false,
  joined_at timestamptz default now(),
  primary key (room_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id text references public.rooms(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz default now()
);

create table public.queue_items (
  id uuid primary key default gen_random_uuid(),
  room_id text references public.rooms(id) on delete cascade,
  track_id text not null,
  title text not null,
  artist text not null,
  youtube_id text,
  src text,
  added_by uuid references public.profiles(id),
  position int default 0,
  created_at timestamptz default now()
);

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  name text not null,
  description text default '',
  created_at timestamptz default now()
);

create table public.playlist_tracks (
  playlist_id uuid references public.playlists(id) on delete cascade,
  track_id text not null,
  title text not null,
  artist text not null,
  youtube_id text,
  src text,
  added_at timestamptz default now(),
  primary key (playlist_id, track_id)
);

create table public.likes (
  user_id uuid references public.profiles(id) on delete cascade,
  track_id text not null,
  title text not null,
  artist text not null,
  youtube_id text,
  src text,
  created_at timestamptz default now(),
  primary key (user_id, track_id)
);

-- Create a profile row whenever a user signs up.
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, display_name, emoji, color)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    '🎧',
    'linear-gradient(135deg,#7c5cff,#22d3ee)'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Enable Realtime for the tables the room needs.
alter publication supabase_realtime
  add table public.rooms,
         public.room_members,
         public.messages,
         public.queue_items;

-- Row Level Security (permissive demo policies; tighten later).
alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.messages enable row level security;
alter table public.queue_items enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;
alter table public.likes enable row level security;

create policy "read profiles" on public.profiles for select using (true);
create policy "own profile" on public.profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);

create policy "read rooms" on public.rooms for select using (true);
create policy "create rooms" on public.rooms for insert with check (auth.uid() = host_id);
create policy "update rooms" on public.rooms for update using (true);

create policy "read members" on public.room_members for select using (true);
create policy "join rooms" on public.room_members for insert with check (auth.uid() = user_id);
create policy "leave rooms" on public.room_members for delete using (auth.uid() = user_id);

create policy "read messages" on public.messages for select using (true);
create policy "send messages" on public.messages for insert with check (auth.uid() = user_id);

create policy "read queue" on public.queue_items for select using (true);
create policy "add queue" on public.queue_items for insert with check (auth.uid() = added_by);
create policy "remove queue" on public.queue_items for delete using (true);

create policy "own playlists" on public.playlists for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own playlist tracks" on public.playlist_tracks for all using (true) with check (true);
create policy "own likes" on public.likes for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Supabase roles need table privileges in addition to RLS policies.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on function public.handle_new_user() to anon, authenticated;
