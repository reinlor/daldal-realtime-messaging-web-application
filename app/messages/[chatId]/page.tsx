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

import { SubmitEvent, useState, use } from "react";
import { Check, Info, Menu, Paperclip, SendHorizontal } from "lucide-react";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Avatar } from "@/components/ui/Avatar";
import { Message } from "@/data/mockdata";
import { useSidebar } from "@/context/SidebarContext";

interface ChatPageProps {
  params: Promise<{ chatId: string }>;
}

export default function ChatRoomPage({ params }: ChatPageProps) {
  const { chatId } = use(params);
  const { setIsSidebarOpen, chats, setChats } = useSidebar();
  const chat = chats.find((conversation) => conversation.id === chatId);
  if (!chat) {
    notFound();
  }

  const [draft, setDraft] = useState("");

  const sendMessage = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;

    const newMessage: Message = {
      id: `${chat.id}-${chat.messages.length + 1}`,
      text,
      timestamp: "1m",
      isSent: true,
    };

    setChats((previous) =>
      previous.map((conversation) =>
        conversation.id === chat.id
          ? {
              ...conversation,
              lastMessage: text,
              timestamp: "now",
              messages: [...conversation.messages, newMessage],
            }
          : conversation,
      ),
    );

    setDraft("");
  };

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col">
      {/* Active Conversation Header */}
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
          <span className="relative">
            <Avatar chat={chat} />
            {chat.isOnline ? (
              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-(--daldal-surface) bg-(--daldal-success)" />
            ) : null}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold sm:text-base">
              {chat.name}
            </h2>
            <p className="text-xs text-(--daldal-text-muted)">
              {chat.isOnline ? "Online now" : "Last seen recently"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            aria-label="Conversation info"
            title="Conversation info"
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
        aria-label={`Messages with ${chat.name}`}
        className="flex-1 overflow-y-auto bg-(--daldal-surface-soft) px-4 py-6 sm:px-8"
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-5">
          <p className="mx-auto rounded-full bg-(--daldal-surface) px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-(--daldal-text-muted)">
            Today
          </p>
          {chat.messages.map((message) => (
            <article
              key={message.id}
              className={`flex items-end gap-2 ${
                message.isSent ? "justify-end" : "justify-start"
              }`}
            >
              {!message.isSent ? <Avatar chat={chat} small /> : null}
              <div
                className={`max-w-[78%] sm:max-w-[65%] ${
                  message.isSent ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`rounded-2xl px-4 py-3 text-sm leading-6 ${
                    message.isSent
                      ? "rounded-br-md bg-(--daldal-primary)"
                      : "rounded-bl-md bg-(--daldal-surface) shadow-sm"
                  }`}
                >
                  {message.text}
                </div>
                <div
                  className={`mt-1 flex items-center gap-1 text-[10px] text-(--daldal-text-muted) ${
                    message.isSent ? "justify-end" : ""
                  }`}
                >
                  <time>{message.timestamp}</time>
                  {message.isSent ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : null}
                </div>
              </div>
            </article>
          ))}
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
            aria-label="Attach file"
            title="Attach file"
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
            aria-label="Send message"
            title="Send message"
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
