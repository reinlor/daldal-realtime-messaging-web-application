// Copyright 2026 Rehneil Lor, Jordan Colinco
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

"use client";

import { SubmitEvent, use, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Info,
  Menu,
  MessageSquareHeart,
  Paperclip,
  SendHorizontal,
  SmilePlus,
  Users,
} from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarBadge } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useSidebar } from "@/context/SidebarContext";
import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/client";

interface DBMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  read_at: string | null;
}

interface DBReaction {
  id: string;
  conversation_id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

const QUICK_REACTIONS = ["❤️", "😂", "👍", "😮", "😢", "🎉"] as const;
type QuickReaction = (typeof QUICK_REACTIONS)[number];

interface ReactionGroup {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

interface ChatPageProps {
  params: Promise<{ chatId: string }>;
}

function formatLastSeen(lastSeen: string) {
  const elapsedSeconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(lastSeen).getTime()) / 1000),
  );

  if (elapsedSeconds < 60) return "just now";

  const formatter = new Intl.RelativeTimeFormat(undefined, {
    numeric: "auto",
  });

  if (elapsedSeconds < 60 * 60) {
    return formatter.format(-Math.floor(elapsedSeconds / 60), "minute");
  }
  if (elapsedSeconds < 24 * 60 * 60) {
    return formatter.format(-Math.floor(elapsedSeconds / (60 * 60)), "hour");
  }
  if (elapsedSeconds < 7 * 24 * 60 * 60) {
    return formatter.format(-Math.floor(elapsedSeconds / (24 * 60 * 60)), "day");
  }

  return new Date(lastSeen).toLocaleDateString();
}

