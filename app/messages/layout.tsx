"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { MessageSquare, Search, SquarePen, X } from "lucide-react";

import { Avatar, AvatarBadge } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SidebarProvider, useSidebar } from "@/context/SidebarContext";
import { cn } from "@/lib/utils";

function formatUnreadCount(count: number) {
  return count > 99 ? "99+" : String(count);
}

function ChatsLayoutContent({ children }: { children: ReactNode }) {
  const params = useParams();
  const router = useRouter();
  const activeChatId = params?.chatId as string;

  const { isSidebarOpen, setIsSidebarOpen, chats, isLoading } = useSidebar();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "unread">("all");

  useEffect(() => {
    if (!isSidebarOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSidebarOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSidebarOpen, setIsSidebarOpen]);

  const unreadChatsCount = chats.filter((chat) => chat.unread > 0).length;

  const visibleChats = chats.filter(
    (chat) =>
      chat.name.toLowerCase().includes(search.toLowerCase()) &&
      (filter === "all" || chat.unread > 0),
  );

  return (
    <main className="flex h-dvh min-w-0 overflow-hidden bg-background text-foreground">
      {/* Mobile backdrop overlay */}
      {isSidebarOpen ? (
        <button
          type="button"
          aria-label="Close chats sidebar overlay"
          className="fixed inset-0 z-20 bg-black/30 backdrop-blur-[1px] transition-opacity lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      ) : null}

      {/* Sidebar Navigation */}
      <aside
        aria-label="Sidebar panel"
        className={cn(
          "fixed inset-y-0 left-0 z-30 flex min-h-0 w-full max-w-sm flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-200 ease-out lg:static lg:h-full lg:w-88 lg:shrink-0 lg:translate-x-0",
          isSidebarOpen ? "translate-x-0 shadow-xl lg:shadow-none" : "-translate-x-full",
        )}
      >
        <header className="shrink-0 space-y-4 border-b border-sidebar-border px-5 pt-6 pb-4">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                Daldal
              </p>
              <h1 className="mt-0.5 text-2xl font-black tracking-tight">
                Chats
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                type="button"
                aria-label="New message"
                title="New message"
                variant="primary"
                size="icon"
                iconOnly
                onClick={() => {
                  setIsSidebarOpen(false);
                  router.push("/messages/new");
                }}
                leftIcon={<SquarePen className="h-4 w-4" />}
              >
                <span className="sr-only">New message</span>
              </Button>
              <Button
                type="button"
                aria-label="Close chats menu"
                variant="ghost"
                size="icon"
                iconOnly
                onClick={() => setIsSidebarOpen(false)}
                className="lg:hidden"
                leftIcon={<X className="h-4 w-4" />}
              >
                <span className="sr-only">Close chats menu</span>
              </Button>
            </div>
          </div>

          <Input
            id="chat-search"
            aria-label="Search conversations"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations"
            startIcon={<Search />}
            endAdornment={
              search ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null
            }
            className="h-10 cursor-text rounded-xl"
          />

          <Tabs
            value={filter}
            onValueChange={(value) => setFilter(value as "all" | "unread")}
          >
            <TabsList aria-label="Chat filters">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="unread">
                <span>Unread</span>
                {unreadChatsCount > 0 ? (
                  <Badge
                    variant="default"
                    className="h-4 min-w-4 px-1 text-[10px] font-bold"
                  >
                    {formatUnreadCount(unreadChatsCount)}
                  </Badge>
                ) : null}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </header>

        <section
          aria-label="Conversations List"
          aria-busy={isLoading || undefined}
          className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
        >
          {isLoading ? (
            <div className="flex flex-col gap-1">
              <span className="sr-only">Loading conversations</span>
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-2xl border border-transparent p-3"
                >
                  <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-3 w-10 shrink-0" />
                    </div>
                    <Skeleton className="h-3.5 w-40 max-w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : visibleChats.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-(--daldal-surface-soft) px-4 py-10 text-center">
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-sm font-semibold text-foreground">
                {search.trim()
                  ? "No matching conversations"
                  : filter === "unread"
                    ? "You're all caught up"
                    : "No conversations yet"}
              </p>
              <p className="mt-1 w-full max-w-full break-words [overflow-wrap:anywhere] text-xs text-muted-foreground">
                {search.trim()
                  ? `Nothing matched "${search.trim()}".`
                  : filter === "unread"
                    ? "No unread messages right now."
                    : "Start a new chat to get the conversation going."}
              </p>
              {search.trim() ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => setSearch("")}
                >
                  Clear search
                </Button>
              ) : filter === "unread" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => setFilter("all")}
                >
                  Show all chats
                </Button>
              ) : (
                <Link
                  href="/messages/new"
                  onClick={() => setIsSidebarOpen(false)}
                  className={buttonVariants({
                    variant: "primary",
                    size: "sm",
                    className: "mt-4 gap-1.5",
                  })}
                >
                  <SquarePen className="size-3.5" aria-hidden="true" />
                  <span>New message</span>
                </Link>
              )}
            </div>
          ) : (
            <ul className="flex flex-col gap-1">
              {visibleChats.map((chat) => {
                const lastMsg = chat.messages[chat.messages.length - 1];
                const isActive = chat.id === activeChatId;

                return (
                  <li key={chat.id}>
                    <Link
                      href={`/messages/${chat.id}`}
                      onClick={() => setIsSidebarOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-3 text-left transition-colors",
                        isActive
                          ? "border-(--daldal-border) bg-sidebar-accent shadow-2xs"
                          : "border-transparent hover:bg-(--daldal-surface-soft)",
                      )}
                    >
                      <span className="relative shrink-0">
                        <Avatar chat={chat} />
                        {chat.isOnline ? (
                          <AvatarBadge aria-label="Online status indicator" />
                        ) : null}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="flex min-w-0 items-center justify-between gap-2">
                          <strong
                            className={cn(
                              "min-w-0 truncate text-sm",
                              chat.unread > 0 || isActive
                                ? "font-bold text-foreground"
                                : "font-semibold text-(--daldal-text-soft)",
                            )}
                          >
                            {chat.name}
                          </strong>
                          {lastMsg?.timestamp ? (
                            <time className="shrink-0 text-[11px] text-muted-foreground">
                              {lastMsg.timestamp}
                            </time>
                          ) : null}
                        </span>

                        <span className="mt-1 flex min-w-0 items-center justify-between gap-2">
                          <span
                            className={cn(
                              "min-w-0 flex-1 truncate text-xs",
                              chat.unread > 0
                                ? "font-bold text-foreground"
                                : "font-normal text-muted-foreground",
                            )}
                          >
                            {lastMsg
                              ? `${lastMsg.isSent ? "You: " : ""}${lastMsg.text}`
                              : "No messages yet"}
                          </span>

                          {chat.unread > 0 ? (
                            <Badge
                              variant="default"
                              className="h-5 min-w-5 shrink-0 px-1.5 text-[10px] font-bold"
                              aria-label={`${chat.unread} unread ${chat.unread === 1 ? "message" : "messages"}`}
                            >
                              {formatUnreadCount(chat.unread)}
                            </Badge>
                          ) : null}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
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
