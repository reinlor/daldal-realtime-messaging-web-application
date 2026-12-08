"use client";

import { SubmitEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  Menu,
  Search,
  SendHorizontal,
  UserSearch,
  X,
} from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useSidebar } from "@/context/SidebarContext";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
}

export default function NewMessagePage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const { setIsSidebarOpen, refreshChats } = useSidebar();

  const [search, setSearch] = useState("");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selectedPerson, setSelectedPerson] = useState<Profile | null>(null);
  const [draft, setDraft] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState("");

  // Get authenticated user ID
  useEffect(() => {
    async function getUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) setCurrentUserId(user.id);
    }
    getUser();
  }, [supabase]);

  // Query profiles based on search input
  useEffect(() => {
    async function searchProfiles() {
      if (!search.trim() || !currentUserId) {
        setProfiles([]);
        setIsSearching(false);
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
  }, [search, currentUserId, supabase]);

  // Find or Create Conversation & Send Message
  const sendMessage = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!selectedPerson || !text || !currentUserId || isSending) return;

    setSendError("");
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
            {
              conversation_id: targetConversationId,
              user_id: selectedPerson.id,
            },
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
      setSendError(
        error?.message || "Failed to send your message. Please try again.",
      );
      setIsSending(false);
    }
  };

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-background">
      <header className="flex h-19 shrink-0 items-center gap-3 border-b border-border bg-background px-4 sm:px-8">
        <Button
          type="button"
          aria-label="Open chats menu"
          onClick={() => setIsSidebarOpen(true)}
          variant="secondary"
          size="icon"
          iconOnly
          className="lg:hidden"
          leftIcon={<Menu className="h-5 w-5" />}
        >
          <span className="sr-only">Open chats menu</span>
        </Button>
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold tracking-tight">New message</h2>
          <p className="truncate text-xs text-muted-foreground">
            Choose a person and start a conversation
          </p>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col">
        <section className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-4 py-5 sm:px-8">
          <div className="flex items-start gap-3 border-b border-border pb-4">
            <span className="pt-2.5 text-sm font-semibold text-muted-foreground">
              To:
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {selectedPerson ? (
                <Badge
                  variant="secondary"
                  className="max-w-full gap-2 border border-border py-1 pr-2 pl-1.5 text-sm font-medium"
                >
                  <Avatar
                    name={selectedPerson.display_name}
                    avatarUrl={selectedPerson.avatar_url}
                    small
                    className="h-6 w-6"
                  />
                  <span className="max-w-40 truncate">
                    {selectedPerson.display_name}
                  </span>
                  <button
                    type="button"
                    aria-label="Clear selected recipient"
                    onClick={() => setSelectedPerson(null)}
                    className="inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              ) : null}

              <div className="min-w-44 max-w-full flex-1">
                <Input
                  id="recipient-search"
                  aria-label="Search people"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search people by display name..."
                  startIcon={<Search />}
                  endAdornment={
                    search ? (
                      <button
                        type="button"
                        aria-label="Clear people search"
                        onClick={() => setSearch("")}
                        className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        <X className="size-3.5" aria-hidden="true" />
                      </button>
                    ) : null
                  }
                  className="cursor-text rounded-xl"
                />
              </div>
            </div>
          </div>

          <div className="flex min-h-14 items-center justify-between gap-2 py-4">
            <h3 className="text-sm font-bold tracking-tight">People</h3>
            {selectedPerson ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedPerson(null)}
                className="h-auto px-2 py-1 text-xs"
              >
                Change recipient
              </Button>
            ) : null}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {isSearching ? (
              <div className="flex flex-col gap-1">
                <p className="px-2 pb-1 text-xs text-muted-foreground">
                  Searching...
                </p>
                {Array.from({ length: 3 }).map((_, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 rounded-xl border border-transparent px-3 py-3"
                  >
                    <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
                    <Skeleton className="h-4 w-36 max-w-full" />
                  </div>
                ))}
              </div>
            ) : profiles.length > 0 ? (
              <ul className="flex flex-col gap-1">
                {profiles.map((person) => {
                  const isSelected = selectedPerson?.id === person.id;

                  return (
                    <li key={person.id}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedPerson(person)}
                        className={cn(
                          "flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                          isSelected
                            ? "border-border bg-accent shadow-2xs"
                            : "border-transparent hover:bg-(--daldal-surface-soft)",
                        )}
                      >
                        <Avatar
                          name={person.display_name}
                          avatarUrl={person.avatar_url}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-foreground">
                            {person.display_name}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-(--daldal-border-strong)",
                          )}
                        >
                          {isSelected ? (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          ) : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-(--daldal-surface-soft) px-4 py-10 text-center">
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <UserSearch className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="w-full max-w-full break-words [overflow-wrap:anywhere] text-sm text-muted-foreground">
                  {search.trim()
                    ? `No people found for "${search}".`
                    : "Type a username above to find people."}
                </p>
              </div>
            )}
          </div>
        </section>

        <footer className="shrink-0 border-t border-border bg-background px-4 py-4 sm:px-8">
          <div className="mx-auto w-full max-w-3xl min-w-0 space-y-3">
            {sendError ? (
              <Alert variant="destructive" role="alert">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{sendError}</AlertDescription>
              </Alert>
            ) : null}

            <form
              onSubmit={sendMessage}
              className="flex w-full items-end gap-3"
            >
              <label className="sr-only" htmlFor="new-message-draft">
                Write a message
              </label>
              <Textarea
                id="new-message-draft"
                rows={2}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    if (selectedPerson && draft.trim() && !isSending) {
                      event.currentTarget.form?.requestSubmit();
                    }
                  }
                }}
                disabled={!selectedPerson || isSending}
                placeholder={
                  selectedPerson
                    ? `Message ${selectedPerson.display_name}...`
                    : "Select a person to write a message"
                }
                className="min-h-11 min-w-0 flex-1 resize-y"
              />
              <Button
                type="submit"
                aria-label="Send message"
                title="Send message"
                size="icon-lg"
                iconOnly
                loading={isSending}
                disabled={!selectedPerson || !draft.trim() || isSending}
                leftIcon={<SendHorizontal className="h-5 w-5" />}
              >
                <span className="sr-only">
                  {isSending ? "Sending..." : "Send message"}
                </span>
              </Button>
            </form>
          </div>
        </footer>
      </div>
    </section>
  );
}
