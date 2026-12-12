-- Clients must advance read cursors through mark_conversation_read only.
revoke insert, update on public.conversation_read_states from public, anon, authenticated;

drop policy if exists "Users can insert their own conversation read states"
  on public.conversation_read_states;
drop policy if exists "Users can update their own conversation read states"
  on public.conversation_read_states;

-- Earlier backfills used shared message.read_at receipts, which do not identify
-- which conversation member read a message. Rebuild cursors from messages sent
-- by each member, the only historical evidence attributable to that member.
with latest_member_messages as (
  select
    cm.conversation_id,
    cm.user_id,
    m.id as message_id,
    m.created_at,
    row_number() over (
      partition by cm.conversation_id, cm.user_id
      order by m.created_at desc, m.id desc
    ) as row_number
  from public.conversation_members cm
  join public.messages m
    on m.conversation_id = cm.conversation_id
    and m.sender_id = cm.user_id
)
update public.conversation_read_states crs
set
  last_read_message_id = latest.message_id,
  last_read_at = latest.created_at,
  updated_at = now()
from latest_member_messages latest
where latest.row_number = 1
  and crs.conversation_id = latest.conversation_id
  and crs.user_id = latest.user_id;

delete from public.conversation_read_states crs
where not exists (
  select 1
  from public.messages m
  where m.conversation_id = crs.conversation_id
    and m.sender_id = crs.user_id
);
