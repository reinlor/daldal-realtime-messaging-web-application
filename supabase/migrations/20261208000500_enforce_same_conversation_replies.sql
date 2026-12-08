-- Clear any invalid reply links before enforcing the same-conversation rule.
update public.messages as replies
set reply_to_message_id = null
from public.messages as targets
where replies.reply_to_message_id = targets.id
  and replies.conversation_id is distinct from targets.conversation_id;

create or replace function public.enforce_message_reply_same_conversation()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  target_conversation_id uuid;
begin
  if new.reply_to_message_id is not null then
    select target.conversation_id
    into target_conversation_id
    from public.messages as target
    where target.id = new.reply_to_message_id
    for update;

    if found and target_conversation_id is distinct from new.conversation_id then
      raise exception 'A reply target must belong to the same conversation.'
        using errcode = '23514';
    end if;
  end if;

  if tg_op = 'UPDATE'
    and new.conversation_id is distinct from old.conversation_id
    and exists (
      select 1
      from public.messages as replies
      where replies.reply_to_message_id = new.id
        and replies.conversation_id is distinct from new.conversation_id
    ) then
    raise exception 'A message with replies cannot be moved to another conversation.'
      using errcode = '23514';
  end if;

  return new;
end;
$function$;

revoke all on function public.enforce_message_reply_same_conversation() from public, anon, authenticated;

drop trigger if exists messages_reply_same_conversation on public.messages;
create trigger messages_reply_same_conversation
  before insert or update of reply_to_message_id, conversation_id
  on public.messages
  for each row
  execute function public.enforce_message_reply_same_conversation();
