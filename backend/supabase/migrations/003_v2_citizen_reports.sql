-- bits2wave v2: TTL-bounded, abuse-resistant citizen reports & deduped action log
-- Free-tier friendly: all reports auto-expire after 6h and can be purged cleanly.

create table if not exists public.citizen_reports (
  id text primary key,
  lat double precision not null,
  lng double precision not null,
  cell_key text not null,
  report_type text not null check (report_type in ('waterlogging', 'blocked_drain')),
  depth_bucket text not null check (depth_bucket in ('lt_10', '10_30', 'gt_30')),
  vehicle_stuck boolean not null default false,
  device_hash text not null,
  confirm_count integer not null default 1,
  clear_count integer not null default 0,
  confirmed boolean not null default false,
  quarantined boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '6 hours')
);

create index if not exists idx_citizen_reports_expires
  on public.citizen_reports (expires_at);

create index if not exists idx_citizen_reports_cell_created
  on public.citizen_reports (cell_key, created_at desc);

create table if not exists public.report_actions (
  report_id text not null references public.citizen_reports(id) on delete cascade,
  device_hash text not null,
  action text not null check (action in ('create', 'confirm', 'clear')),
  created_at timestamptz not null default now(),
  primary key (report_id, device_hash, action)
);

-- RLS: direct browser anon key cannot write or read quarantined/expired rows;
-- serverless /api/reports & /api/admin/reports enforce HMAC tokens & rate limits via service_role.
alter table public.citizen_reports enable row level security;
alter table public.report_actions enable row level security;

drop policy if exists "Public read active unquarantined citizen_reports" on public.citizen_reports;
create policy "Public read active unquarantined citizen_reports"
  on public.citizen_reports
  for select
  using (quarantined = false and expires_at > now());
