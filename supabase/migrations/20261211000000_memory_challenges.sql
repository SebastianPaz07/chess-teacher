-- Retos de memoria: de posiciones y de jugadas
alter table public.challenges drop constraint if exists challenges_kind_check;
alter table public.challenges add constraint challenges_kind_check check (kind in ('puzzles', 'rush', 'posiciones', 'jugadas'));
