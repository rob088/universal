-- V6 · Spielstand-Tabelle für das V6-Supabase-Projekt (Frankfurt, eu-central-1). Freigabe Robin 10.12.2026 10:20.
-- Einmal im SQL-Editor des Projekts ausführen. Jede Person sieht und schreibt nur ihren eigenen Stand (RLS).
create table if not exists public.spielstaende (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stand jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.spielstaende enable row level security;
create policy "eigener Stand lesen" on public.spielstaende for select to authenticated using ((select auth.uid()) = user_id);
create policy "eigener Stand anlegen" on public.spielstaende for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "eigener Stand ändern" on public.spielstaende for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- Auth-Einstellungen (im Dashboard): Anbieter nur Google; Redirect-URL = Vorschau-Adresse (GitHub Pages).
