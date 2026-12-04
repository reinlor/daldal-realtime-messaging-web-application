alter table public.profiles
  add column if not exists last_seen timestamptz;

create or replace function public.record_contact_last_seen(target_user_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  recorded_at timestamptz;
begin
  if auth.uid() is null
    or target_user_id = auth.uid()
    or not exists (
      select 1
      from public.conversation_members target_member
      join public.conversation_members current_member
        on current_member.conversation_id = target_member.conversation_id
      where target_member.user_id = target_user_id
        and current_member.user_id = auth.uid()
    ) then
    raise exception 'You can only record last seen for a conversation contact';
  end if;

  update public.profiles
  set last_seen = now()
  where id = target_user_id
  returning last_seen into recorded_at;

  if recorded_at is null then
    raise exception 'Profile not found';
  end if;

  return recorded_at;
end;
$$;

revoke all on function public.record_contact_last_seen(uuid) from public;
grant execute on function public.record_contact_last_seen(uuid) to authenticated;

create or replace function public.record_own_last_seen()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  recorded_at timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  update public.profiles
  set last_seen = now()
  where id = auth.uid()
  returning last_seen into recorded_at;

  if recorded_at is null then
    raise exception 'Profile not found';
  end if;

  return recorded_at;
end;
$$;

revoke all on function public.record_own_last_seen() from public;
grant execute on function public.record_own_last_seen() to authenticated;

drop policy if exists "authenticated can read Daldal presence"
  on realtime.messages;
create policy "authenticated can read Daldal presence"
  on realtime.messages
  for select
  to authenticated
  using (
    realtime.topic() = 'daldal-presence'
    and realtime.messages.extension = 'presence'
  );

drop policy if exists "authenticated can publish Daldal presence"
  on realtime.messages;
create policy "authenticated can publish Daldal presence"
  on realtime.messages
  for insert
  to authenticated
  with check (
    realtime.topic() = 'daldal-presence'
    and realtime.messages.extension = 'presence'
  );
