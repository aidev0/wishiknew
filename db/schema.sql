create table if not exists runs (
  id uuid primary key default gen_random_uuid(),
  query text not null,
  status text not null default 'queued',      -- queued | running | done | failed
  plan jsonb,
  findings text,                              -- what the web research wrote, kept for follow-up questions
  linkedin jsonb,                             -- what the browser session read
  report jsonb,
  error text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create table if not exists events (
  id bigserial primary key,
  run_id uuid not null references runs(id) on delete cascade,
  kind text not null,
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists events_run on events(run_id, id);
-- every screenshot the browser session took, in order: the recording of the search
create table if not exists frames (
  id bigserial primary key,
  run_id uuid not null references runs(id) on delete cascade,
  url text,
  media_type text not null default 'image/jpeg',
  image bytea not null,
  created_at timestamptz not null default now()
);
create index if not exists frames_run on frames(run_id, id);
create table if not exists messages (
  id bigserial primary key,
  run_id uuid not null references runs(id) on delete cascade,
  role text not null,
  content text not null default '',
  status text not null default 'done',        -- queued | streaming | done | failed
  created_at timestamptz not null default now()
);
create index if not exists messages_run on messages(run_id, id);
create table if not exists worker (
  id int primary key,
  seen_at timestamptz not null default now()
);
-- the tables are reached only through the app's own connection, never the public API
alter table runs enable row level security;
alter table events enable row level security;
alter table frames enable row level security;
alter table messages enable row level security;
alter table worker enable row level security;
