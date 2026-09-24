"use client";

import React,{ SubmitEvent, useMemo, useCallback, useState } from "react";
import {
  Check,
  Info,
  Menu,
  Paperclip,
  Search,
  SendHorizontal,
  SquarePen,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

// Data models used by the local mock chat state.
interface Message {
  id: string;
  text: string;
  timestamp: string;
  isSent: boolean;
}

interface Chat {
  id: string;
  name: string;
  initials: string;
  avatarColor: string;
  lastMessage: string;
  timestamp: string;
  unread: number;
  isOnline: boolean;
  messages: Message[];
}

// MOCK DATA.
const initialChats: Chat[] = [
  {
    id: "maya",
    name: "Maya Santos",
    initials: "MS",
    avatarColor: "bg-[#e8c4d1]",
    lastMessage: "That sounds perfect. See you tomorrow!",
    timestamp: "26m",
    unread: 2,
    isOnline: true,
    messages: [
      {
        id: "maya-1",
        text: "Hey! Are we still on for coffee tomorrow?",
        timestamp: "32m",
        isSent: false,
      },
      {
        id: "maya-2",
        text: "Absolutely. I found a quiet spot near the park.",
        timestamp: "29m",
        isSent: true,
      },
      {
        id: "maya-3",
        text: "That sounds perfect. See you tomorrow!",
        timestamp: "26m",
        isSent: false,
      },
    ],
  },
  {
    id: "noah",
    name: "Noah Williams",
    initials: "NW",
    avatarColor: "bg-[#c8d9d5]",
    lastMessage: "The photos turned out so good.",
    timestamp: "1d",
    unread: 0,
    isOnline: false,
    messages: [
      {
        id: "noah-1",
        text: "Sending the photos from the weekend now.",
        timestamp: "1d",
        isSent: false,
      },
      {
        id: "noah-2",
        text: "The photos turned out so good.",
        timestamp: "1d",
        isSent: true,
      },
    ],
  },
  {
    id: "lena",
    name: "Lena Cruz",
    initials: "LC",
    avatarColor: "bg-[#d8cbe7]",
    lastMessage: "Thank you for checking in ✨",
    timestamp: "1w",
    unread: 0,
    isOnline: true,
    messages: [
      {
        id: "lena-1",
        text: "How has your week been going?",
        timestamp: "1w",
        isSent: true,
      },
      {
        id: "lena-2",
        text: "A little busy, but good. Thank you for checking in ✨",
        timestamp: "1w",
        isSent: false,
      },
    ],
  },
  {
    id: "team",
    name: "Weekend plans",
    initials: "WP",
    avatarColor: "bg-[#f0d8b8]",
    lastMessage: "Let's vote on the beach house.",
    timestamp: "2w",
    unread: 4,
    isOnline: false,
    messages: [
      {
        id: "team-1",
        text: "Let's vote on the beach house.",
        timestamp: "2w",
        isSent: false,
      },
      {
        id: "team-2",
        text: "I am in. The view looks incredible.",
        timestamp: "2w",
        isSent: true,
      },
    ],
  },
];

// Shared initials-based avatar used in the sidebar, header, and message feed.
const Avatar = React.memo(function Avatar({
  chat,
  small = false,
}: {
  chat: Pick<Chat, "initials" | "avatarColor">;
  small?: boolean;
}) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-bold text-(--daldal-text) ${chat.avatarColor} ${small ? "h-8 w-8 text-[10px]" : "h-11 w-11 text-xs"}`}
      aria-hidden="true"
    >
      {chat.initials}
    </span>
  );
})

export default function MessagesPage() {
  // Conversation state and controls for the client-side demo experience.
  const [chats, setChats] = useState(initialChats);
  const [activeChatId, setActiveChatId] = useState("maya");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [draft, setDraft] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Derive the selected conversation and filtered sidebar rows from state.
  const activeChat = useMemo(
    () => chats.find((chat) => chat.id === activeChatId) ?? chats[0],
    [chats, activeChatId])
  const visibleChats = useMemo(
    () =>
      chats.filter(
        (chat) =>
          chat.name.toLowerCase().includes(search.toLowerCase()) &&
          (filter === "all" || chat.unread > 0),
      ),
    [chats, filter, search],
  );

  // Selecting a conversation also clears its unread count.
  const selectChat = useCallback((id: string) => {
    setActiveChatId(id);
    setChats((current) =>
      current.map((chat) => (chat.id === id ? { ...chat, unread: 0 } : chat)),
    );
    setIsSidebarOpen(false);
  }, [])
  // Add a local sent message, mark the chat read, and move it to the top.
  const sendMessage = useCallback((event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;

    const message: Message = {
      id: `${activeChat.id}-${Date.now()}`,
      text,
      timestamp: "1m",
      isSent: true,
    };
    setChats((current) => {
      const updatedChats = current.map((chat) =>
        chat.id === activeChat.id
          ? {
              ...chat,
              lastMessage: text,
              timestamp: "1m",
              unread: 0,
              messages: [...chat.messages, message],
            }
          : chat,
      );

      return [
        updatedChats.find((chat) => chat.id === activeChat.id)!,
        ...updatedChats.filter((chat) => chat.id !== activeChat.id),
      ];
    });
    setDraft("");
  }, [draft, activeChat.id])

  return (
    <main className="flex h-screen overflow-hidden bg-(--daldal-surface) text-(--daldal-text)">
      {/* Mobile backdrop closes the slide-in sidebar. */}
      {isSidebarOpen ? (
        <button
          type="button"
          aria-label="Close chats sidebar overlay"
          className="fixed inset-0 z-20 bg-black/20 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      ) : null}

      {/* Sidebar: search, filters, and scrollable conversation list. */}
      <aside
        aria-label="Sidebar panel"
        className={`fixed inset-y-0 left-0 z-30 flex w-full max-w-sm flex-col border-r border-(--daldal-border) bg-(--daldal-surface) transition-transform lg:static lg:w-88 lg:translate-x-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <header className="border-b border-(--daldal-border) px-5 pb-4 pt-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-(--daldal-text-muted)">
                Daldal
              </p>
              <h1 className="mt-1 text-2xl font-black tracking-tight">Chats</h1>
            </div>
            <Button
              type="button"
              aria-label="New message"
              title="New message"
              iconOnly
              leftIcon={<SquarePen className="h-4 w-4" />}
              className="h-10 min-h-10 w-10 cursor-pointer p-0"
            >
              <span className="sr-only">New message</span>
            </Button>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--daldal-text-muted)"
              aria-hidden="true"
            />
            <Input
              id="chat-search"
              aria-label="Search conversations"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search conversations"
              className="h-11 cursor-text rounded-xl pl-10 pr-3"
            />
          </div>

          <div
            role="tablist"
            aria-label="Chat filters"
            className="mt-4 flex gap-1 rounded-lg bg-(--daldal-surface-soft-2) p-1"
          >
            {(["all", "unread"] as const).map((option) => (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={filter === option}
                onClick={() => setFilter(option)}
                className={`flex-1 cursor-pointer rounded-md py-2 text-xs font-bold capitalize transition ${filter === option ? "bg-(--daldal-surface) text-(--daldal-text) shadow-sm" : "text-(--daldal-text-muted) hover:text-(--daldal-text)"}`}
              >
                {option}
              </button>
            ))}
          </div>
        </header>

        <section
          aria-label="Conversations List"
          className="flex-1 overflow-y-auto px-3 py-3"
        >
          <ul className="flex flex-col gap-1">
            {visibleChats.map((chat) => {
              const lastMsg = chat.messages[chat.messages.length - 1];
              return (
                <li key={chat.id}>
                  <button
                    type="button"
                    onClick={() => selectChat(chat.id)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl p-3 text-left transition ${chat.id === activeChat.id ? "bg-(--daldal-surface-soft-2)" : "hover:bg-(--daldal-surface-soft)"}`}
                  >
                    <span className="relative">
                      <Avatar chat={chat} />
                      {chat.isOnline ? (
                        <span
                          className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-(--daldal-surface) bg-(--daldal-success)"
                          aria-label="Online status indicator"
                        />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <strong
                          className={`truncate text-sm ${chat.unread > 0 ? "font-bold text-(--daldal-text)" : "font-normal text-(--daldal-text-soft)"}`}
                        >
                          {chat.name}
                        </strong>
                      </span>
                      <span className="mt-1 flex min-w-0 items-center gap-2">
                        <span className="flex min-w-0 flex-1 items-center gap-1 text-xs">
                          <span
                            className={`min-w-0 truncate ${chat.unread > 0 ? "font-bold text-(--daldal-text)" : "font-normal text-(--daldal-text-muted)"}`}
                          >
                            {lastMsg?.isSent ? "You: " : ""}
                            {lastMsg?.text}
                          </span>
                          <span className="shrink-0 text-(--daldal-text-muted)">
                            · <time>{lastMsg?.timestamp}</time>
                          </span>
                        </span>
                        {chat.unread > 0 ? (
                          <span
                            className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-(--daldal-primary-active) px-1.5 text-[10px] font-black"
                            aria-label={`${chat.unread} unread messages`}
                          >
                            {chat.unread}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {visibleChats.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-(--daldal-text-muted)">
              No conversations found.
            </p>
          ) : null}
        </section>
      </aside>

      {/* Main conversation: header, message history, and composer. */}
      <section className="flex min-w-0 flex-1 flex-col">
        {/* Active conversation header and desktop/mobile actions. */}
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
              <Avatar chat={activeChat} />
              {activeChat.isOnline ? (
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-(--daldal-surface) bg-(--daldal-success)" />
              ) : null}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold sm:text-base">
                {activeChat.name}
              </h2>
              <p className="text-xs text-(--daldal-text-muted)">
                {activeChat.isOnline ? "Online now" : "Last seen recently"}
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
            <Button
              type="button"
              aria-label="Close mobile sidebar"
              onClick={() => setIsSidebarOpen(false)}
              variant="ghost"
              iconOnly
              className="h-10 min-h-10 w-10 cursor-pointer p-0 lg:hidden"
              leftIcon={<X className="h-5 w-5" />}
            >
              <span className="sr-only">Close mobile sidebar</span>
            </Button>
          </div>
        </header>

        {/* Scrollable message feed for the selected conversation. */}
        <section
          aria-label={`Messages with ${activeChat.name}`}
          className="flex-1 overflow-y-auto bg-(--daldal-surface-soft) px-4 py-6 sm:px-8"
        >
          <div className="mx-auto flex max-w-3xl flex-col gap-5">
            <p className="mx-auto rounded-full bg-(--daldal-surface) px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-(--daldal-text-muted)">
              Today
            </p>
            {activeChat.messages.map((message) => (
              <article
                key={message.id}
                className={`flex items-end gap-2 ${message.isSent ? "justify-end" : "justify-start"}`}
              >
                {!message.isSent ? <Avatar chat={activeChat} small /> : null}
                <div
                  className={`max-w-[78%] sm:max-w-[65%] ${message.isSent ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm leading-6 ${message.isSent ? "rounded-br-md bg-(--daldal-primary)" : "rounded-bl-md bg-(--daldal-surface) shadow-sm"}`}
                  >
                    {message.text}
                  </div>
                  <div
                    className={`mt-1 flex items-center gap-1 text-[10px] text-(--daldal-text-muted) ${message.isSent ? "justify-end" : ""}`}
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

        {/* Message composer with attachment, text input, and send actions. */}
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
                onChange={(event) => setDraft(event.target.value)}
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
    </main>
  );
}
