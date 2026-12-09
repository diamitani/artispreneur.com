-- 057_artie_thread_agent.sql
-- Let Artie own threads: widen the agent_threads.agent_id check to include
-- 'artie' alongside the seven desk agents. Matches the live DB (applied
-- 2026-12-09). Reversible by restoring the previous list.

alter table public.agent_threads drop constraint agent_threads_agent_id_check;
alter table public.agent_threads add constraint agent_threads_agent_id_check
  check (agent_id = any (array['day-to-day','publishing','finance','pr','booking','legal','brand','artie']));
