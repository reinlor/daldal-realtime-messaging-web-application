drop function if exists public.search_conversation_messages(uuid, text);

create or replace function public.search_conversation_messages(
  target_conversation_id uuid,
  search_text text,
  sender_filter text default 'all',
  created_after timestamptz default null
)
returns setof public.messages
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  normalized_query text := btrim(coalesce(search_text, ''));
  v_sender_filter text := coalesce(nullif(btrim(sender_filter), ''), 'all');
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if char_length(normalized_query) > 200 then
    raise exception 'Search query cannot exceed 200 characters';
  end if;
  if v_sender_filter not in ('all', 'you', 'them') then
    raise exception 'Invalid sender filter';
  end if;
  if normalized_query = '' then
    return;
  end if;

  return query
    with parsed_query as (
      select websearch_to_tsquery('english'::regconfig, normalized_query) as terms
    )
    select m.*
    from public.messages as m
    cross join parsed_query as q
    where m.conversation_id = target_conversation_id
      and m.deleted_at is null
      and exists (
        select 1 from public.conversation_members as cm
        where cm.conversation_id = target_conversation_id and cm.user_id = v_user_id
      )
      and (v_sender_filter = 'all'
        or (v_sender_filter = 'you' and m.sender_id = v_user_id)
        or (v_sender_filter = 'them' and m.sender_id <> v_user_id))
      and (created_after is null or m.created_at >= created_after)
      and to_tsvector('english'::regconfig, coalesce(m.content, '')) @@ q.terms
    order by ts_rank(to_tsvector('english'::regconfig, coalesce(m.content, '')), q.terms) desc,
      m.created_at desc
    limit 100;
end;
$$;

revoke all on function public.search_conversation_messages(uuid, text, text, timestamptz) from public, anon;
grant execute on function public.search_conversation_messages(uuid, text, text, timestamptz) to authenticated;
