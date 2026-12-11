alter table public.messages
  add column if not exists pinned_at timestamptz,
  add column if not exists pinned_by uuid references auth.users(id) on delete set null;

create index if not exists messages_conversation_pinned_at_idx
  on public.messages (conversation_id, pinned_at desc)
  where pinned_at is not null;

create index if not exists messages_content_english_search_idx
  on public.messages using gin (
    pg_catalog.to_tsvector('english'::pg_catalog.regconfig, coalesce(content, ''))
  )
  where deleted_at is null;

create or replace function public.clear_pin_when_message_deleted()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.deleted_at is not null then
    new.pinned_at := null;
    new.pinned_by := null;
  end if;
  return new;
end;
$$;

revoke all on function public.clear_pin_when_message_deleted() from public;

drop trigger if exists clear_pin_when_message_deleted on public.messages;
create trigger clear_pin_when_message_deleted
  before update of deleted_at on public.messages
  for each row
  execute function public.clear_pin_when_message_deleted();

create or replace function public.search_conversation_messages(
  target_conversation_id uuid,
  search_text text
)
returns setof public.messages
language sql
stable
security definer
set search_path = ''
as $$
  with parsed_query as (
    select pg_catalog.websearch_to_tsquery(
      'english'::pg_catalog.regconfig,
      pg_catalog.btrim(search_text)
    ) as terms
  )
  select m.*
  from public.messages as m
  cross join parsed_query as q
  where m.conversation_id = target_conversation_id
    and m.deleted_at is null
    and exists (
      select 1
      from public.conversation_members as cm
      where cm.conversation_id = target_conversation_id
        and cm.user_id = auth.uid()
    )
    and pg_catalog.to_tsvector(
      'english'::pg_catalog.regconfig,
      coalesce(m.content, '')
    ) @@ q.terms
  order by
    pg_catalog.ts_rank(
      pg_catalog.to_tsvector(
        'english'::pg_catalog.regconfig,
        coalesce(m.content, '')
      ),
      q.terms
    ) desc,
    m.created_at desc
  limit 100;
$$;

create or replace function public.set_message_pinned(
  target_message_id uuid,
  should_pin boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  update public.messages as m
  set pinned_at = case when should_pin then now() else null end,
      pinned_by = case when should_pin then auth.uid() else null end
  where m.id = target_message_id
    and m.deleted_at is null
    and exists (
      select 1
      from public.conversation_members as cm
      where cm.conversation_id = m.conversation_id
        and cm.user_id = auth.uid()
    );

  if not found then
    raise exception 'Message not found or cannot be pinned';
  end if;
end;
$$;

revoke all on function public.search_conversation_messages(uuid, text) from public;
revoke all on function public.set_message_pinned(uuid, boolean) from public;
grant execute on function public.search_conversation_messages(uuid, text) to authenticated;
grant execute on function public.set_message_pinned(uuid, boolean) to authenticated;
