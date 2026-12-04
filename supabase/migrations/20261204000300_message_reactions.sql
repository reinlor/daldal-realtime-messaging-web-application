create table if not exists public.message_reactions (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('❤️', '😂', '👍', '😮', '😢', '🎉')),
  created_at timestamptz not null default now(),
  unique (message_id, user_id, emoji)
);

create index if not exists message_reactions_conversation_message_idx
  on public.message_reactions (conversation_id, message_id);

alter table public.message_reactions enable row level security;
alter table public.message_reactions replica identity full;

grant select, insert, delete on public.message_reactions to authenticated;

drop policy if exists "Conversation members can read message reactions"
  on public.message_reactions;
create policy "Conversation members can read message reactions"
  on public.message_reactions
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.conversation_members cm
      where cm.conversation_id = message_reactions.conversation_id
        and cm.user_id = auth.uid()
    )
  );

drop policy if exists "Conversation members can add their own reactions"
  on public.message_reactions;
create policy "Conversation members can add their own reactions"
  on public.message_reactions
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.conversation_members cm
      where cm.conversation_id = message_reactions.conversation_id
        and cm.user_id = auth.uid()
    )
    and exists (
      select 1
      from public.messages m
      where m.id = message_reactions.message_id
        and m.conversation_id = message_reactions.conversation_id
    )
  );

drop policy if exists "Users can remove their own message reactions"
  on public.message_reactions;
create policy "Users can remove their own message reactions"
  on public.message_reactions
  for delete
  to authenticated
  using (
    user_id = auth.uid()
    and exists (
      select 1
      from public.conversation_members cm
      where cm.conversation_id = message_reactions.conversation_id
        and cm.user_id = auth.uid()
    )
  );

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'message_reactions'
  ) then
    alter publication supabase_realtime add table public.message_reactions;
  end if;
end;
$$;
