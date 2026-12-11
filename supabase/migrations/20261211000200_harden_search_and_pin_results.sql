create or replace function public.search_conversation_messages(
  target_conversation_id uuid,
  search_text text
)
returns setof public.messages
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  normalized_query text := pg_catalog.btrim(coalesce(search_text, ''));
begin
  if pg_catalog.char_length(normalized_query) > 200 then
    raise exception 'Search query cannot exceed 200 characters';
  end if;
  if normalized_query = '' then
    return;
  end if;

  return query
    with parsed_query as (
      select pg_catalog.websearch_to_tsquery(
        'english'::pg_catalog.regconfig,
        normalized_query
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
end;
$$;

drop function if exists public.set_message_pinned(uuid, boolean);
create function public.set_message_pinned(
  target_message_id uuid,
  should_pin boolean
)
returns table (pinned_at timestamptz, pinned_by uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_pinned_at timestamptz;
  updated_pinned_by uuid;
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
    )
  returning m.pinned_at, m.pinned_by
  into updated_pinned_at, updated_pinned_by;

  if not found then
    raise exception 'Message not found or cannot be pinned';
  end if;

  return query select updated_pinned_at, updated_pinned_by;
end;
$$;

revoke all on function public.search_conversation_messages(uuid, text) from public;
revoke all on function public.set_message_pinned(uuid, boolean) from public;
grant execute on function public.search_conversation_messages(uuid, text) to authenticated;
grant execute on function public.set_message_pinned(uuid, boolean) to authenticated;
