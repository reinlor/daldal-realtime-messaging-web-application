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
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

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

revoke all on function public.search_conversation_messages(uuid, text) from public, anon;
grant execute on function public.search_conversation_messages(uuid, text) to authenticated;
