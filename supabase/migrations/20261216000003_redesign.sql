-- LAGAAM redesign: reporter involvement, prior complaint status, and the
-- moderated "Shabaash Bus" good-deeds wall.

alter table public.reports
  add column if not exists involvement text not null default 'witness'
    check (involvement in ('witness', 'affected')),
  add column if not exists complaint_filed text not null default 'unknown'
    check (complaint_filed in ('police', 'rto', 'settled', 'none', 'unknown'));

create table if not exists public.good_deeds (
  id                uuid primary key default gen_random_uuid(),
  bus_id            uuid not null references public.buses (id) on delete cascade,
  registration      text not null,
  operator          text,
  district          text not null references public.districts (code),
  location          text not null check (char_length(location) between 3 and 200),
  deeds             text[] not null check (cardinality(deeds) between 1 and 8),
  note              text not null check (char_length(note) between 10 and 600),
  reporter_name     text not null,
  reporter_contact  text not null,          -- PRIVATE
  submitter_hash    text not null,
  status            text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  is_demo           boolean not null default false,
  created_at        timestamptz not null default now()
);
create index if not exists good_deeds_status_idx on public.good_deeds (status, created_at desc);
create index if not exists good_deeds_submitter_idx on public.good_deeds (submitter_hash, registration);

alter table public.good_deeds enable row level security;
-- Staff manage everything; the public sees approved rows only through the view below
-- (the base table holds private contact details).
create policy "staff manage good deeds" on public.good_deeds for all using (public.is_staff()) with check (public.is_staff());

create or replace view public.public_good_deeds with (security_barrier = true) as
  select g.id, g.bus_id, g.registration, g.operator, g.district, g.location, g.deeds, g.note,
         split_part(g.reporter_name, ' ', 1) as reporter_label, g.is_demo, g.created_at
  from public.good_deeds g
  where g.status = 'approved';
grant select on public.public_good_deeds to anon, authenticated;

-- Expose the new report fields on the public view.
create or replace view public.public_reports with (security_barrier = true) as
  select r.tracking_id, r.bus_id, r.registration, r.district, r.location, r.incident_at,
         coalesce(r.public_summary, '') as summary,
         case when r.hide_identity then null else split_part(r.reporter_name, ' ', 1) end as reporter_label,
         r.is_demo,
         array(select rv.violation_code from public.report_violations rv where rv.report_id = r.id) as violations,
         r.involvement,
         r.complaint_filed
  from public.reports r
  where r.status = 'approved';
grant select on public.public_reports to anon, authenticated;
