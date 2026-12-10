-- Progreso completo de cada cuenta (lecciones, repasos, plan, ajustes…).
-- La app guarda aquí lo que antes vivía solo en el navegador. Cada quien ve y
-- escribe únicamente su fila. `version` evita que un dispositivo atrasado pise
-- lo que guardó otro.
create table if not exists public.user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;

drop policy if exists "datos: solo los míos" on public.user_data;
create policy "datos: solo los míos" on public.user_data
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on public.user_data from anon;
grant select, insert, update on public.user_data to authenticated;
