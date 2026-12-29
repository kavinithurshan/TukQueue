-- TukQueue — Supabase (PostgreSQL) Schema with Row Level Security
-- Paste and run this file in your Supabase Dashboard → SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Three-wheeler parking stands
create table if not exists public.stands (
  id text primary key,
  name text not null,
  city text not null,
  district text not null default 'Western',
  capacity integer not null default 20 check (capacity between 1 and 500),
  avg_ride_duration_min integer not null default 15 check (avg_ride_duration_min between 1 and 180),
  base_fare_lkr integer not null default 350 check (base_fare_lkr >= 0),
  current_cursor_queue_no integer not null default 1 check (current_cursor_queue_no >= 1),
  total_completed_rides integer not null default 0 check (total_completed_rides >= 0),
  fairness_window_rides integer not null default 15 check (fairness_window_rides between 1 and 50),
  recovery_priority_enabled boolean not null default true,
  banner_image text,
  location_lat double precision,
  location_lng double precision,
  location_label text,
  location_address text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. User profiles linked to Supabase Auth
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  role text not null default 'driver' check (role in ('admin', 'operator', 'driver')),
  stand_id text not null references public.stands(id),
  driver_id text,
  language text not null default 'en' check (language in ('en', 'si', 'ta')),
  theme text not null default 'light' check (theme in ('light', 'dark')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Registered drivers (permanent queue numbers + optional live GPS)
create table if not exists public.drivers (
  id text primary key,
  stand_id text not null references public.stands(id) on delete cascade,
  owner_uid uuid references auth.users(id) on delete set null,
  queue_number integer not null check (queue_number between 1 and 999),
  full_name text not null,
  vehicle_plate text not null,
  vehicle_color text not null default 'Amber Yellow',
  status text not null default 'available' check (status in ('available', 'temporarily_absent', 'on_ride', 'on_break', 'offline')),
  completed_rides_total integer not null default 0 check (completed_rides_total >= 0),
  completed_rides_today integer not null default 0 check (completed_rides_today >= 0),
  completed_rides_week integer not null default 0 check (completed_rides_week >= 0),
  completed_rides_month integer not null default 0 check (completed_rides_month >= 0),
  missed_turns_count integer not null default 0 check (missed_turns_count >= 0),
  pending_recovery_count integer not null default 0 check (pending_recovery_count >= 0),
  exchange_given_count integer not null default 0 check (exchange_given_count >= 0),
  exchange_taken_count integer not null default 0 check (exchange_taken_count >= 0),
  consecutive_rides integer not null default 0 check (consecutive_rides >= 0),
  qr_token text not null unique,
  location_lat double precision,
  location_lng double precision,
  location_source text check (location_source in ('gps', 'pin', 'place', 'stand')),
  location_updated_at timestamptz,
  location_sharing_enabled boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (stand_id, queue_number)
);

-- 4. Rides & fair allocations (with pickup/destination coordinates)
create table if not exists public.rides (
  id text primary key,
  stand_id text not null references public.stands(id) on delete cascade,
  idempotency_key text not null unique,
  pickup_location text not null,
  pickup_lat double precision,
  pickup_lng double precision,
  pickup_place_id text,
  destination text not null,
  destination_lat double precision,
  destination_lng double precision,
  destination_place_id text,
  passenger_count integer not null default 1 check (passenger_count between 1 and 5),
  estimated_fare_lkr integer not null default 0 check (estimated_fare_lkr >= 0),
  estimated_duration_min integer not null default 15 check (estimated_duration_min >= 1),
  original_driver_id text references public.drivers(id) on delete set null,
  actual_driver_id text references public.drivers(id) on delete set null,
  allocation_type text not null check (allocation_type in ('normal_queue', 'turn_recovery', 'absence_cover', 'ride_exchange', 'manual_override')),
  status text not null default 'allocated' check (status in ('requested', 'allocated', 'in_progress', 'completed', 'cancelled')),
  created_by_uid uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Missed turns & automatic recovery ledger
create table if not exists public.missed_turns (
  id text primary key,
  stand_id text not null references public.stands(id) on delete cascade,
  driver_id text not null references public.drivers(id) on delete cascade,
  covered_by_driver_id text not null references public.drivers(id) on delete cascade,
  ride_id text not null references public.rides(id) on delete cascade,
  reason text not null check (reason in ('temporarily_absent', 'on_break', 'offline', 'exchange_given')),
  status text not null default 'pending' check (status in ('pending', 'restored', 'fulfilled', 'waived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Digital ride exchanges
create table if not exists public.ride_exchanges (
  id text primary key,
  stand_id text not null references public.stands(id) on delete cascade,
  ride_id text not null references public.rides(id) on delete cascade,
  from_driver_id text not null references public.drivers(id) on delete cascade,
  to_driver_id text not null references public.drivers(id) on delete cascade,
  reason text not null,
  status text not null default 'pending_approval' check (status in ('pending_peer', 'pending_approval', 'approved', 'rejected')),
  requested_by_uid uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Stand notifications
create table if not exists public.notifications (
  id text primary key,
  stand_id text not null references public.stands(id) on delete cascade,
  target_user_uid uuid references auth.users(id) on delete cascade,
  type text not null check (type in ('turn_approaching', 'ride_allocated', 'turn_skipped', 'opportunity_restored', 'exchange_requested', 'exchange_approved', 'queue_changed')),
  title text not null,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Complaints & dispute resolution
create table if not exists public.complaints (
  id text primary key,
  stand_id text not null references public.stands(id) on delete cascade,
  driver_id text not null references public.drivers(id) on delete cascade,
  submitted_by_uid uuid references auth.users(id) on delete set null,
  category text not null check (category in ('unfair_allocation', 'unauthorized_transfer', 'incorrect_queue', 'driver_dispute')),
  subject text not null,
  description text not null,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  resolution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Append-only audit logs
create table if not exists public.audit_logs (
  id text primary key,
  stand_id text not null references public.stands(id) on delete cascade,
  actor_uid uuid references auth.users(id) on delete set null,
  action text not null,
  detail text not null,
  created_at timestamptz not null default now()
);

-- Helpful indexes
create index if not exists idx_drivers_stand_queue on public.drivers (stand_id, queue_number);
create index if not exists idx_rides_stand_status on public.rides (stand_id, status, created_at desc);
create index if not exists idx_missed_turns_driver_status on public.missed_turns (driver_id, status);
create index if not exists idx_exchanges_stand_status on public.ride_exchanges (stand_id, status);
create index if not exists idx_notifications_stand_created on public.notifications (stand_id, created_at desc);
create index if not exists idx_complaints_stand_status on public.complaints (stand_id, status);
create index if not exists idx_audit_logs_stand_created on public.audit_logs (stand_id, created_at desc);

-- Helper role function (reads caller role from user_profiles)
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.user_profiles where id = auth.uid();
$$;

-- Enable Row Level Security (RLS) on every table
alter table public.stands enable row level security;
alter table public.user_profiles enable row level security;
alter table public.drivers enable row level security;
alter table public.rides enable row level security;
alter table public.missed_turns enable row level security;
alter table public.ride_exchanges enable row level security;
alter table public.notifications enable row level security;
alter table public.complaints enable row level security;
alter table public.audit_logs enable row level security;

-- Basic RLS policies (review and tighten for your production org before going live)
create policy "Authenticated users read stands"
  on public.stands for select to authenticated using (true);
create policy "Admins manage stands"
  on public.stands for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "Users read own profile or admins read all"
  on public.user_profiles for select to authenticated
  using (id = auth.uid() or public.current_user_role() = 'admin');
create policy "Users insert own driver profile"
  on public.user_profiles for insert to authenticated
  with check (id = auth.uid() and role = 'driver');
create policy "Users update own profile without escalating role"
  on public.user_profiles for update to authenticated
  using (id = auth.uid() or public.current_user_role() = 'admin')
  with check (
    public.current_user_role() = 'admin'
    or (id = auth.uid() and role = (select role from public.user_profiles where id = auth.uid()))
  );

create policy "Authenticated users read drivers"
  on public.drivers for select to authenticated using (true);
create policy "Admins manage drivers"
  on public.drivers for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');
create policy "Operators update driver queue status"
  on public.drivers for update to authenticated
  using (public.current_user_role() in ('admin', 'operator') or owner_uid = auth.uid())
  with check (public.current_user_role() in ('admin', 'operator') or owner_uid = auth.uid());

create policy "Authenticated users read rides"
  on public.rides for select to authenticated using (true);
create policy "Operators and admins write rides"
  on public.rides for all to authenticated
  using (public.current_user_role() in ('admin', 'operator'))
  with check (public.current_user_role() in ('admin', 'operator'));

create policy "Authenticated users read missed turns"
  on public.missed_turns for select to authenticated using (true);
create policy "Operators and admins manage missed turns"
  on public.missed_turns for all to authenticated
  using (public.current_user_role() in ('admin', 'operator'))
  with check (public.current_user_role() in ('admin', 'operator'));

create policy "Authenticated users read exchanges"
  on public.ride_exchanges for select to authenticated using (true);
create policy "Authenticated users request exchanges"
  on public.ride_exchanges for insert to authenticated
  with check (requested_by_uid = auth.uid());
create policy "Operators and admins resolve exchanges"
  on public.ride_exchanges for update to authenticated
  using (public.current_user_role() in ('admin', 'operator'))
  with check (public.current_user_role() in ('admin', 'operator'));

create policy "Authenticated users read stand notifications"
  on public.notifications for select to authenticated using (true);
create policy "Authenticated users update notification read state"
  on public.notifications for update to authenticated using (true) with check (true);
create policy "Operators and admins insert notifications"
  on public.notifications for insert to authenticated
  with check (public.current_user_role() in ('admin', 'operator'));

create policy "Submitter or admin reads complaints"
  on public.complaints for select to authenticated
  using (submitted_by_uid = auth.uid() or public.current_user_role() = 'admin');
create policy "Authenticated users submit complaints"
  on public.complaints for insert to authenticated
  with check (submitted_by_uid = auth.uid() and status = 'open');
create policy "Admins resolve complaints"
  on public.complaints for update to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "Admins read audit logs"
  on public.audit_logs for select to authenticated
  using (public.current_user_role() = 'admin');
create policy "Authenticated users append audit logs"
  on public.audit_logs for insert to authenticated
  with check (actor_uid = auth.uid());

-- Enable Realtime on live operational tables
alter publication supabase_realtime add table public.drivers;
alter publication supabase_realtime add table public.rides;
alter publication supabase_realtime add table public.missed_turns;
alter publication supabase_realtime add table public.ride_exchanges;
alter publication supabase_realtime add table public.notifications;
