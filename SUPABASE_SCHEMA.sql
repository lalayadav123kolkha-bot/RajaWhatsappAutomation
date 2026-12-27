-- Run this SQL once in your Supabase SQL Editor (Project -> SQL Editor -> New query).
-- Stores Baileys WhatsApp auth state per Firebase user UID.
-- Protected with RLS and zero public policies so only your Node.js backend
-- using SUPABASE_SERVICE_ROLE_KEY (service_role / sb_secret_ key) can access it.

create table if not exists public.baileys_sessions (
  user_id text primary key,
  creds jsonb,
  keys jsonb not null default '{}'::jsonb,
  status text not null default 'disconnected' check (status in ('disconnected', 'connecting', 'connected')),
  phone_number text not null default '',
  updated_at timestamptz not null default now()
);

create index if not exists baileys_sessions_status_idx
  on public.baileys_sessions (status);

alter table public.baileys_sessions enable row level security;

revoke all on table public.baileys_sessions from anon, authenticated;
grant usage on schema public to service_role;
grant all privileges on table public.baileys_sessions to service_role;
