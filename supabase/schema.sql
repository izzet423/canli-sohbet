-- =====================================================================
-- PulTok Supabase SQL Editor Script (Run this in your Supabase SQL Editor)
-- This script creates all required tables (profiles, posts, stories, live_rooms, room_seats, calls, follows, direct_messages, coin_orders),
-- enables Row Level Security with public/authenticated policies, and enables Realtime replication.
-- =====================================================================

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

create table if not exists public.follows (
  id text primary key, -- follower_id:following_id
  follower_id text not null,
  following_id text not null,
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

create table if not exists public.live_rooms (
  id text primary key,
  room_type text not null default 'voice',
  title text not null,
  cover_url text not null,
  country_flag text default '🇦🇿',
  country_name text default 'Azərbaycan',
  category text default 'Söhbət',
  owner_id text not null,
  owner_name text not null,
  owner_username text default '',
  owner_avatar_url text not null,
  participant_count integer default 1,
  total_diamonds integer default 0,
  seats jsonb default '[]'::jsonb,
  messages jsonb default '[]'::jsonb,
  updated_at timestamptz default now()
);

create table if not exists public.room_seats (
  id text primary key, -- formatted as room_id:seat_index
  room_id text not null,
  seat_index integer not null, -- 0 to 7
  user_id text not null,
  user_name text not null,
  user_avatar text default '',
  is_muted boolean default true,
  is_camera_on boolean default false,
  updated_at timestamptz default now()
);

create table if not exists public.calls (
  id text primary key,
  caller_id text not null,
  caller_name text not null,
  caller_avatar text not null,
  receiver_id text not null,
  call_type text not null default 'video', -- 'audio' or 'video'
  room_id text not null,
  status text not null default 'ringing', -- 'ringing', 'accepted', 'rejected', 'ended'
  created_at timestamptz default now()
);

create table if not exists public.direct_messages (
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

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.follows enable row level security;
alter table public.stories enable row level security;
alter table public.live_rooms enable row level security;
alter table public.room_seats enable row level security;
alter table public.calls enable row level security;
alter table public.direct_messages enable row level security;
alter table public.coin_orders enable row level security;

-- Policies
create policy "Public read profiles" on public.profiles for select using (true);
create policy "Auth write profiles" on public.profiles for all using (true);

create policy "Public read posts" on public.posts for select using (true);
create policy "Auth write posts" on public.posts for all using (true);

create policy "Public read follows" on public.follows for select using (true);
create policy "Auth write follows" on public.follows for all using (true);

create policy "Public read stories" on public.stories for select using (true);
create policy "Auth write stories" on public.stories for all using (true);

create policy "Public read live_rooms" on public.live_rooms for select using (true);
create policy "Auth write live_rooms" on public.live_rooms for all using (true);

create policy "Public read room_seats" on public.room_seats for select using (true);
create policy "Auth write room_seats" on public.room_seats for all using (true);

create policy "Public read calls" on public.calls for select using (true);
create policy "Auth write calls" on public.calls for all using (true);

create policy "Public read direct_messages" on public.direct_messages for select using (true);
create policy "Auth write direct_messages" on public.direct_messages for all using (true);

create policy "Public read coin_orders" on public.coin_orders for select using (true);
create policy "Auth write coin_orders" on public.coin_orders for all using (true);

-- Realtime Publication
drop publication if exists supabase_realtime;
create publication supabase_realtime for table
  public.profiles,
  public.posts,
  public.follows,
  public.stories,
  public.live_rooms,
  public.room_seats,
  public.calls,
  public.direct_messages,
  public.coin_orders;
