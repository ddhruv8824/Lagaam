-- LAGAAM schema: tables, keys, indexes, timestamps.
-- All timestamps are timestamptz (UTC); the app renders them in Asia/Kolkata.

-- gen_random_uuid() is built into PostgreSQL 13+ (Supabase runs 15+).

-- ---------- Reference data ----------
create table public.districts (
  code        text primary key,
  name_en     text not null,
  name_hi     text not null,
  division    text not null,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.violation_types (
  code        text primary key,
  name_en     text not null,
  name_hi     text not null,
  weight      integer not null check (weight between 0 and 100),
  created_at  timestamptz not null default now()
);

-- ---------- Users (profile + role, 1:1 with auth.users) ----------
create table public.users (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text,
  display_name  text,
  role          text not null default 'citizen' check (role in ('citizen', 'moderator', 'admin')),
  created_at    timestamptz not null default now()
);

-- ---------- Buses ----------
create table public.buses (
  id                  uuid primary key default gen_random_uuid(),
  registration        text not null unique check (registration ~ '^[A-Z0-9]{6,12}$'),
  operator            text,
  bus_type            text not null check (bus_type in ('private', 'sleeper', 'rsrtc', 'school', 'other')),
  districts           text[] not null default '{}',
  is_demo             boolean not null default false,
  official_ack_status text not null default 'none' check (official_ack_status in ('none', 'submitted', 'acknowledged', 'action_reported')),
  official_ack_note   text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index buses_bus_type_idx on public.buses (bus_type);
create index buses_districts_idx on public.buses using gin (districts);

-- ---------- Reports ----------
create table public.reports (
  id                uuid primary key default gen_random_uuid(),
  tracking_id       text not null unique,
  bus_id            uuid not null references public.buses (id) on delete cascade,
  registration      text not null,
  operator_text     text,
  bus_type          text not null,
  district          text not null references public.districts (code),
  location          text not null check (char_length(location) between 3 and 200),
  incident_at       timestamptz not null,
  description       text not null check (char_length(description) between 20 and 2000),
  first_hand        boolean not null check (first_hand),
  status            text not null default 'pending' check (status in ('pending', 'needs_evidence', 'approved', 'rejected', 'duplicate')),
  duplicate_of      uuid references public.reports (id) on delete set null,
  incident_group    uuid not null,
  -- PRIVATE reporter details: never exposed by public views
  reporter_name     text not null,
  reporter_contact  text not null,
  hide_identity     boolean not null default true,
  consent           boolean not null check (consent),
  submitter_hash    text not null,
  moderator_note    text,
  public_summary    text,
  is_demo           boolean not null default false,
  created_at        timestamptz not null default now(),
  reviewed_at       timestamptz,
  reviewed_by       uuid references public.users (id) on delete set null
);
create index reports_bus_idx on public.reports (bus_id);
create index reports_status_idx on public.reports (status, created_at desc);
create index reports_district_idx on public.reports (district);
create index reports_incident_at_idx on public.reports (incident_at desc);
create index reports_group_idx on public.reports (incident_group);
create index reports_submitter_idx on public.reports (submitter_hash, registration);

create table public.report_violations (
  report_id       uuid not null references public.reports (id) on delete cascade,
  violation_code  text not null references public.violation_types (code),
  primary key (report_id, violation_code)
);
create index report_violations_code_idx on public.report_violations (violation_code);

-- ---------- Evidence ----------
create table public.evidence (
  id                   uuid primary key default gen_random_uuid(),
  report_id            uuid references public.reports (id) on delete cascade, -- null while upload is pending
  kind                 text not null check (kind in ('image', 'video')),
  mime_type            text not null,
  size_bytes           bigint not null check (size_bytes > 0),
  storage_path         text not null unique,      -- private bucket
  public_path          text,                      -- public bucket, only after moderation
  is_public            boolean not null default false,
  redaction_confirmed  boolean not null default false,
  original_name        text not null,
  created_at           timestamptz not null default now(),
  constraint evidence_public_requires_redaction check (not is_public or redaction_confirmed)
);
create index evidence_report_idx on public.evidence (report_id);

-- ---------- Accidents ----------
create table public.accidents (
  id                    uuid primary key default gen_random_uuid(),
  title                 text not null,
  incident_type         text not null check (incident_type in ('accident', 'unsafe_driving', 'other')),
  district              text not null references public.districts (code),
  location              text not null,
  occurred_at           timestamptz not null,
  description           text not null,
  verification          text not null default 'unverified' check (verification in ('unverified', 'source_verified', 'officially_confirmed', 'disputed')),
  deaths                integer check (deaths >= 0),
  injuries              integer check (injuries >= 0),
  casualties_source_id  uuid,
  bus_id                uuid references public.buses (id) on delete set null,
  is_demo               boolean not null default false,
  created_at            timestamptz not null default now()
);
create index accidents_occurred_idx on public.accidents (occurred_at desc);
create index accidents_district_idx on public.accidents (district, occurred_at desc);

create table public.accident_sources (
  id            uuid primary key default gen_random_uuid(),
  accident_id   uuid not null references public.accidents (id) on delete cascade,
  url           text not null check (url ~ '^https?://'),
  publisher     text not null,
  title         text not null,
  published_at  timestamptz,
  is_official   boolean not null default false,
  created_at    timestamptz not null default now(),
  unique (accident_id, url)
);
create index accident_sources_accident_idx on public.accident_sources (accident_id);

alter table public.accidents
  add constraint accidents_casualties_source_fk
  foreign key (casualties_source_id) references public.accident_sources (id) on delete set null;

-- ---------- Escalation ----------
create table public.authority_complaints (
  id                  uuid primary key default gen_random_uuid(),
  bus_id              uuid not null references public.buses (id) on delete cascade,
  district            text not null references public.districts (code),
  body                text not null,
  report_ids          uuid[] not null,
  status              text not null default 'draft' check (status in ('draft', 'approved', 'sent', 'closed')),
  recipient_email     text,
  recipient_verified  boolean not null default false,
  sharing_basis       text,
  created_by          uuid not null references public.users (id),
  approved_by         uuid references public.users (id),
  created_at          timestamptz not null default now(),
  constraint complaint_approval_requirements check (
    status = 'draft' or (recipient_verified and recipient_email is not null and sharing_basis is not null and approved_by is not null)
  )
);
create index authority_complaints_bus_idx on public.authority_complaints (bus_id);

-- ---------- Corrections ----------
create table public.correction_requests (
  id                  uuid primary key default gen_random_uuid(),
  bus_id              uuid references public.buses (id) on delete set null,
  report_tracking_id  text,
  kind                text not null check (kind in ('correction', 'operator_response', 'removal', 'privacy')),
  requester_name      text not null,
  requester_contact   text not null,  -- PRIVATE
  message             text not null,
  status              text not null default 'open' check (status in ('open', 'resolved', 'rejected')),
  resolution_note     text,
  created_at          timestamptz not null default now()
);
create index correction_requests_status_idx on public.correction_requests (status, created_at desc);

-- ---------- Audit log (append-only) ----------
create table public.moderation_logs (
  id           uuid primary key default gen_random_uuid(),
  actor_id     uuid not null references public.users (id),
  actor_label  text not null,
  action       text not null,
  entity       text not null,
  entity_id    text not null,
  note         text,
  created_at   timestamptz not null default now()
);
create index moderation_logs_created_idx on public.moderation_logs (created_at desc);
create index moderation_logs_entity_idx on public.moderation_logs (entity, entity_id);

-- updated_at trigger for buses
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger buses_touch before update on public.buses for each row execute function public.touch_updated_at();

-- Audit log is append-only, even for the service role.
create or replace function public.forbid_log_mutation() returns trigger language plpgsql as $$
begin raise exception 'moderation_logs is append-only'; end $$;
create trigger moderation_logs_immutable before update or delete on public.moderation_logs
  for each row execute function public.forbid_log_mutation();

-- Create a profile row for every new auth user (role defaults to citizen).
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, display_name) values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', new.email))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