export default function ChatRoomPage({ params }: ChatPageProps) {
  const { chatId } = use(params);
  const [supabase] = useState(() => createClient());
  const { setIsSidebarOpen, chats } = useSidebar();

  const [messages, setMessages] = useState<DBMessage[]>([]);
  const [reactions, setReactions] = useState<DBReaction[]>([]);
  const [draft, setDraft] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sendError, setSendError] = useState("");
  const [reactionError, setReactionError] = useState("");
  const [pendingReactions, setPendingReactions] = useState<Set<string>>(
    () => new Set(),
  );
  const [activeReactionPicker, setActiveReactionPicker] = useState<string | null>(
    null,
  );
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [attachNotice, setAttachNotice] = useState(false);
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const pendingReactionKeysRef = useRef(new Set<string>());

  const reactionGroupsByMessage = useMemo(() => {
    const groupsByMessage = new Map<string, Map<string, ReactionGroup>>();

    for (const reaction of reactions) {
      let groups = groupsByMessage.get(reaction.message_id);
      if (!groups) {
        groups = new Map();
        groupsByMessage.set(reaction.message_id, groups);
      }

      const group = groups.get(reaction.emoji);
      if (group) {
        group.count += 1;
        group.reactedByMe ||= reaction.user_id === currentUserId;
      } else {
        groups.set(reaction.emoji, {
          emoji: reaction.emoji,
          count: 1,
          reactedByMe: reaction.user_id === currentUserId,
        });
      }
    }

    const result = new Map<string, ReactionGroup[]>();
    for (const [messageId, groups] of groupsByMessage) {
      result.set(messageId, [...groups.values()]);
    }
    return result;
  }, [currentUserId, reactions]);

  const activeChat = chats.find((chat) => chat.id === chatId) ?? null;
  const chatTitle = activeChat?.name ?? "Chat Room";
  const presenceLabel = !activeChat
    ? "Direct message"
    : activeChat.isGroup
      ? "Group conversation"
      : activeChat.isOnline
        ? "Online"
        : activeChat.lastSeen
          ? `Last seen ${formatLastSeen(activeChat.lastSeen)}`
          : "Offline";

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // 1. Fetch current user ID and initial messages
  useEffect(() => {
    let isMounted = true;

    async function initChat() {
      setIsLoading(true);
      setSendError("");
      setReactionError("");
      setReactions([]);
      setActiveReactionPicker(null);

      // Get authenticated user
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (isMounted && user) setCurrentUserId(user.id);

      // Fetch message history for this conversation
      const [messageResult, reactionResult] = await Promise.all([
        supabase
          .from("messages")
          .select("*")
          .eq("conversation_id", chatId)
          .order("created_at", { ascending: true }),
        supabase
          .from("message_reactions")
          .select("id, conversation_id, message_id, user_id, emoji, created_at")
          .eq("conversation_id", chatId),
      ]);

      if (!isMounted) return;

      const { data, error } = messageResult;
      if (error) {
        console.error("Failed to fetch messages:", error.message);
      } else {
        setMessages((data || []) as DBMessage[]);
        if (user) {
          const { error: readError } = await supabase.rpc("mark_conversation_messages_read", {
            target_conversation_id: chatId,
          });
          if (!readError) {
            const readAt = new Date().toISOString();
            setMessages((current) => current.map((message) =>
              message.sender_id !== user.id && !message.read_at
                ? { ...message, read_at: readAt }
                : message,
            ));
          }
        }
      }

      if (reactionResult.error) {
        console.error(
          "Failed to fetch message reactions:",
          reactionResult.error.message,
        );
      } else {
        setReactions((reactionResult.data || []) as DBReaction[]);
      }
      setIsLoading(false);
    }

    initChat();
    return () => {
      isMounted = false;
    };
  }, [chatId, supabase]);

  // Typing uses ephemeral broadcast events, while read receipts are persisted.
  useEffect(() => {
    const typingChannel = supabase
      .channel(`room:${chatId}`)
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload?.userId === currentUserId) return;
        setIsOtherTyping(true);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setIsOtherTyping(false), 2500);
      })
      .on("broadcast", { event: "typing_stop" }, ({ payload }) => {
        if (payload?.userId !== currentUserId) setIsOtherTyping(false);
      })
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${chatId}`,
        },
        (payload) => {
          const newMessage = payload.new as DBMessage;
          setMessages((prev) =>
            prev.some((msg) => msg.id === newMessage.id)
              ? prev
              : [...prev, newMessage],
          );
          if (newMessage.sender_id !== currentUserId) {
            void supabase.rpc("mark_conversation_messages_read", {
              target_conversation_id: chatId,
            });
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${chatId}`,
        },
        ({ new: updated }) => {
          const message = updated as DBMessage;
          setMessages((prev) => prev.map((item) => item.id === message.id ? { ...item, read_at: message.read_at } : item));
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "message_reactions",
          filter: `conversation_id=eq.${chatId}`,
        },
        ({ new: inserted }) => {
          const reaction = inserted as DBReaction;
          setReactions((current) =>
            current.some((item) => item.id === reaction.id)
              ? current
              : [...current, reaction],
          );
        },
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "message_reactions",
          filter: `conversation_id=eq.${chatId}`,
        },
        ({ old: deleted }) => {
          const reaction = deleted as Partial<DBReaction>;
          setReactions((current) =>
            current.filter((item) =>
              reaction.id
                ? item.id !== reaction.id
                : item.message_id !== reaction.message_id ||
                  item.user_id !== reaction.user_id ||
                  item.emoji !== reaction.emoji,
            ),
          );
        },
      )
      .subscribe();
    typingChannelRef.current = typingChannel;

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (typingStopRef.current) clearTimeout(typingStopRef.current);
      setIsOtherTyping(false);
      typingChannelRef.current = null;
      supabase.removeChannel(typingChannel);
    };
  }, [chatId, currentUserId, supabase]);

  // Auto-scroll whenever messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 3. Send Message Handler
  const sendMessage = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !currentUserId) return;

    setSendError("");
    setDraft("");

    const { error } = await supabase.from("messages").insert({
      conversation_id: chatId,
      sender_id: currentUserId,
      content: text,
    });

    if (error) {
      console.error("Failed to send message:", error.message);
      setDraft(text);
      setSendError(error.message || "Could not send message.");
    } else {
      if (typingStopRef.current) clearTimeout(typingStopRef.current);
      if (typingChannelRef.current && currentUserId) {
        void typingChannelRef.current.send({
          type: "broadcast",
          event: "typing_stop",
          payload: { userId: currentUserId },
        });
      }
    }
  };

  const toggleReaction = async (messageId: string, emoji: QuickReaction) => {
    if (!currentUserId) return;

    const pendingKey = `${messageId}:${emoji}`;
    if (pendingReactionKeysRef.current.has(pendingKey)) return;
    pendingReactionKeysRef.current.add(pendingKey);
    setPendingReactions((current) => new Set(current).add(pendingKey));
    setReactionError("");

    const alreadyReacted = reactions.some(
      (reaction) =>
        reaction.message_id === messageId &&
        reaction.user_id === currentUserId &&
        reaction.emoji === emoji,
    );

    try {
      if (alreadyReacted) {
        const { error } = await supabase
          .from("message_reactions")
          .delete()
          .eq("conversation_id", chatId)
          .eq("message_id", messageId)
          .eq("user_id", currentUserId)
          .eq("emoji", emoji);

        if (error) throw error;

        setReactions((current) =>
          current.filter(
            (reaction) =>
              !(
                reaction.message_id === messageId &&
                reaction.user_id === currentUserId &&
                reaction.emoji === emoji
              ),
          ),
        );
      } else {
        const { data, error } = await supabase
          .from("message_reactions")
          .insert({
            conversation_id: chatId,
            message_id: messageId,
            user_id: currentUserId,
            emoji,
          })
          .select("id, conversation_id, message_id, user_id, emoji, created_at")
          .single();

        if (error) throw error;

        if (data) {
          const reaction = data as DBReaction;
          setReactions((current) =>
            current.some((item) => item.id === reaction.id)
              ? current
              : [...current, reaction],
          );
        }
      }
    } catch (error) {
      console.error("Failed to update message reaction:", error);
      setReactionError("Could not save your reaction. Please try again.");
    } finally {
      pendingReactionKeysRef.current.delete(pendingKey);
      setPendingReactions((current) => {
        const next = new Set(current);
        next.delete(pendingKey);
        return next;
      });
    }
  };

  const handleDraftChange = (value: string) => {
    setDraft(value);
    const channel = typingChannelRef.current;
    if (!channel || !currentUserId) return;

    if (value.trim()) {
      void channel.send({ type: "broadcast", event: "typing", payload: { userId: currentUserId } });
      if (typingStopRef.current) clearTimeout(typingStopRef.current);
      typingStopRef.current = setTimeout(() => {
        void channel.send({ type: "broadcast", event: "typing_stop", payload: { userId: currentUserId } });
      }, 1200);
    } else {
      void channel.send({ type: "broadcast", event: "typing_stop", payload: { userId: currentUserId } });
    }
  };

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col bg-background">
      {/* Header */}
      <header className="flex h-19 shrink-0 items-center justify-between border-b border-border bg-background px-4 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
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

          <span className="relative shrink-0">
            <Avatar chat={activeChat} name={chatTitle} small />
            {activeChat?.isOnline ? (
              <AvatarBadge
                className="size-2.5"
                aria-label="Online status indicator"
              />
            ) : null}
          </span>

          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold tracking-tight sm:text-base">
              {chatTitle}
            </h2>
            <p className="truncate text-xs text-muted-foreground">
              {isOtherTyping
                ? "Typing…"
                : presenceLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            iconOnly
            title="Conversation info"
            onClick={() => setIsInfoOpen(true)}
            leftIcon={<Info className="h-5 w-5" />}
          >
            <span className="sr-only">Conversation info</span>
          </Button>
        </div>
      </header>

      {/* Message History Feed */}
      <section
        aria-label="Messages"
        aria-busy={isLoading || undefined}
        className="flex-1 overflow-y-auto bg-(--daldal-surface-soft) px-4 py-6 sm:px-8"
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-2">
          {reactionError ? (
            <Alert variant="destructive" role="alert">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{reactionError}</AlertDescription>
            </Alert>
          ) : null}
          {isLoading ? (
            <div className="space-y-4">
              <p className="text-center text-xs text-muted-foreground">
                Loading messages...
              </p>
              <div className="flex justify-start">
                <Skeleton className="h-12 w-56 rounded-2xl rounded-bl-sm" />
              </div>
              <div className="flex justify-end">
                <Skeleton className="h-12 w-48 rounded-2xl rounded-br-sm" />
              </div>
              <div className="flex justify-start">
                <Skeleton className="h-16 w-64 rounded-2xl rounded-bl-sm" />
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto my-8 flex max-w-xs flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-8 text-center shadow-2xs">
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <MessageSquareHeart className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-sm font-medium text-foreground">
                No messages yet. Say hello!
              </p>
            </div>
          ) : (
            messages.map((message, index) => {
              const isSent = message.sender_id === currentUserId;
              const prevMessage = messages[index - 1];
              const nextMessage = messages[index + 1];
              const isNewGroup =
                !prevMessage || prevMessage.sender_id !== message.sender_id;
              const isEndOfGroup =
                !nextMessage || nextMessage.sender_id !== message.sender_id;
              const reactionGroups =
                reactionGroupsByMessage.get(message.id) ?? [];
              const pickerIsOpen = activeReactionPicker === message.id;

              const quickReactionButtons = (
                <>
                  {QUICK_REACTIONS.map((emoji) => {
                    const selected = reactionGroups.some(
                      (group) => group.emoji === emoji && group.reactedByMe,
                    );
                    const isPending = pendingReactions.has(
                      `${message.id}:${emoji}`,
                    );

                    return (
                      <button
                        key={emoji}
                        type="button"
                        aria-label={`React with ${emoji}`}
                        aria-pressed={selected}
                        title={`React with ${emoji}`}
                        disabled={!currentUserId || isPending}
                        onClick={() => {
                          void toggleReaction(message.id, emoji);
                          setActiveReactionPicker(null);
                        }}
                        className={cn(
                          "flex size-8 cursor-pointer items-center justify-center rounded-lg text-base transition hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-wait disabled:opacity-50",
                          selected ? "bg-accent" : null,
                        )}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                </>
              );

              const formattedTime = new Date(
                message.created_at,
              ).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <article
                  key={message.id}
                  className={cn(
                    "flex items-end gap-2",
                    isSent ? "justify-end" : "justify-start",
                    isNewGroup && index > 0 ? "mt-3" : null,
                  )}
                >
                  <div
                    className={cn(
                      "group/message relative flex max-w-[78%] flex-col sm:max-w-[65%]",
                      isSent ? "items-end" : "items-start",
                    )}
                  >
                    <div className="relative">
                      <div
                        className={cn(
                          "rounded-2xl px-4 py-2.5 text-sm leading-6 break-words whitespace-pre-wrap",
                          isSent
                            ? "rounded-br-md bg-primary text-primary-foreground shadow-2xs"
                            : "rounded-bl-md border border-border bg-card text-card-foreground shadow-2xs",
                        )}
                      >
                        {message.content}
                      </div>
                      {currentUserId ? (
                        <div
                          aria-label="Quick reactions"
                          className={cn(
                            "pointer-events-none absolute -top-11 z-10 hidden items-center gap-0.5 rounded-xl border border-border bg-card p-1 shadow-md opacity-0 transition-opacity group-hover/message:pointer-events-auto group-hover/message:opacity-100 group-focus-within/message:pointer-events-auto group-focus-within/message:opacity-100 [@media(hover:hover)]:flex",
                            isSent ? "right-0" : "left-0",
                          )}
                        >
                          {quickReactionButtons}
                        </div>
                      ) : null}
                    </div>

                    {pickerIsOpen && currentUserId ? (
                      <div
                        aria-label="Quick reactions"
                        className={cn(
                          "absolute -top-11 z-10 flex items-center gap-0.5 rounded-xl border border-border bg-card p-1 shadow-md [@media(hover:hover)]:hidden",
                          isSent ? "right-0" : "left-0",
                        )}
                      >
                        {quickReactionButtons}
                      </div>
                    ) : null}

                    {reactionGroups.length > 0 || currentUserId ? (
                      <div
                        className={cn(
                          "mt-1 flex min-h-7 flex-wrap items-center gap-1",
                          isSent ? "justify-end" : "justify-start",
                        )}
                      >
                        {reactionGroups.map((group) => (
                          <button
                            key={group.emoji}
                            type="button"
                            aria-label={`${group.emoji}, ${group.count} ${group.count === 1 ? "reaction" : "reactions"}${group.reactedByMe ? ", reacted by you" : ""}`}
                            aria-pressed={group.reactedByMe}
                            title={`${group.count} ${group.count === 1 ? "reaction" : "reactions"}${group.reactedByMe ? " including yours" : ""}`}
                            disabled={
                              pendingReactions.has(
                                `${message.id}:${group.emoji}`,
                              ) || !QUICK_REACTIONS.includes(group.emoji as QuickReaction)
                            }
                            onClick={() =>
                              QUICK_REACTIONS.includes(
                                group.emoji as QuickReaction,
                              ) &&
                              void toggleReaction(
                                message.id,
                                group.emoji as QuickReaction,
                              )
                            }
                            className={cn(
                              "inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2 text-xs transition hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-default",
                              group.reactedByMe
                                ? "border-(--daldal-border-strong) bg-primary/50"
                                : "border-border bg-card",
                            )}
                          >
                            <span aria-hidden="true">{group.emoji}</span>
                            <span>{group.count}</span>
                          </button>
                        ))}
                        <button
                          type="button"
                          aria-label={
                            pickerIsOpen
                              ? "Close reaction picker"
                              : "Add a reaction"
                          }
                          aria-expanded={pickerIsOpen}
                          onClick={() =>
                            setActiveReactionPicker((active) =>
                              active === message.id ? null : message.id,
                            )
                          }
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [@media(hover:hover)]:hidden"
                        >
                          <SmilePlus className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : null}

                    {isEndOfGroup ? (
                      <div
                        className={cn(
                          "mt-1 flex items-center gap-1 text-[10px] text-muted-foreground",
                          isSent ? "justify-end" : null,
                        )}
                      >
                        <time>{formattedTime}</time>
                        {isSent ? (
                          <span className="inline-flex items-center" title={message.read_at ? "Read" : "Sent"}>
                            <Check className="h-3 w-3" aria-hidden="true" />
                            {message.read_at ? <Check className="-ml-2 h-3 w-3" aria-hidden="true" /> : null}
                            <span className="sr-only">{message.read_at ? "Read" : "Sent"}</span>
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </article>
              );
            })
          )}
          <div ref={messagesEndRef} />
          {isOtherTyping ? (
            <p className="px-2 pt-1 text-xs text-muted-foreground" aria-live="polite">
              {chatTitle} is typing…
            </p>
          ) : null}
        </div>
      </section>

      {/* Input Composer */}
      <footer className="border-t border-border bg-background px-4 py-4 sm:px-8">
        <div className="mx-auto max-w-3xl space-y-2.5">
          {sendError ? (
            <Alert variant="destructive" role="alert">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{sendError}</AlertDescription>
            </Alert>
          ) : null}

          {attachNotice ? (
            <p className="text-xs text-muted-foreground">
              File attachments are coming soon.
            </p>
          ) : null}

          <form onSubmit={sendMessage} className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="icon-lg"
              iconOnly
              title="File attachments coming soon"
              onClick={() => setAttachNotice((prev) => !prev)}
              leftIcon={<Paperclip className="h-5 w-5" />}
            >
              <span className="sr-only">Attach file</span>
            </Button>
            <div className="min-w-0 flex-1">
              <Input
                id="message-draft"
                aria-label="Write a message"
                value={draft}
                onChange={(e) => handleDraftChange(e.target.value)}
                placeholder="Write a message..."
                className="cursor-text rounded-xl px-4"
              />
            </div>
            <Button
              type="submit"
              size="icon-lg"
              iconOnly
              disabled={!draft.trim()}
              leftIcon={<SendHorizontal className="h-5 w-5" />}
            >
              <span className="sr-only">Send message</span>
            </Button>
          </form>
        </div>
      </footer>

      {/* Conversation Details Sheet */}
      <Sheet open={isInfoOpen} onOpenChange={setIsInfoOpen}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>Conversation info</SheetTitle>
            <SheetDescription>
              Details for this Daldal conversation.
            </SheetDescription>
          </SheetHeader>

          <div className="mt-6 flex flex-col items-center gap-3 text-center">
            <span className="relative">
              <Avatar chat={activeChat} name={chatTitle} size="lg" />
              {activeChat?.isOnline ? <AvatarBadge /> : null}
            </span>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">
                {chatTitle}
              </h3>
              <div className="flex items-center justify-center gap-2">
                <Badge variant="soft" className="gap-1">
                  {activeChat?.isGroup ? (
                    <>
                      <Users className="size-3" aria-hidden="true" />
                      <span>Group chat</span>
                    </>
                  ) : (
                    <span>Direct message</span>
                  )}
                </Badge>
                {!activeChat?.isGroup ? (
                  <Badge variant="outline">{presenceLabel}</Badge>
                ) : null}
              </div>
            </div>
          </div>

          <Separator className="my-6" />

          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-border bg-(--daldal-surface-soft) px-4 py-3">
              <dt className="text-muted-foreground">Messages loaded</dt>
              <dd className="font-semibold text-foreground">
                {messages.length}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-(--daldal-surface-soft) px-4 py-3">
              <dt className="shrink-0 text-muted-foreground">Conversation ID</dt>
              <dd className="truncate font-mono text-xs text-foreground">
                {chatId}
              </dd>
            </div>
          </dl>

          <SheetFooter>
            <SheetClose className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              Close
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </section>
  );
}
