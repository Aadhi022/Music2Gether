-- Run once in Supabase SQL Editor for host controls.
-- Safe to re-run: existing policies are replaced, not duplicated.

drop policy if exists "host removes members" on public.room_members;
create policy "host removes members" on public.room_members for delete
using (
  exists (
    select 1 from public.rooms r
    where r.id = room_id and r.host_id = auth.uid()
  )
);

drop policy if exists "host deletes room" on public.rooms;
create policy "host deletes room" on public.rooms for delete
using (auth.uid() = host_id);

grant delete on public.rooms to authenticated;
grant delete on public.room_members to authenticated;
