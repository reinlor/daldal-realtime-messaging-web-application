-- Per-participant conversation read-state tracking and unread message counts

create table if not exists public.conversation_read_states (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  last_read_message_id uuid references public.messages(id) on delete set null,
  last_read_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index if not exists conversation_read_states_user_conv_idx
  on public.conversation_read_states (user_id, conversation_id);

create index if not exists messages_conversation_created_id_active_idx
  on public.messages (conversation_id, created_at, id)
  where deleted_at is null;

alter table public.conversation_read_states enable row level security;

grant select, insert, update on public.conversation_read_states to authenticated;

drop policy if exists "Users can read their own conversation read states"
  on public.conversation_read_states;
create policy "Users can read their own conversation read states"
  on public.conversation_read_states
  for select
  to authenticated
  using (
    user_id = auth.uid()
    and exists (
      select 1
      from public.conversation_members cm
      where cm.conversation_id = conversation_read_states.conversation_id
        and cm.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert their own conversation read states"
  on public.conversation_read_states;
create policy "Users can insert their own conversation read states"
  on public.conversation_read_states
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.conversation_members cm
      where cm.conversation_id = conversation_read_states.conversation_id
        and cm.user_id = auth.uid()
    )
    and (
      last_read_message_id is null
      or exists (
        select 1
        from public.messages m
        where m.id = conversation_read_states.last_read_message_id
          and m.conversation_id = conversation_read_states.conversation_id
      )
    )
  );

drop policy if exists "Users can update their own conversation read states"
  on public.conversation_read_states;
create policy "Users can update their own conversation read states"
  on public.conversation_read_states
  for update
  to authenticated
  using (
    user_id = auth.uid()
    and exists (
      select 1
      from public.conversation_members cm
      where cm.conversation_id = conversation_read_states.conversation_id
        and cm.user_id = auth.uid()
    )
  )
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.conversation_members cm
      where cm.conversation_id = conversation_read_states.conversation_id
        and cm.user_id = auth.uid()
    )
    and (
      last_read_message_id is null
      or exists (
        select 1
        from public.messages m
        where m.id = conversation_read_states.last_read_message_id
          and m.conversation_id = conversation_read_states.conversation_id
      )
    )
  );

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'conversation_read_states'
  ) then
    alter publication supabase_realtime add table public.conversation_read_states;
  end if;
end;
$$;

-- Backfill read states for pre-migration messages that were already read or sent by the participant
insert into public.conversation_read_states (
  conversation_id,
  user_id,
  last_read_message_id,
  last_read_at,
  updated_at
)
select
  cm.conversation_id,
  cm.user_id,
  latest_seen.id,
  latest_seen.created_at,
  now()
from public.conversation_members cm
cross join lateral (
  select m.id, m.created_at
  from public.messages m
  where m.conversation_id = cm.conversation_id
    and (m.sender_id = cm.user_id or m.read_at is not null)
  order by m.created_at desc, m.id desc
  limit 1
) as latest_seen
on conflict (conversation_id, user_id) do nothing;

create or replace function public.get_unread_conversation_counts()
returns table (
  conversation_id uuid,
  unread_count integer,
  last_read_message_id uuid,
  last_read_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  return query
    select
      cm.conversation_id,
      coalesce(
        (
          select count(*)::integer
          from public.messages m
          where m.conversation_id = cm.conversation_id
            and m.sender_id <> v_user_id
            and m.deleted_at is null
            and (
              rs.conversation_id is null
              or m.created_at > rs.last_read_at
              or (
                rs.last_read_message_id is not null
                and m.created_at = rs.last_read_at
                and m.id > rs.last_read_message_id
              )
            )
        ),
        0
      ) as unread_count,
      rs.last_read_message_id,
      rs.last_read_at
    from public.conversation_members cm
    left join public.conversation_read_states rs
      on rs.conversation_id = cm.conversation_id
      and rs.user_id = v_user_id
    where cm.user_id = v_user_id;
end;
$$;

create or replace function public.mark_conversation_read(
  target_conversation_id uuid,
  target_message_id uuid default null
)
returns table (
  last_read_message_id uuid,
  last_read_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_target_id uuid;
  v_target_at timestamptz;
  v_saved_id uuid;
  v_saved_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = v_user_id
  ) then
    raise exception 'Not a member of this conversation' using errcode = '42501';
  end if;

  if target_message_id is not null then
    select m.id, m.created_at
    into v_target_id, v_target_at
    from public.messages m
    where m.id = target_message_id
      and m.conversation_id = target_conversation_id;
  end if;

  if v_target_id is null then
    select m.id, m.created_at
    into v_target_id, v_target_at
    from public.messages m
    where m.conversation_id = target_conversation_id
    order by m.created_at desc, m.id desc
    limit 1;
  end if;

  if v_target_at is null then
    v_target_at := now();
  end if;

  insert into public.conversation_read_states as crs (
    conversation_id,
    user_id,
    last_read_message_id,
    last_read_at,
    updated_at
  )
  values (
    target_conversation_id,
    v_user_id,
    v_target_id,
    v_target_at,
    now()
  )
  on conflict (conversation_id, user_id) do update
  set
    last_read_message_id = case
      when excluded.last_read_at > crs.last_read_at then excluded.last_read_message_id
      when excluded.last_read_at = crs.last_read_at
        and excluded.last_read_message_id is not null
        and (
          crs.last_read_message_id is null
          or excluded.last_read_message_id > crs.last_read_message_id
        ) then excluded.last_read_message_id
      else crs.last_read_message_id
    end,
    last_read_at = greatest(crs.last_read_at, excluded.last_read_at),
    updated_at = now()
  returning
    crs.last_read_message_id,
    crs.last_read_at
  into v_saved_id, v_saved_at;

  if v_saved_at is not null then
    update public.messages m
    set read_at = now()
    where m.conversation_id = target_conversation_id
      and m.sender_id <> v_user_id
      and m.read_at is null
      and (
        m.created_at < v_saved_at
        or (v_saved_id is not null and m.created_at = v_saved_at and m.id <= v_saved_id)
      );
  end if;

  return query select v_saved_id, v_saved_at;
end;
$$;

revoke all on function public.get_unread_conversation_counts() from public, anon;
grant execute on function public.get_unread_conversation_counts() to authenticated;

revoke all on function public.mark_conversation_read(uuid, uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid, uuid) to authenticated;
