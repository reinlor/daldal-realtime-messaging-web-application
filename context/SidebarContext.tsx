"use client";

import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createClient } from "@/lib/supabase/client";

export interface FormattedChatMessage {
  id: string;
  text: string;
  timestamp: string;
  createdAt: string;
  isSent: boolean;
  deletedAt: string | null;
}

export interface FormattedChat {
  id: string;
  name: string;
  isGroup: boolean;
  avatarUrl: string | null;
  partnerId: string | null;
  isOnline: boolean;
  lastSeen: string | null;
  unread: number;
  createdAt: string;
  messages: FormattedChatMessage[];
}

interface UnreadCountRow {
  conversation_id: string;
  unread_count: number;
}

interface RealtimeMessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  deleted_at: string | null;
}

interface RealtimeReadStateRow {
  conversation_id: string;
  user_id: string;
}

interface SidebarContextType {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  chats: FormattedChat[];
  setChats: Dispatch<SetStateAction<FormattedChat[]>>;
  isLoading: boolean;
  refreshChats: () => Promise<void>;
  markChatAsRead: (chatId: string) => void;
  setAutoReadChatId: (chatId: string | null) => void;
  refreshUnreadCounts: () => Promise<void>;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

function formatSidebarTimestamp(isoDate: string) {
  return new Date(isoDate).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getLatestChatActivity(chat: FormattedChat) {
  return chat.messages.at(-1)?.createdAt ?? chat.createdAt;
}

function sortChatsByLatestActivity(list: FormattedChat[]) {
  return [...list].sort((left, right) =>
    getLatestChatActivity(right).localeCompare(getLatestChatActivity(left)),
  );
}

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [supabase] = useState(() => createClient());
  const onlineUsersRef = useRef<Set<string>>(new Set());
  const contactIdsRef = useRef<Set<string>>(new Set());
  const currentUserIdRef = useRef<string | null>(null);
  const autoReadChatIdRef = useRef<string | null>(null);
  const unreadSnapshotVersionRef = useRef(new Map<string, number>());
  const unreadCountRefreshInFlightRef = useRef<Promise<void> | null>(null);
  const unreadCountRefreshPendingRef = useRef(false);
  const chatsRef = useRef<FormattedChat[]>([]);
  const presenceCleanupRef = useRef<(() => void) | null>(null);
  const inFlightRefreshRef = useRef<Promise<void> | null>(null);
  const pendingRefreshPromiseRef = useRef<Promise<void> | null>(null);
  const pendingRefreshResolveRef = useRef<(() => void) | null>(null);
  const pendingRefreshRejectRef = useRef<((reason: unknown) => void) | null>(null);
  const hasPendingRefreshRef = useRef(false);
  const isMountedRef = useRef(false);
  const fetchConversationsRef = useRef<(() => Promise<void>) | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [chats, setChats] = useState<FormattedChat[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    chatsRef.current = chats;
  }, [chats]);

  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);

  const setAutoReadChatId = useCallback((chatId: string | null) => {
    autoReadChatIdRef.current = chatId;
  }, []);

  const markChatAsRead = useCallback((chatId: string) => {
    setChats((current) => {
      let changed = false;
      const next = current.map((chat) => {
        if (chat.id !== chatId || chat.unread === 0) return chat;
        changed = true;
        return { ...chat, unread: 0 };
      });
      return changed ? next : current;
    });
  }, []);

  const refreshUnreadCounts = useCallback((): Promise<void> => {
    if (unreadCountRefreshInFlightRef.current) {
      unreadCountRefreshPendingRef.current = true;
      return unreadCountRefreshInFlightRef.current;
    }

    const runRefreshes = async () => {
      while (isMountedRef.current) {
        unreadCountRefreshPendingRef.current = false;
        const versionsAtRequestStart = new Map(unreadSnapshotVersionRef.current);
        const { data, error } = await supabase.rpc("get_unread_conversation_counts");
        if (!isMountedRef.current) return;
        if (error) {
          console.error("Error refreshing unread counts:", error.message);
          if (!unreadCountRefreshPendingRef.current) return;
          continue;
        }

        const unreadByConv = new Map<string, number>(
          ((data || []) as UnreadCountRow[]).map((row) => [
            row.conversation_id,
            row.unread_count ?? 0,
          ]),
        );
        const staleConversationIds = [...unreadSnapshotVersionRef.current]
          .filter(([chatId, version]) =>
            version !== (versionsAtRequestStart.get(chatId) ?? 0),
          )
          .map(([chatId]) => chatId);

        setChats((current) =>
          current.map((chat) => {
            if (autoReadChatIdRef.current === chat.id) {
              return chat.unread === 0 ? chat : { ...chat, unread: 0 };
            }

            if (
              (unreadSnapshotVersionRef.current.get(chat.id) ?? 0) !==
              (versionsAtRequestStart.get(chat.id) ?? 0)
            ) {
              return chat;
            }

            const unread = unreadByConv.get(chat.id) ?? 0;
            return chat.unread === unread ? chat : { ...chat, unread };
          }),
        );

        if (staleConversationIds.length > 0) {
          unreadCountRefreshPendingRef.current = true;
        }
        if (!unreadCountRefreshPendingRef.current) return;
      }
    };

    const refreshPromise = runRefreshes().finally(() => {
      if (unreadCountRefreshInFlightRef.current === refreshPromise) {
        unreadCountRefreshInFlightRef.current = null;
      }
    });
    unreadCountRefreshInFlightRef.current = refreshPromise;
    return refreshPromise;
  }, [supabase]);

  // Helper function to fetch and format active user conversations
  const fetchConversations = useCallback((): Promise<void> => {
    if (inFlightRefreshRef.current) {
      hasPendingRefreshRef.current = true;
      if (!pendingRefreshPromiseRef.current) {
        pendingRefreshPromiseRef.current = new Promise<void>((resolve, reject) => {
          pendingRefreshResolveRef.current = resolve;
          pendingRefreshRejectRef.current = reject;
        });
      }
      return pendingRefreshPromiseRef.current;
    }

    const runFetch = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!isMountedRef.current) return;

    if (!user) {
      currentUserIdRef.current = null;
      contactIdsRef.current = new Set();
      setChats([]);
      setIsLoading(false);
      return;
    }
    currentUserIdRef.current = user.id;

    // 1. Get conversation IDs
    const { data: memberRows, error: memberError } = await supabase
      .from("conversation_members")
      .select("conversation_id")
      .eq("user_id", user.id);
    if (!isMountedRef.current) return;

    if (memberError || !memberRows || memberRows.length === 0) {
      contactIdsRef.current = new Set();
      setChats([]);
      setIsLoading(false);
      return;
    }

    const conversationIds = memberRows.map((m) => m.conversation_id);

    // 2. Fetch details for conversations and unread counts in parallel
    const conversationsResult = await supabase
      .from("conversations")
      .select(`
        id,
        is_group,
        name,
        created_at,
        conversation_members (
          user_id,
          profiles (
            id,
            display_name,
            avatar_url,
            last_seen
          )
        ),
        messages (
          id,
          content,
          created_at,
          sender_id,
          deleted_at
        )
      `)
      .in("id", conversationIds)
      .order("created_at", { referencedTable: "messages", ascending: true });
    if (!isMountedRef.current) return;

    const { data: conversationsData, error: convError } = conversationsResult;
    if (convError || !conversationsData) {
      console.error("Error fetching conversations:", convError?.message);
      setIsLoading(false);
      return;
    }

    // 3. Transform response
    const formattedChats: FormattedChat[] = conversationsData.map((conv) => {
      let chatName = conv.name || "Group Chat";
      let avatarUrl: string | null = null;
      let partnerId: string | null = null;
      let lastSeen: string | null = null;

      if (!conv.is_group) {
        const partnerMember = conv.conversation_members.find(
          (m) => m.user_id !== user.id,
        );
        partnerId = partnerMember?.user_id ?? null;
        const partnerProfile = partnerMember?.profiles as unknown as {
          display_name: string;
          avatar_url: string | null;
          last_seen: string | null;
        } | null;

        if (partnerProfile) {
          chatName = partnerProfile.display_name;
          avatarUrl = partnerProfile.avatar_url;
          lastSeen = partnerProfile.last_seen;
        }
      }

      const sortedMessages = [...(conv.messages || [])].sort(
        (left, right) =>
          left.created_at.localeCompare(right.created_at) ||
          left.id.localeCompare(right.id),
      );

      const formattedMessages: FormattedChatMessage[] = sortedMessages.map((msg) => ({
        id: msg.id,
        text: msg.content,
        timestamp: formatSidebarTimestamp(msg.created_at),
        createdAt: msg.created_at,
        isSent: msg.sender_id === user.id,
        deletedAt: msg.deleted_at ?? null,
      }));

      return {
        id: conv.id,
        name: chatName,
        isGroup: conv.is_group,
        avatarUrl,
        partnerId,
        isOnline: partnerId ? onlineUsersRef.current.has(partnerId) : false,
        lastSeen,
        unread: 0,
        createdAt: conv.created_at,
        messages: formattedMessages,
      };
    });

    const sortedChats = sortChatsByLatestActivity(formattedChats);

    contactIdsRef.current = new Set(
      sortedChats
        .map((chat) => chat.partnerId)
        .filter((userId): userId is string => Boolean(userId)),
    );
    setChats((current) =>
      sortChatsByLatestActivity(
        sortedChats.map((chat) => {
          const currentChat = current.find((item) => item.id === chat.id);
          return {
            ...chat,
            unread:
              autoReadChatIdRef.current === chat.id
                ? 0
                : (currentChat?.unread ?? chat.unread),
          };
        }),
      ),
    );
    void refreshUnreadCounts();
    setIsLoading(false);
    };

    const activeFetch = runFetch().finally(async () => {
      if (inFlightRefreshRef.current !== activeFetch) return;
      inFlightRefreshRef.current = null;
      if (!isMountedRef.current) {
        hasPendingRefreshRef.current = false;
        pendingRefreshResolveRef.current?.();
        pendingRefreshPromiseRef.current = null;
        pendingRefreshResolveRef.current = null;
        pendingRefreshRejectRef.current = null;
        return;
      }
      if (hasPendingRefreshRef.current) {
        hasPendingRefreshRef.current = false;
        const resolvePending = pendingRefreshResolveRef.current;
        const rejectPending = pendingRefreshRejectRef.current;
        pendingRefreshPromiseRef.current = null;
        pendingRefreshResolveRef.current = null;
        pendingRefreshRejectRef.current = null;
        const trailingFetch = fetchConversationsRef.current?.();
        if (trailingFetch) {
          void trailingFetch.then(resolvePending, rejectPending);
        } else {
          resolvePending?.();
        }
      }
    });
    inFlightRefreshRef.current = activeFetch;
    return activeFetch;
  }, [refreshUnreadCounts, supabase]);

  useEffect(() => {
    fetchConversationsRef.current = fetchConversations;
    return () => {
      fetchConversationsRef.current = null;
    };
  }, [fetchConversations]);

  // Initial Fetch & Realtime Updates for Sidebar
  useEffect(() => {
    let isMounted = true;
    isMountedRef.current = true;
    let presenceChannel: ReturnType<typeof supabase.channel> | null = null;
    let hasReceivedInitialPresence = false;
    let previousOnlineUsers = new Set<string>();

    async function initConversations() {
      await fetchConversations();
    }

    initConversations();

    async function subscribeToPresence() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!isMounted || !user) return;

      presenceChannel = supabase.channel("daldal-presence", {
        config: {
          presence: { key: user.id },
          private: true,
        },
      });

      presenceChannel.on("presence", { event: "sync" }, () => {
        if (!presenceChannel || !isMounted) return;

        const presenceState = presenceChannel.presenceState<{
          userId?: string;
        }>();
        const onlineUsers = new Set(
          Object.values(presenceState)
            .flat()
            .map((presence) => presence.userId)
            .filter((userId): userId is string => Boolean(userId)),
        );
        const departedUsers = hasReceivedInitialPresence
          ? [...previousOnlineUsers].filter((id) => !onlineUsers.has(id))
          : [];

        hasReceivedInitialPresence = true;
        previousOnlineUsers = onlineUsers;
        onlineUsersRef.current = onlineUsers;
        setChats((current) =>
          current.map((chat) => ({
            ...chat,
            isOnline: chat.partnerId ? onlineUsers.has(chat.partnerId) : false,
          })),
        );

        for (const userId of departedUsers) {
          if (!contactIdsRef.current.has(userId)) continue;

          void supabase
            .rpc("record_contact_last_seen", { target_user_id: userId })
            .then(({ data, error }) => {
              if (error) {
                console.error("Could not record contact last seen:", error.message);
                return;
              }

              if (typeof data !== "string" || !isMounted) return;
              setChats((current) =>
                current.map((chat) =>
                  chat.partnerId === userId
                    ? { ...chat, lastSeen: data }
                    : chat,
                ),
              );
            });
        }
      });

      presenceChannel.subscribe((status) => {
        if (status === "SUBSCRIBED" && isMounted) {
          void presenceChannel?.track({ userId: user.id });
        }
      });

      const updateOwnLastSeen = () => {
        void supabase.rpc("record_own_last_seen");
      };
      const handleVisibilityChange = () => {
        if (document.visibilityState === "hidden") {
          void presenceChannel?.untrack();
          updateOwnLastSeen();
        } else {
          void presenceChannel?.track({ userId: user.id });
        }
      };
      const handlePageHide = () => {
        void presenceChannel?.untrack();
        updateOwnLastSeen();
      };

      document.addEventListener("visibilitychange", handleVisibilityChange);
      window.addEventListener("pagehide", handlePageHide);

      const cleanupPresenceListeners = () => {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
        window.removeEventListener("pagehide", handlePageHide);
      };
      presenceCleanupRef.current = cleanupPresenceListeners;
    }

    void subscribeToPresence();

    // Subscribe to new messages and read-state updates across conversations
    const channel = supabase
      .channel("sidebar_messages")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          if (!isMounted) return;
          const newMessage = payload.new as RealtimeMessageRow;
          const knownChat = chatsRef.current.some(
            (chat) => chat.id === newMessage.conversation_id,
          );
          if (!knownChat) {
            void fetchConversations();
            return;
          }

          const isOwnMessage = newMessage.sender_id === currentUserIdRef.current;
          const shouldIncrementUnread =
            !isOwnMessage &&
            !newMessage.deleted_at &&
            autoReadChatIdRef.current !== newMessage.conversation_id;

          if (shouldIncrementUnread) {
            const currentVersion =
              unreadSnapshotVersionRef.current.get(newMessage.conversation_id) ?? 0;
            unreadSnapshotVersionRef.current.set(
              newMessage.conversation_id,
              currentVersion + 1,
            );
            if (unreadCountRefreshInFlightRef.current) {
              unreadCountRefreshPendingRef.current = true;
            }
          }

          setChats((current) => {
            const targetChat = current.find(
              (chat) => chat.id === newMessage.conversation_id,
            );
            if (!targetChat) return current;

            const alreadyExists = targetChat.messages.some(
              (msg) => msg.id === newMessage.id,
            );
            if (alreadyExists && !shouldIncrementUnread) return current;

            const formattedMessage: FormattedChatMessage = {
              id: newMessage.id,
              text: newMessage.content,
              timestamp: formatSidebarTimestamp(newMessage.created_at),
              createdAt: newMessage.created_at,
              isSent: isOwnMessage,
              deletedAt: newMessage.deleted_at ?? null,
            };

            const nextMessages = alreadyExists
              ? targetChat.messages
              : [...targetChat.messages, formattedMessage].sort(
                  (left, right) =>
                    left.createdAt.localeCompare(right.createdAt) ||
                    left.id.localeCompare(right.id),
                );

            return sortChatsByLatestActivity(
              current.map((chat) =>
                chat.id === newMessage.conversation_id
                  ? {
                      ...chat,
                      unread: shouldIncrementUnread ? chat.unread + 1 : chat.unread,
                      messages: nextMessages,
                    }
                  : chat,
              ),
            );
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        (payload) => {
          if (!isMounted) return;
          const updatedMessage = payload.new as RealtimeMessageRow;
          const previousRow = payload.old as Partial<RealtimeMessageRow>;
          const knownChat = chatsRef.current.some(
            (chat) => chat.id === updatedMessage.conversation_id,
          );
          if (!knownChat) {
            void fetchConversations();
            return;
          }

          setChats((current) =>
            current.map((chat) => {
              if (chat.id !== updatedMessage.conversation_id) return chat;
              let touched = false;
              const nextMessages = chat.messages.map((msg) => {
                if (msg.id !== updatedMessage.id) return msg;
                touched = true;
                return {
                  ...msg,
                  text: updatedMessage.content,
                  deletedAt: updatedMessage.deleted_at ?? null,
                };
              });
              return touched ? { ...chat, messages: nextMessages } : chat;
            }),
          );

          if (!previousRow.deleted_at && updatedMessage.deleted_at) {
            void refreshUnreadCounts();
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "conversation_read_states" },
        (payload) => {
          if (!isMounted) return;
          const row = payload.new as RealtimeReadStateRow;
          if (row.user_id === currentUserIdRef.current) {
            void refreshUnreadCounts();
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "conversation_read_states" },
        (payload) => {
          if (!isMounted) return;
          const row = payload.new as RealtimeReadStateRow;
          if (row.user_id === currentUserIdRef.current) {
            void refreshUnreadCounts();
          }
        },
      )
      .subscribe();

    return () => {
      isMounted = false;
      isMountedRef.current = false;
      hasPendingRefreshRef.current = false;
      pendingRefreshResolveRef.current?.();
      pendingRefreshPromiseRef.current = null;
      pendingRefreshResolveRef.current = null;
      pendingRefreshRejectRef.current = null;
      supabase.removeChannel(channel);
      presenceCleanupRef.current?.();
      presenceCleanupRef.current = null;
      if (presenceChannel) void supabase.rpc("record_own_last_seen");
      if (presenceChannel) supabase.removeChannel(presenceChannel);
      onlineUsersRef.current = new Set();
    };
  }, [fetchConversations, refreshUnreadCounts, supabase]);

  return (
    <SidebarContext.Provider
      value={{
        isSidebarOpen,
        setIsSidebarOpen,
        toggleSidebar,
        chats,
        setChats,
        isLoading,
        refreshChats: fetchConversations,
        markChatAsRead,
        setAutoReadChatId,
        refreshUnreadCounts,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
}
