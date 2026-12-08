create or replace function public.edit_message(
  target_message_id uuid,
  new_content text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or new_content is null or length(trim(new_content)) = 0 then
    raise exception 'A signed-in user and non-empty message are required';
  end if;

  update public.messages m
  set content = trim(new_content), edited_at = now()
  where m.id = target_message_id
    and m.sender_id = auth.uid()
    and m.deleted_at is null
    and m.created_at > now() - interval '15 minutes'
    and exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = m.conversation_id and cm.user_id = auth.uid()
    );

  if not found then
    raise exception 'Message not found, outside the 15-minute edit window, or cannot be edited';
  end if;
end;
$$;

create or replace function public.delete_message_for_everyone(target_message_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  update public.messages m
  set content = 'This message was deleted', deleted_at = now()
  where m.id = target_message_id
    and m.sender_id = auth.uid()
    and m.deleted_at is null
    and m.created_at > now() - interval '15 minutes'
    and exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = m.conversation_id and cm.user_id = auth.uid()
    );

  if not found then
    raise exception 'Message not found, outside the 15-minute delete window, or cannot be deleted';
  end if;
end;
$$;

revoke all on function public.edit_message(uuid, text) from public;
revoke all on function public.delete_message_for_everyone(uuid) from public;
grant execute on function public.edit_message(uuid, text) to authenticated;
grant execute on function public.delete_message_for_everyone(uuid) to authenticated;
