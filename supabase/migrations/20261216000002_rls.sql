-- Row-level security. The Next.js server uses the service-role key (bypasses
-- RLS) and enforces roles in code; these policies are the second line of
-- defence for any request made with the anon key or a user JWT.

create or replace function public.is_staff() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.users where id = auth.uid() and role in ('moderator', 'admin'));
$$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.users where id = auth.uid() and role = 'admin');
$$;

alter table public.districts             enable row level security;
alter table public.violation_types       enable row level security;
alter table public.users                 enable row level security;
alter table public.buses                 enable row level security;
alter table public.reports               enable row level security;
alter table public.report_violations     enable row level security;
alter table public.evidence              enable row level security;
alter table public.accidents             enable row level security;
alter table public.accident_sources      enable row level security;
alter table public.authority_complaints  enable row level security;
alter table public.correction_requests   enable row level security;
alter table public.moderation_logs       enable row level security;

-- Public reference data
create policy "public read districts" on public.districts for select using (true);
create policy "public read violation types" on public.violation_types for select using (true);
create policy "admin manage districts" on public.districts for all using (public.is_admin()) with check (public.is_admin());
create policy "admin manage violation types" on public.violation_types for all using (public.is_admin()) with check (public.is_admin());

-- Users: see own profile; staff see all; only admins change roles
create policy "own profile" on public.users for select using (id = auth.uid() or public.is_staff());
create policy "admin manage users" on public.users for update using (public.is_admin()) with check (public.is_admin());

-- Buses: public only if at least one approved report exists
create policy "public read reviewed buses" on public.buses for select using (
  exists (select 1 from public.reports r where r.bus_id = buses.id and r.status = 'approved') or public.is_staff()
);
create policy "staff manage buses" on public.buses for all using (public.is_staff()) with check (public.is_staff());

-- Reports: NO public row access (contains private reporter data). Public reads go through public_reports view.
-- Citizens submit through the rate-limited API (service role), never directly.
create policy "staff read reports" on public.reports for select using (public.is_staff());
create policy "staff moderate reports" on public.reports for update using (public.is_staff()) with check (public.is_staff());

create policy "staff read report violations" on public.report_violations for select using (public.is_staff());

-- Evidence metadata: staff only; public files are served from the public bucket
create policy "staff manage evidence" on public.evidence for all using (public.is_staff()) with check (public.is_staff());

-- Accidents are public records
create policy "public read accidents" on public.accidents for select using (true);
create policy "public read accident sources" on public.accident_sources for select using (true);
create policy "staff manage accidents" on public.accidents for all using (public.is_staff()) with check (public.is_staff());
create policy "staff manage accident sources" on public.accident_sources for all using (public.is_staff()) with check (public.is_staff());

-- Escalation: admins only
create policy "admin complaints" on public.authority_complaints for all using (public.is_admin()) with check (public.is_admin());

-- Corrections: staff only (contains private contact)
create policy "staff corrections" on public.correction_requests for all using (public.is_staff()) with check (public.is_staff());

-- Audit log: staff read, insert as self only
create policy "staff read logs" on public.moderation_logs for select using (public.is_staff());
create policy "staff append logs" on public.moderation_logs for insert with check (public.is_staff() and actor_id = auth.uid());

-- Privacy-safe public projection of approved reports
create or replace view public.public_reports with (security_barrier = true) as
  select r.tracking_id, r.bus_id, r.registration, r.district, r.location, r.incident_at,
         coalesce(r.public_summary, '') as summary,
         case when r.hide_identity then null else split_part(r.reporter_name, ' ', 1) end as reporter_label,
         r.is_demo,
         array(select rv.violation_code from public.report_violations rv where rv.report_id = r.id) as violations
  from public.reports r
  where r.status = 'approved';
grant select on public.public_reports to anon, authenticated;

-- ---------- Storage ----------
insert into storage.buckets (id, name, public) values ('evidence-private', 'evidence-private', false)
  on conflict (id) do update set public = false;
insert into storage.buckets (id, name, public) values ('evidence-public', 'evidence-public', true)
  on conflict (id) do update set public = true;

create policy "staff read private evidence" on storage.objects for select
  using (bucket_id = 'evidence-private' and public.is_staff());
create policy "public read published evidence" on storage.objects for select
  using (bucket_id = 'evidence-public');
-- Writes happen only via server-issued signed upload URLs (private) or the service role (public).
