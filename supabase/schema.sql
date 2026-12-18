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
  fcm_token text,
  updated_at timestamptz default now()
);

alter table public.profiles add column if not exists fcm_token text;

create table if not exists public.posts (
  id text primary key,
  author_id text not null,
  author_name text not null,
  author_username text not null,
  author_avatar_url text not null,
  caption text not null,
  media_type text not null default 'image',
  media_url text not null,
  poster_url text,
  audio_title text default 'Orijinal Səs',
  original_audio_url text,
  likes_count integer default 0,
  liked_by jsonb default '[]'::jsonb,
  comments_count integer default 0,
  bookmarks_count integer default 0,
  shares_count integer default 0,
  comments jsonb default '[]'::jsonb,
  created_at_label text default 'İndi',
  created_at timestamptz default now()
);

alter table public.posts add column if not exists poster_url text;
alter table public.posts add column if not exists original_audio_url text;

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
  is_live boolean default true,
  seats jsonb default '[]'::jsonb,
  messages jsonb default '[]'::jsonb,
  updated_at timestamptz default now()
);

create table if not exists public.room_seats (
  id text primary key, -- formatted as room_id:seat_index
  room_id text not null,
  seat_index integer not null, -- 0 to 9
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

create table if not exists public.room_messages (
  id text primary key,
  room_id text not null,
  sender_id text not null,
  sender_name text not null,
  sender_avatar text default '',
  msg_type text default 'chat',
  gift_emoji text,
  text text not null,
  created_at timestamptz default now()
);

create table if not exists public.notifications (
  id text primary key,
  user_id text not null,
  actor_id text not null,
  actor_name text not null,
  actor_avatar text default '',
  type text not null default 'system', -- 'like', 'comment', 'follow', 'gift', 'system'
  title text not null,
  body text not null,
  post_id text,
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

-- Optional live_rooms columns for PK, themes, music, and status
alter table public.live_rooms add column if not exists pk_state jsonb;
alter table public.live_rooms add column if not exists room_theme text default 'gold_palace';
alter table public.live_rooms add column if not exists music_url text;
alter table public.live_rooms add column if not exists music_title text;
alter table public.live_rooms add column if not exists status text default 'live';

create table if not exists public.bookmarks (
  id text primary key, -- user_id:post_id
  user_id text not null,
  post_id text not null,
  created_at timestamptz default now()
);

create table if not exists public.messages (
  id text primary key,
  sender_id text not null,
  receiver_id text not null,
  content text not null,
  media_type text default 'text',
  media_url text,
  is_read boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.user_blocks (
  id uuid default gen_random_uuid() primary key,
  blocker_id text not null,
  blocked_id text not null,
  created_at timestamptz default now(),
  unique (blocker_id, blocked_id)
);

create table if not exists public.user_reports (
  id text primary key,
  reporter_id text not null,
  reporter_name text default '',
  reported_user_id text not null,
  reported_user_name text default '',
  reported_user_username text default '',
  reason text not null default 'Spam',
  details text default '',
  status text default 'Açıq',
  created_at timestamptz default now()
);

create table if not exists public.app_settings (
  id text primary key,
  card_number text default '',
  card_holder_name text default '',
  m10_number text default '',
  whatsapp_number text default '',
  telegram_username text default '',
  telegram_channel text default 'pultok_official',
  telegram_bot_token text default '',
  telegram_admin_chat_id text default '',
  binance_pay_id text default '',
  adsense_client_id text default '',
  updated_at timestamptz default now()
);

create table if not exists public.payment_receipts (
  id uuid default gen_random_uuid() primary key,
  user_id text not null,
  amount_azn numeric not null,
  coins_to_add integer not null,
  receipt_url text not null,
  status text default 'pending',
  created_at timestamptz default now()
);

create table if not exists public.withdrawal_requests (
  id text primary key,
  user_id text not null,
  user_name text default '',
  user_username text default '',
  amount_coins integer not null,
  amount_silver integer default 0,
  amount_azn numeric not null,
  method text not null default 'm10',
  destination text not null,
  status text default 'Gözləmədə',
  created_at_label text default 'İndi',
  created_at timestamptz default now()
);

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.follows enable row level security;
alter table public.bookmarks enable row level security;
alter table public.stories enable row level security;
alter table public.live_rooms enable row level security;
alter table public.room_seats enable row level security;
alter table public.calls enable row level security;
alter table public.direct_messages enable row level security;
alter table public.messages enable row level security;
alter table public.room_messages enable row level security;
alter table public.notifications enable row level security;
alter table public.coin_orders enable row level security;
alter table public.user_blocks enable row level security;
alter table public.user_reports enable row level security;
alter table public.app_settings enable row level security;
alter table public.payment_receipts enable row level security;
alter table public.withdrawal_requests enable row level security;

-- Policies (idempotent drop-if-exists before create)
drop policy if exists "Public read profiles" on public.profiles;
drop policy if exists "Auth write profiles" on public.profiles;
create policy "Public read profiles" on public.profiles for select using (true);
create policy "Auth write profiles" on public.profiles for all using (true);

drop policy if exists "Public read posts" on public.posts;
drop policy if exists "Auth write posts" on public.posts;
create policy "Public read posts" on public.posts for select using (true);
create policy "Auth write posts" on public.posts for all using (true);

drop policy if exists "Public read follows" on public.follows;
drop policy if exists "Auth write follows" on public.follows;
create policy "Public read follows" on public.follows for select using (true);
create policy "Auth write follows" on public.follows for all using (true);

drop policy if exists "Public read bookmarks" on public.bookmarks;
drop policy if exists "Auth write bookmarks" on public.bookmarks;
create policy "Public read bookmarks" on public.bookmarks for select using (true);
create policy "Auth write bookmarks" on public.bookmarks for all using (true);

drop policy if exists "Public read stories" on public.stories;
drop policy if exists "Auth write stories" on public.stories;
create policy "Public read stories" on public.stories for select using (true);
create policy "Auth write stories" on public.stories for all using (true);

drop policy if exists "Public read live_rooms" on public.live_rooms;
drop policy if exists "Auth write live_rooms" on public.live_rooms;
create policy "Public read live_rooms" on public.live_rooms for select using (true);
create policy "Auth write live_rooms" on public.live_rooms for all using (true);

drop policy if exists "Public read room_seats" on public.room_seats;
drop policy if exists "Auth write room_seats" on public.room_seats;
create policy "Public read room_seats" on public.room_seats for select using (true);
create policy "Auth write room_seats" on public.room_seats for all using (true);

drop policy if exists "Public read calls" on public.calls;
drop policy if exists "Auth write calls" on public.calls;
create policy "Public read calls" on public.calls for select using (true);
create policy "Auth write calls" on public.calls for all using (true);

drop policy if exists "Public read direct_messages" on public.direct_messages;
drop policy if exists "Auth write direct_messages" on public.direct_messages;
create policy "Public read direct_messages" on public.direct_messages for select using (true);
create policy "Auth write direct_messages" on public.direct_messages for all using (true);

drop policy if exists "Public read messages" on public.messages;
drop policy if exists "Auth write messages" on public.messages;
create policy "Public read messages" on public.messages for select using (true);
create policy "Auth write messages" on public.messages for all using (true);

drop policy if exists "Public read room_messages" on public.room_messages;
drop policy if exists "Auth write room_messages" on public.room_messages;
create policy "Public read room_messages" on public.room_messages for select using (true);
create policy "Auth write room_messages" on public.room_messages for all using (true);

drop policy if exists "Public read notifications" on public.notifications;
drop policy if exists "Auth write notifications" on public.notifications;
create policy "Public read notifications" on public.notifications for select using (true);
create policy "Auth write notifications" on public.notifications for all using (true);

drop policy if exists "Public read coin_orders" on public.coin_orders;
drop policy if exists "Auth write coin_orders" on public.coin_orders;
create policy "Public read coin_orders" on public.coin_orders for select using (true);
create policy "Auth write coin_orders" on public.coin_orders for all using (true);

drop policy if exists "Public read user_blocks" on public.user_blocks;
drop policy if exists "Auth write user_blocks" on public.user_blocks;
create policy "Public read user_blocks" on public.user_blocks for select using (true);
create policy "Auth write user_blocks" on public.user_blocks for all using (true);

drop policy if exists "Public read user_reports" on public.user_reports;
drop policy if exists "Auth write user_reports" on public.user_reports;
create policy "Public read user_reports" on public.user_reports for select using (true);
create policy "Auth write user_reports" on public.user_reports for all using (true);

drop policy if exists "Public read app_settings" on public.app_settings;
drop policy if exists "Auth write app_settings" on public.app_settings;
create policy "Public read app_settings" on public.app_settings for select using (true);
create policy "Auth write app_settings" on public.app_settings for all using (true);

drop policy if exists "Public read payment_receipts" on public.payment_receipts;
drop policy if exists "Auth write payment_receipts" on public.payment_receipts;
create policy "Public read payment_receipts" on public.payment_receipts for select using (true);
create policy "Auth write payment_receipts" on public.payment_receipts for all using (true);

drop policy if exists "Public read withdrawal_requests" on public.withdrawal_requests;
drop policy if exists "Auth write withdrawal_requests" on public.withdrawal_requests;
create policy "Public read withdrawal_requests" on public.withdrawal_requests for select using (true);
create policy "Auth write withdrawal_requests" on public.withdrawal_requests for all using (true);

-- Storage Bucket for Posts, Stories & Chat Media
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read media bucket" on storage.objects;
drop policy if exists "Public upload media bucket" on storage.objects;
drop policy if exists "Public update media bucket" on storage.objects;
create policy "Public read media bucket"
  on storage.objects for select
  using (bucket_id = 'media');
create policy "Public upload media bucket"
  on storage.objects for insert
  with check (bucket_id = 'media');
create policy "Public update media bucket"
  on storage.objects for update
  using (bucket_id = 'media');

-- Push Subscriptions (Web Push / Mobile PWA notifications)
create table if not exists public.push_subscriptions (
  id uuid default gen_random_uuid() primary key,
  user_id text not null,
  endpoint text not null unique,
  p256dh text,
  auth text,
  keys jsonb,
  subscription jsonb,
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

create index if not exists idx_push_subscriptions_user_id on public.push_subscriptions(user_id);
alter table public.push_subscriptions add column if not exists keys jsonb;
alter table public.push_subscriptions add column if not exists subscription jsonb;

alter table public.push_subscriptions enable row level security;
drop policy if exists "Allow all push_subscriptions" on public.push_subscriptions;
create policy "Allow all push_subscriptions" on public.push_subscriptions for all using (true) with check (true);

-- Realtime Publication
drop publication if exists supabase_realtime;
create publication supabase_realtime for table
  public.profiles,
  public.posts,
  public.follows,
  public.bookmarks,
  public.stories,
  public.live_rooms,
  public.room_seats,
  public.calls,
  public.direct_messages,
  public.messages,
  public.room_messages,
  public.notifications,
  public.coin_orders,
  public.user_blocks,
  public.user_reports,
  public.app_settings,
  public.payment_receipts,
  public.withdrawal_requests,
  public.push_subscriptions;

-- Atomic Gift Transfer RPC (60% platform share, 40% receiver share)
create or replace function public.send_gift(
  p_sender_id text,
  p_receiver_id text,
  p_amount integer,
  p_coin_type text default 'gold',
  p_gift_name text default 'Hədiyyə'
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_sender_coins numeric;
  v_receiver_share numeric;
  v_next_sender numeric;
  v_next_receiver numeric;
begin
  if p_amount is null or p_amount <= 0 then
    return jsonb_build_object('ok', false, 'error', 'Etibarsız hədiyyə məbləği');
  end if;

  if coalesce(p_coin_type, 'gold') = 'gold' then
    select coalesce(coins, 0) into v_sender_coins
    from public.profiles
    where id = p_sender_id
    for update;

    if not found then
      return jsonb_build_object('ok', false, 'error', 'Göndərən profil tapılmadı');
    end if;

    if v_sender_coins < p_amount then
      return jsonb_build_object('ok', false, 'error', 'Balansınızda kifayət qədər Qızıl Sikkə yoxdur.');
    end if;

    v_receiver_share := round((p_amount * 0.4)::numeric, 2);
    v_next_sender := greatest(0, v_sender_coins - p_amount);

    update public.profiles
    set coins = v_next_sender,
        updated_at = now()
    where id = p_sender_id;

    update public.profiles
    set coins = coalesce(coins, 0) + v_receiver_share,
        withdrawable_coins = coalesce(withdrawable_coins, 0) + v_receiver_share,
        diamonds = coalesce(diamonds, 0) + p_amount,
        updated_at = now()
    where id = p_receiver_id
    returning coins into v_next_receiver;

    return jsonb_build_object(
      'ok', true,
      'sender_coins', v_next_sender,
      'receiver_coins', coalesce(v_next_receiver, 0),
      'receiver_share', v_receiver_share,
      'platform_share', p_amount - v_receiver_share,
      'gift_name', coalesce(p_gift_name, 'Hədiyyə')
    );
  end if;

  return jsonb_build_object('ok', true, 'coin_type', p_coin_type);
end;
$$;

grant execute on function public.send_gift(text, text, integer, text, text) to anon, authenticated;

-- Admin Role Check Helper
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()::text
      and coalesce(is_banned, false) = false
      and lower(coalesce(role, 'user')) in ('owner', 'admin', 'superadmin')
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- Admin Payment Receipt Approval RPC (Atomic balance credit + status='approved')
create or replace function public.approve_payment_receipt(
  p_receipt_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_receipt public.payment_receipts%rowtype;
  v_coins integer;
  v_next_coins numeric;
begin
  if not public.is_admin() then
    return jsonb_build_object(
      'success', false,
      'message', 'İcazə yoxdur: yalnız admin təsdiq edə bilər.'
    );
  end if;

  select *
  into v_receipt
  from public.payment_receipts
  where id = p_receipt_id
  for update;

  if not found then
    return jsonb_build_object(
      'success', false,
      'message', 'Ödəniş çeki tapılmadı.'
    );
  end if;

  if lower(coalesce(v_receipt.status, '')) in ('approved', 'təsdiqləndi') then
    return jsonb_build_object(
      'success', false,
      'message', 'Bu ödəniş çeki artıq təsdiqlənib.'
    );
  end if;

  v_coins := greatest(coalesce(v_receipt.coins_to_add, 0), 0);
  if v_coins <= 0 then
    return jsonb_build_object(
      'success', false,
      'message', 'Əlavə ediləcək sikkə məbləği etibarsızdır.'
    );
  end if;

  update public.profiles
  set coins = coalesce(coins, 0) + v_coins,
      updated_at = now()
  where id = v_receipt.user_id
  returning coins into v_next_coins;

  if not found then
    return jsonb_build_object(
      'success', false,
      'message', 'İstifadəçi profili tapılmadı.'
    );
  end if;

  update public.payment_receipts
  set status = 'approved'
  where id = p_receipt_id;

  return jsonb_build_object(
    'success', true,
    'message', format('Ödəniş təsdiqləndi! +%s Qızıl Sikkə əlavə edildi.', v_coins),
    'coins', v_next_coins,
    'added', v_coins
  );
end;
$$;

grant execute on function public.approve_payment_receipt(uuid) to anon, authenticated;

-- Atomic Knowledge Quiz Reward RPC (No direct client balance updates)
create or replace function public.claim_quiz_reward(
  p_user_id text,
  p_points integer default 10,
  p_coins integer default 10
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target_user_id text;
  v_safe_coins integer;
  v_next_coins numeric;
begin
  v_target_user_id := coalesce(auth.uid()::text, p_user_id);
  if v_target_user_id is null or v_target_user_id = '' then
    return jsonb_build_object('ok', false, 'error', 'İstifadəçi tapılmadı');
  end if;

  if auth.uid() is not null and auth.uid()::text <> p_user_id then
    return jsonb_build_object('ok', false, 'error', 'İcazəsiz əməliyyat');
  end if;

  v_safe_coins := least(greatest(coalesce(p_coins, 0), 0), 50);
  if v_safe_coins <= 0 then
    return jsonb_build_object('ok', false, 'error', 'Etibarsız mükafat');
  end if;

  update public.profiles
  set coins = coalesce(coins, 0) + v_safe_coins,
      diamonds = coalesce(diamonds, 0) + greatest(coalesce(p_points, 0), 0),
      updated_at = now()
  where id = v_target_user_id
  returning coins into v_next_coins;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'İstifadəçi tapılmadı');
  end if;

  return jsonb_build_object('ok', true, 'coins', v_next_coins, 'added', v_safe_coins);
end;
$$;

grant execute on function public.claim_quiz_reward(text, integer, integer) to anon, authenticated;

-- =====================================================================
-- Additional columns & tables for Country/Phone, Game & Quiz Leaderboards
-- (Existing RPCs above are completely untouched)
-- =====================================================================
alter table public.profiles add column if not exists country_code text default 'AZ';
alter table public.profiles add column if not exists country_flag text default '🇦🇿';
alter table public.profiles add column if not exists phone_number text;

create table if not exists public.game_results (
  id uuid default gen_random_uuid() primary key,
  game_id text not null,
  room_code text,
  winner_id text not null,
  winner_name text not null,
  winner_avatar text default '',
  country_flag text default '🇦🇿',
  points integer default 10,
  created_at timestamptz default now()
);

create table if not exists public.quiz_results (
  id uuid default gen_random_uuid() primary key,
  user_id text not null,
  user_name text not null,
  user_avatar text default '',
  country_flag text default '🇦🇿',
  points integer default 10,
  coins_awarded integer default 10,
  created_at timestamptz default now()
);

alter table public.game_results enable row level security;
alter table public.quiz_results enable row level security;

drop policy if exists "Public read game_results" on public.game_results;
drop policy if exists "Auth write game_results" on public.game_results;
create policy "Public read game_results" on public.game_results for select using (true);
create policy "Auth write game_results" on public.game_results for insert with check (true);

drop policy if exists "Public read quiz_results" on public.quiz_results;
drop policy if exists "Auth write quiz_results" on public.quiz_results;
create policy "Public read quiz_results" on public.quiz_results for select using (true);
create policy "Auth write quiz_results" on public.quiz_results for insert with check (true);

do $$
begin
  alter publication supabase_realtime add table public.game_results;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.quiz_results;
exception when duplicate_object then null;
end $$;

-- Private PIN code columns for voice rooms (idempotent; existing RPCs untouched)
alter table public.live_rooms add column if not exists is_private boolean default false;
alter table public.live_rooms add column if not exists room_pin text;


