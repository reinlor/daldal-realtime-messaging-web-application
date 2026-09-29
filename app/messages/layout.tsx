"use client";

import { ReactNode, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Search, SquarePen } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Avatar } from "@/components/ui/Avatar";
import { SidebarProvider, useSidebar } from "@/context/SidebarContext";

function ChatsLayoutContent({ children }: { children: ReactNode }) {
  const params = useParams();
  const router = useRouter();
  const activeChatId = params?.chatId as string;

  const { isSidebarOpen, setIsSidebarOpen, chats } = useSidebar();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const visibleChats = chats.filter(
    (chat) =>
      chat.name.toLowerCase().includes(search.toLowerCase()) &&
      (filter === "all" || chat.unread > 0),
  );

  return (
    <main className="flex h-screen overflow-hidden bg-(--daldal-surface) text-(--daldal-text)">
      {/* Mobile backdrop overlay */}
      {isSidebarOpen ? (
        <button
          type="button"
          aria-label="Close chats sidebar overlay"
          className="fixed inset-0 z-20 bg-black/20 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      ) : null}

      {/* Sidebar Navigation */}
      <aside
        aria-label="Sidebar panel"
        className={`fixed inset-y-0 left-0 z-30 flex w-full max-w-sm flex-col border-r border-(--daldal-border) bg-(--daldal-surface) transition-transform lg:static lg:w-88 lg:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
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
              onClick={() => {
                setIsSidebarOpen(false);
                router.push("/messages/new");
              }}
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
              onChange={(e) => setSearch(e.target.value)}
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
                className={`flex-1 cursor-pointer rounded-md py-2 text-xs font-bold capitalize transition ${
                  filter === option
                    ? "bg-(--daldal-surface) text-(--daldal-text) shadow-sm"
                    : "text-(--daldal-text-muted) hover:text-(--daldal-text)"
                }`}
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
              const isActive = chat.id === activeChatId;

              return (
                <li key={chat.id}>
                  <Link
                    href={`/messages/${chat.id}`}
                    onClick={() => setIsSidebarOpen(false)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl p-3 text-left transition ${
                      isActive
                        ? "bg-(--daldal-surface-soft-2)"
                        : "hover:bg-(--daldal-surface-soft)"
                    }`}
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
                          className={`truncate text-sm ${
                            chat.unread > 0
                              ? "font-bold text-(--daldal-text)"
                              : "font-normal text-(--daldal-text-soft)"
                          }`}
                        >
                          {chat.name}
                        </strong>
                      </span>
                      <span className="mt-1 flex min-w-0 items-center gap-2">
                        <span className="flex min-w-0 flex-1 items-center gap-1 text-xs">
                          <span
                            className={`min-w-0 truncate ${
                              chat.unread > 0
                                ? "font-bold text-(--daldal-text)"
                                : "font-normal text-(--daldal-text-muted)"
                            }`}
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
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </main>
  );
}

export default function ChatsLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <ChatsLayoutContent>{children}</ChatsLayoutContent>
    </SidebarProvider>
  );
}
