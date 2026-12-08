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

export interface FormattedChat {
  id: string;
  name: string;
  isGroup: boolean;
  avatarUrl: string | null;
  partnerId: string | null;
  isOnline: boolean;
  lastSeen: string | null;
  unread: number;
  messages: {
    id: string;
    text: string;
    timestamp: string;
    isSent: boolean;
  }[];
}

interface SidebarContextType {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  chats: FormattedChat[];
  setChats: Dispatch<SetStateAction<FormattedChat[]>>;
  isLoading: boolean;
  refreshChats: () => Promise<void>;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [supabase] = useState(() => createClient());
  const onlineUsersRef = useRef<Set<string>>(new Set());
  const contactIdsRef = useRef<Set<string>>(new Set());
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

  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);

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
      contactIdsRef.current = new Set();
      setChats([]);
      setIsLoading(false);
      return;
    }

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

    // 2. Fetch details for conversations
    const { data: conversationsData, error: convError } = await supabase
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
        sender_id
      )
    `)
      .in("id", conversationIds)
      .order("created_at", { referencedTable: "messages", ascending: false });
    if (!isMountedRef.current) return;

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

      const formattedMessages = (conv.messages || []).map((msg) => ({
        id: msg.id,
        text: msg.content,
        timestamp: new Date(msg.created_at).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        isSent: msg.sender_id === user.id,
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
        messages: formattedMessages,
      };
    });

    contactIdsRef.current = new Set(
      formattedChats
        .map((chat) => chat.partnerId)
        .filter((userId): userId is string => Boolean(userId)),
    );
    setChats(formattedChats);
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
  }, [supabase]);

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

    // Subscribe to new messages across any conversation
    const channel = supabase
      .channel("sidebar_messages")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        () => {
          if (isMounted) fetchConversations();
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        () => {
          if (isMounted) fetchConversations();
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
  }, [fetchConversations, supabase]);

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
