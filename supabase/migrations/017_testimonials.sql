-- Testimonials: clients share their experience after a completed session (from their Sanctuary), or
-- Shane adds one he received elsewhere. Nothing appears publicly until it is approved.
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  detail text check (detail is null or char_length(detail) <= 80),      -- e.g. "Tarot reading"
  quote text not null check (char_length(quote) between 10 and 1200),
  rating smallint check (rating is null or rating between 1 and 5),
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  featured boolean not null default false,
  source text not null default 'client' check (source in ('client', 'admin')),
  client_id uuid references public.clients(id) on delete set null,
  appointment_id uuid references public.appointments(id) on delete set null,
  consent boolean not null default false,
  created_at timestamptz not null default now(),
  approved_at timestamptz
);
-- One testimonial per session.
create unique index if not exists testimonials_appointment_uniq on public.testimonials(appointment_id) where appointment_id is not null;
create index if not exists testimonials_public_idx on public.testimonials(status, featured desc, approved_at desc);

alter table public.testimonials enable row level security;
revoke all on public.testimonials from anon, authenticated;
