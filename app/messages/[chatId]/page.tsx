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

import { SubmitEvent, use, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Info,
  Menu,
  MessageSquareHeart,
  Paperclip,
  SendHorizontal,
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
}

interface ChatPageProps {
  params: Promise<{ chatId: string }>;
}

export default function ChatRoomPage({ params }: ChatPageProps) {
  const { chatId } = use(params);
  const [supabase] = useState(() => createClient());
  const { setIsSidebarOpen, chats } = useSidebar();

  const [messages, setMessages] = useState<DBMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sendError, setSendError] = useState("");
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [attachNotice, setAttachNotice] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeChat = chats.find((chat) => chat.id === chatId) ?? null;
  const chatTitle = activeChat?.name ?? "Chat Room";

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

      // Get authenticated user
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (isMounted && user) setCurrentUserId(user.id);

      // Fetch message history for this conversation
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", chatId)
        .order("created_at", { ascending: true });

      if (!isMounted) return;

      if (error) {
        console.error("Failed to fetch messages:", error.message);
      } else {
        setMessages(data || []);
      }
      setIsLoading(false);
    }

    initChat();
    return () => {
      isMounted = false;
    };
  }, [chatId, supabase]);

  // 2. Realtime WebSocket Subscription
  useEffect(() => {
    const channel = supabase
      .channel(`room:${chatId}`)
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
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [chatId, supabase]);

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
              {activeChat?.isGroup
                ? "Group conversation"
                : activeChat?.isOnline
                  ? "Online"
                  : "Direct message"}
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
                      "flex max-w-[78%] flex-col sm:max-w-[65%]",
                      isSent ? "items-end" : "items-start",
                    )}
                  >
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
                    {isEndOfGroup ? (
                      <div
                        className={cn(
                          "mt-1 flex items-center gap-1 text-[10px] text-muted-foreground",
                          isSent ? "justify-end" : null,
                        )}
                      >
                        <time>{formattedTime}</time>
                        {isSent ? (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </article>
              );
            })
          )}
          <div ref={messagesEndRef} />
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
                onChange={(e) => setDraft(e.target.value)}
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
                {activeChat?.isOnline ? (
                  <Badge variant="outline">Online</Badge>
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
