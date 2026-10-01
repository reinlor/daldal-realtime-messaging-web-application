"use client";

import { SubmitEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Menu, Search, SendHorizontal } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useSidebar } from "@/context/SidebarContext";
import { createClient } from "@/utils/supabase/client";

interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
}

export default function NewMessagePage() {
  const router = useRouter();
  const supabase = createClient();
  const { setIsSidebarOpen, refreshChats } = useSidebar();

  const [search, setSearch] = useState("");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selectedPerson, setSelectedPerson] = useState<Profile | null>(null);
  const [draft, setDraft] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isSending, setIsSending] = useState(false);

  // Get authenticated user ID
  useEffect(() => {
    async function getUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) setCurrentUserId(user.id);
    }
    getUser();
  }, []);

  // Query profiles based on search input
  useEffect(() => {
    async function searchProfiles() {
      if (!search.trim() || !currentUserId) {
        setProfiles([]);
        return;
      }

      setIsSearching(true);
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, avatar_url")
        .neq("id", currentUserId)
        .ilike("display_name", `%${search.trim()}%`)
        .limit(10);

      if (error) {
        console.error("Error searching profiles:", error.message);
      } else {
        setProfiles(data || []);
      }
      setIsSearching(false);
    }

    const timer = setTimeout(searchProfiles, 300);
    return () => clearTimeout(timer);
  }, [search, currentUserId]);

  // Find or Create Conversation & Send Message
  const sendMessage = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!selectedPerson || !text || !currentUserId || isSending) return;

    setIsSending(false);
    setIsSending(true);

    try {
      const { data: myMemberships } = await supabase
        .from("conversation_members")
        .select("conversation_id")
        .eq("user_id", currentUserId);

      let targetConversationId: string | null = null;

      if (myMemberships && myMemberships.length > 0) {
        const myConvIds = myMemberships.map((m) => m.conversation_id);

        const { data: recipientMemberships } = await supabase
          .from("conversation_members")
          .select("conversation_id")
          .eq("user_id", selectedPerson.id)
          .in("conversation_id", myConvIds);

        if (recipientMemberships && recipientMemberships.length > 0) {
          const sharedIds = recipientMemberships.map((r) => r.conversation_id);

          const { data: existingConv } = await supabase
            .from("conversations")
            .select("id")
            .in("id", sharedIds)
            .eq("is_group", false)
            .maybeSingle(); 

          if (existingConv) {
            targetConversationId = existingConv.id;
          }
        }
      }

      // Create conversation if it doesn't exist
      if (!targetConversationId) {
        const { data: newConv, error: convErr } = await supabase
          .from("conversations")
          .insert({ is_group: false })
          .select("id")
          .single();

        if (convErr || !newConv) throw convErr;
        targetConversationId = newConv.id;

        // Add both members
        const { error: memberErr } = await supabase
          .from("conversation_members")
          .insert([
            { conversation_id: targetConversationId, user_id: currentUserId },
            { conversation_id: targetConversationId, user_id: selectedPerson.id },
          ]);

        if (memberErr) throw memberErr;
      }

      // 4. Send message
      const { error: msgErr } = await supabase.from("messages").insert({
        conversation_id: targetConversationId,
        sender_id: currentUserId,
        content: text,
      });

      if (msgErr) throw msgErr;

      await refreshChats();
      setIsSidebarOpen(false);
      router.push(`/messages/${targetConversationId}`);
    } catch (err: unknown) {
      const error = err as Error;
      console.error("Failed to send message:", error.message);
      setIsSending(false);
    }
  };

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col">
      <header className="flex h-19 shrink-0 items-center gap-3 border-b border-(--daldal-border) px-4 sm:px-8">
        <Button
          type="button"
          aria-label="Open chats menu"
          onClick={() => setIsSidebarOpen(true)}
          variant="secondary"
          iconOnly
          className="h-10 min-h-10 w-10 cursor-pointer p-0 lg:hidden"
          leftIcon={<Menu className="h-5 w-5" />}
        >
          <span className="sr-only">Open chats menu</span>
        </Button>
        <h2 className="text-lg font-bold">New message</h2>
      </header>

      <div className="flex min-h-0 flex-1 flex-col">
        <section className="mx-auto flex w-full max-w-3xl min-h-0 flex-1 flex-col px-4 py-5 sm:px-8">
          <div className="flex items-start gap-3 border-b border-(--daldal-border) pb-4">
            <span className="pt-3 text-sm font-semibold text-(--daldal-text-muted)">
              To:
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {selectedPerson ? (
                <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-(--daldal-surface-soft-2) py-1 pl-2 pr-3 text-sm font-medium">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-(--daldal-primary) text-xs font-bold">
                    {selectedPerson.display_name.charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-40 truncate">
                    {selectedPerson.display_name}
                  </span>
                </span>
              ) : null}
              <div className="relative min-w-44 flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--daldal-text-muted)"
                  aria-hidden="true"
                />
                <Input
                  id="recipient-search"
                  aria-label="Search people"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search people by display name..."
                  className="h-11 cursor-text rounded-xl pl-10 pr-3"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between py-4">
            <h3 className="text-sm font-bold">People</h3>
            {selectedPerson ? (
              <button
                type="button"
                onClick={() => setSelectedPerson(null)}
                className="cursor-pointer text-xs font-semibold text-(--daldal-text-muted) hover:text-(--daldal-text)"
              >
                Change recipient
              </button>
            ) : null}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {isSearching ? (
              <p className="px-3 py-8 text-center text-sm text-(--daldal-text-muted)">
                Searching...
              </p>
            ) : profiles.length > 0 ? (
              <ul className="flex flex-col">
                {profiles.map((person) => {
                  const isSelected = selectedPerson?.id === person.id;

                  return (
                    <li key={person.id}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedPerson(person)}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-left transition ${isSelected
                            ? "bg-(--daldal-surface-soft-2)"
                            : "hover:bg-(--daldal-surface-soft)"
                          }`}
                      >
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-(--daldal-surface-soft-2) text-sm font-bold">
                          {person.display_name.charAt(0).toUpperCase()}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">
                            {person.display_name}
                          </span>
                        </span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${isSelected
                              ? "border-(--daldal-primary-active) bg-(--daldal-primary-active) text-(--daldal-text)"
                              : "border-(--daldal-border-strong)"
                            }`}
                        >
                          {isSelected ? <Check className="h-3 w-3" /> : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-3 py-8 text-center text-sm text-(--daldal-text-muted)">
                {search.trim()
                  ? `No people found for "${search}".`
                  : "Type a username above to find people."}
              </p>
            )}
          </div>
        </section>

        <footer className="border-t border-(--daldal-border) bg-(--daldal-surface) px-4 py-4 sm:px-8">
          <form
            onSubmit={sendMessage}
            className="mx-auto flex w-full max-w-3xl items-end gap-3"
          >
            <label className="sr-only" htmlFor="new-message-draft">
              Write a message
            </label>
            <textarea
              id="new-message-draft"
              rows={2}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={!selectedPerson || isSending}
              placeholder={
                selectedPerson
                  ? `Message ${selectedPerson.display_name}...`
                  : "Select a person to write a message"
              }
              className="min-h-11 min-w-0 flex-1 resize-y rounded-xl border border-(--daldal-border) bg-(--daldal-input-bg) px-4 py-3 text-sm text-(--daldal-text) outline-none transition placeholder:text-(--daldal-text-muted) focus:border-(--daldal-primary-active) focus:ring-4 focus:ring-(--daldal-primary) disabled:cursor-not-allowed disabled:opacity-60"
            />
            <Button
              type="submit"
              aria-label="Send message"
              title="Send message"
              iconOnly
              disabled={!selectedPerson || !draft.trim() || isSending}
              className="h-11 min-h-11 w-11 shrink-0 cursor-pointer p-0"
              leftIcon={<SendHorizontal className="h-5 w-5" />}
            >
              <span className="sr-only">
                {isSending ? "Sending..." : "Send message"}
              </span>
            </Button>
          </form>
        </footer>
      </div>
    </section>
  );
}