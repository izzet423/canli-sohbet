-- PulTok Supabase Schema & Realtime Setup
-- Run this SQL in your Supabase Project -> SQL Editor

create table if not exists public.profiles (
  id text primary key,
  email text unique not null,
  full_name text not null,
  username text not null,
  bio text default '',
  avatar_url text default '',
  coins integer default 1000,
  withdrawable_coins integer default 0,
  diamonds integer default 0,
  followers_count integer default 0,
  following_count integer default 0,
  likes_count integer default 0,
  is_vip boolean default false,
  is_online boolean default true,
  role text default 'user',
  is_banned boolean default false,
  updated_at timestamptz default now()
);

create table if not exists public.posts (
  id text primary key,
  author_id text not null,
  author_name text not null,
  author_username text not null,
  author_avatar_url text not null,
  caption text not null,
  media_type text not null default 'image',
  media_url text not null,
  audio_title text default 'Orijinal Səs',
  likes_count integer default 0,
  liked_by jsonb default '[]'::jsonb,
  comments_count integer default 0,
  bookmarks_count integer default 0,
  shares_count integer default 0,
  comments jsonb default '[]'::jsonb,
  created_at_label text default 'İndi',
  created_at timestamptz default now()
);

create table if not exists public.stories (
  id text primary key,
  user_id text not null,
  user_name text not null,
  username text not null,
  avatar_url text not null,
  note_text text not null,
  media_url text,
  is_online boolean default true,
  created_at timestamptz default now()
);

create table if not exists public.voice_rooms (
  id text primary key,
  title text not null,
  cover_url text not null,
  country_flag text default '🇦🇿',
  country_name text default 'Azərbaycan',
  category text default 'Söhbət',
  owner_id text not null,
  owner_name text not null,
  owner_avatar_url text not null,
  participant_count integer default 1,
  seats jsonb default '[]'::jsonb,
  messages jsonb default '[]'::jsonb,
  updated_at timestamptz default now()
);

create table if not exists public.live_streams (
  id text primary key,
  title text not null,
  host_id text not null,
  host_name text not null,
  host_username text not null,
  host_avatar_url text not null,
  cover_url text not null,
  viewer_count integer default 1,
  total_diamonds integer default 0,
  messages jsonb default '[]'::jsonb,
  updated_at timestamptz default now()
);

create table if not exists public.dm_messages (
  id text primary key,
  sender_id text not null,
  recipient_id text not null,
  text text not null,
  media_type text default 'text',
  media_url text,
  audio_duration_sec integer,
  gift_emoji text,
  gift_name text,
  gift_cost integer,
  created_at_label text default 'İndi',
  is_read boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.coin_orders (
  id text primary key,
  user_id text not null,
  user_name text not null,
  user_username text not null,
  package_coins integer not null,
  amount_azn numeric not null,
  method text not null,
  payment_channel text,
  transaction_id text not null,
  normalized_tx_id text not null,
  sender_note text,
  status text default 'Gözləmədə',
  created_at_label text default 'İndi',
  created_at timestamptz default now()
);

-- Enable Row Level Security with authenticated & realtime access policies
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.stories enable row level security;
alter table public.voice_rooms enable row level security;
alter table public.live_streams enable row level security;
alter table public.dm_messages enable row level security;
alter table public.coin_orders enable row level security;

create policy "Public read profiles" on public.profiles for select using (true);
create policy "Auth write profiles" on public.profiles for all using (auth.role() = 'authenticated');

create policy "Public read posts" on public.posts for select using (true);
create policy "Auth write posts" on public.posts for all using (auth.role() = 'authenticated');

create policy "Public read stories" on public.stories for select using (true);
create policy "Auth write stories" on public.stories for all using (auth.role() = 'authenticated');

create policy "Public read voice_rooms" on public.voice_rooms for select using (true);
create policy "Auth write voice_rooms" on public.voice_rooms for all using (auth.role() = 'authenticated');

create policy "Public read live_streams" on public.live_streams for select using (true);
create policy "Auth write live_streams" on public.live_streams for all using (auth.role() = 'authenticated');

create policy "Auth read dm_messages" on public.dm_messages for select using (auth.role() = 'authenticated');
create policy "Auth write dm_messages" on public.dm_messages for all using (auth.role() = 'authenticated');

create policy "Auth read coin_orders" on public.coin_orders for select using (auth.role() = 'authenticated');
create policy "Auth write coin_orders" on public.coin_orders for all using (auth.role() = 'authenticated');

-- Enable Supabase Realtime replication across all live tables
alter publication supabase_realtime add table
  public.profiles,
  public.posts,
  public.stories,
  public.voice_rooms,
  public.live_streams,
  public.dm_messages,
  public.coin_orders;
