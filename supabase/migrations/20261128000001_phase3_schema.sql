-- Sankofa ComputeLab Phase 3: Cohort Persistence & Automated Office Rubric Schema
-- Compatible with Supabase Postgres and Neon Postgres

create table if not exists public.cohort_students (
  student_code text primary key,
  allocated_number text,
  first_name text not null default '',
  last_name text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.gate_submissions (
  student_code text primary key references public.cohort_students(student_code) on delete cascade,
  reference_id text,
  gate_score numeric not null default 0,
  gate_total numeric not null default 100,
  gate_percent numeric not null default 0,
  readiness_label text not null default 'Not Started',
  recovery_exempt boolean not null default false,
  top_leaks jsonb not null default '[]'::jsonb,
  leaks_addressed jsonb not null default '[]'::jsonb,
  overconfident_count integer not null default 0,
  reassessment_passed boolean not null default false,
  integrity_hold boolean not null default false,
  receipt_digest text,
  submitted_at timestamptz,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.topic_snapshots (
  student_code text not null references public.cohort_students(student_code) on delete cascade,
  topic_key text not null,
  completed_count integer not null default 0,
  total_count integer not null default 0,
  percent integer not null default 0,
  wave1_completed integer not null default 0,
  wave1_total integer not null default 0,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (student_code, topic_key)
);

create table if not exists public.office_artifacts (
  id text primary key,
  student_code text not null,
  course text not null default 'cpn5',
  context_tag text not null default 'general',
  rubric_id text not null default 'auto',
  file_name text not null,
  file_type text not null,
  byte_size integer not null default 0,
  sha256 text not null,
  receipt_reference_id text,
  blob_pathname text,
  blob_url text,
  rubric_score numeric not null default 0,
  rubric_max numeric not null default 0,
  rubric_percent integer not null default 0,
  evaluator_engine text not null default 'node-ooxml',
  rubric_checks jsonb not null default '[]'::jsonb,
  leak_warnings jsonb not null default '[]'::jsonb,
  changed_fact_checks jsonb not null default '[]'::jsonb,
  summary text not null default '',
  analysis_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_office_artifacts_student_created
  on public.office_artifacts (student_code, created_at desc);

create index if not exists idx_office_artifacts_sha256
  on public.office_artifacts (sha256);

create table if not exists public.lecturer_issues (
  id text primary key,
  student_code text not null,
  student_name text not null default 'Local Learner',
  course text not null default 'cpn5',
  issue_type text not null default 'general',
  priority text not null default 'normal',
  status text not null default 'open',
  subject text not null,
  details text not null,
  route text not null default 'feedback',
  replies jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_lecturer_issues_student_status
  on public.lecturer_issues (student_code, status, updated_at desc);

create table if not exists public.custom_pathways (
  student_code text primary key,
  leaks jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  note text not null default '',
  due_label text not null default 'Before next gate window',
  assigned_by text not null default 'Lead Lecturer',
  updated_at timestamptz not null default now()
);

create table if not exists public.gate_decisions (
  student_code text primary key,
  decision text not null default 'released',
  note text not null default '',
  decided_by text not null default 'Lead Lecturer',
  updated_at timestamptz not null default now()
);

create table if not exists public.lecturer_alerts (
  id text primary key,
  target_student_code text not null default 'ALL',
  severity text not null default 'info',
  title text not null,
  message text not null,
  created_by text not null default 'Lead Lecturer',
  dismissed_by jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.moderation_audit_log (
  id text primary key,
  actor text not null,
  action text not null,
  student_code text not null,
  detail text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_moderation_audit_created
  on public.moderation_audit_log (created_at desc);

create table if not exists public.lecturer_settings (
  id text primary key default 'default',
  lecturer_name text not null default 'Lead Lecturer',
  pin_hash text,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security across all exposed public tables
alter table public.cohort_students enable row level security;
alter table public.gate_submissions enable row level security;
alter table public.topic_snapshots enable row level security;
alter table public.office_artifacts enable row level security;
alter table public.lecturer_issues enable row level security;
alter table public.custom_pathways enable row level security;
alter table public.gate_decisions enable row level security;
alter table public.lecturer_alerts enable row level security;
alter table public.moderation_audit_log enable row level security;
alter table public.lecturer_settings enable row level security;

-- Strict Supabase policies using app_metadata claims (never user_metadata)
drop policy if exists "student_or_lecturer_cohort_students" on public.cohort_students;
create policy "student_or_lecturer_cohort_students" on public.cohort_students
  for select to authenticated
  using (
    ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'lecturer'
    or ((select auth.jwt()) -> 'app_metadata' ->> 'student_code') = student_code
  );

drop policy if exists "student_or_lecturer_office_artifacts" on public.office_artifacts;
create policy "student_or_lecturer_office_artifacts" on public.office_artifacts
  for select to authenticated
  using (
    ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'lecturer'
    or ((select auth.jwt()) -> 'app_metadata' ->> 'student_code') = student_code
  );

drop policy if exists "student_or_lecturer_pathways" on public.custom_pathways;
create policy "student_or_lecturer_pathways" on public.custom_pathways
  for select to authenticated
  using (
    ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'lecturer'
    or ((select auth.jwt()) -> 'app_metadata' ->> 'student_code') = student_code
  );

drop policy if exists "student_or_lecturer_decisions" on public.gate_decisions;
create policy "student_or_lecturer_decisions" on public.gate_decisions
  for select to authenticated
  using (
    ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'lecturer'
    or ((select auth.jwt()) -> 'app_metadata' ->> 'student_code') = student_code
  );

drop policy if exists "student_or_lecturer_alerts" on public.lecturer_alerts;
create policy "student_or_lecturer_alerts" on public.lecturer_alerts
  for select to authenticated
  using (
    ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'lecturer'
    or target_student_code = 'ALL'
    or ((select auth.jwt()) -> 'app_metadata' ->> 'student_code') = target_student_code
  );
