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

import { SubmitEvent, useState, useEffect, useRef, use } from "react";
import { Check, Info, Menu, Paperclip, SendHorizontal } from "lucide-react";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Avatar } from "@/components/ui/Avatar";
import { useSidebar } from "@/context/SidebarContext";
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
  const supabase = createClient();
  const { setIsSidebarOpen } = useSidebar();

  const [messages, setMessages] = useState<DBMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // 1. Fetch current user ID and initial messages
  useEffect(() => {
    async function initChat() {
      setIsLoading(true);

      // Get authenticated user
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setCurrentUserId(user.id);

      // Fetch message history for this conversation
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", chatId)
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Failed to fetch messages:", error.message);
      } else {
        setMessages(data || []);
      }
      setIsLoading(false);
    }

    initChat();
  }, [chatId]);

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
          setMessages((prev) => [...prev, newMessage]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [chatId]);

  // Auto-scroll whenever messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 3. Send Message Handler
  const sendMessage = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !currentUserId) return;

    setDraft("");

    const { error } = await supabase.from("messages").insert({
      conversation_id: chatId,
      sender_id: currentUserId,
      content: text,
    });

    if (error) {
      console.error("Failed to send message:", error.message);
    }
  };

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col">
      {/* Header */}
      <header className="flex h-19 shrink-0 items-center justify-between border-b border-(--daldal-border) px-4 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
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
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold sm:text-base">
              Chat Room
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            iconOnly
            className="h-10 min-h-10 w-10 cursor-pointer p-0"
            leftIcon={<Info className="h-5 w-5" />}
          >
            <span className="sr-only">Conversation info</span>
          </Button>
        </div>
      </header>

      {/* Message History Feed */}
      <section
        aria-label="Messages"
        className="flex-1 overflow-y-auto bg-(--daldal-surface-soft) px-4 py-6 sm:px-8"
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-5">
          {isLoading ? (
            <p className="text-center text-xs text-(--daldal-text-muted)">
              Loading messages...
            </p>
          ) : messages.length === 0 ? (
            <p className="text-center text-xs text-(--daldal-text-muted)">
              No messages yet. Say hello!
            </p>
          ) : (
            messages.map((message) => {
              const isSent = message.sender_id === currentUserId;
              const formattedTime = new Date(message.created_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <article
                  key={message.id}
                  className={`flex items-end gap-2 ${
                    isSent ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[78%] sm:max-w-[65%] ${
                      isSent ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`rounded-2xl px-4 py-3 text-sm leading-6 ${
                        isSent
                          ? "rounded-br-md bg-(--daldal-primary)"
                          : "rounded-bl-md bg-(--daldal-surface) shadow-sm"
                      }`}
                    >
                      {message.content}
                    </div>
                    <div
                      className={`mt-1 flex items-center gap-1 text-[10px] text-(--daldal-text-muted) ${
                        isSent ? "justify-end" : ""
                      }`}
                    >
                      <time>{formattedTime}</time>
                      {isSent ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </section>

      {/* Input Composer */}
      <footer className="border-t border-(--daldal-border) bg-(--daldal-surface) px-4 py-4 sm:px-8">
        <form
          onSubmit={sendMessage}
          className="mx-auto flex max-w-3xl items-center gap-2"
        >
          <Button
            type="button"
            variant="secondary"
            iconOnly
            className="h-11 min-h-11 w-11 shrink-0 cursor-pointer p-0"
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
              className="h-11 cursor-text rounded-xl px-4"
            />
          </div>
          <Button
            type="submit"
            iconOnly
            className="h-11 min-h-11 w-11 shrink-0 cursor-pointer p-0 disabled:cursor-not-allowed"
            disabled={!draft.trim()}
            leftIcon={<SendHorizontal className="h-5 w-5" />}
          >
            <span className="sr-only">Send message</span>
          </Button>
        </form>
      </footer>
    </section>
  );
}