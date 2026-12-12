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

import { useCallback, useEffect, useMemo, useRef, useState, type SubmitEvent } from "react";

import { useSidebar } from "@/context/SidebarContext";
import { createClient } from "@/lib/supabase/client";

import type {
  ChatMessage,
  DBMessage,
  DBReaction,
  QuickReaction,
  ReactionGroup,
} from "./types";

interface ReadCursor {
  last_read_message_id: string | null;
  last_read_at: string;
}

function instantMicroseconds(value: string): bigint {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?([Zz]|([+-])(\d{2})(?::?(\d{2}))?)$/.exec(value);
  if (!match) throw new RangeError(`Invalid ISO-8601 timestamp: ${value}`);

  const [, yearText, monthText, dayText, hourText, minuteText, secondText, fraction = "", zone, offsetSign, offsetHourText, offsetMinuteText] = match;
  const date = new Date(0);
  date.setUTCFullYear(Number(yearText), Number(monthText) - 1, Number(dayText));
  date.setUTCHours(Number(hourText), Number(minuteText), Number(secondText), 0);

  if (
    date.getUTCFullYear() !== Number(yearText) ||
    date.getUTCMonth() !== Number(monthText) - 1 ||
    date.getUTCDate() !== Number(dayText) ||
    date.getUTCHours() !== Number(hourText) ||
    date.getUTCMinutes() !== Number(minuteText) ||
    date.getUTCSeconds() !== Number(secondText)
  ) {
    throw new RangeError(`Invalid ISO-8601 timestamp: ${value}`);
  }

  let offsetMinutes = 0;
  if (zone.toUpperCase() !== "Z") {
    const offsetHours = Number(offsetHourText);
    const offsetMinute = Number(offsetMinuteText ?? "0");
    if (offsetHours > 23 || offsetMinute > 59) {
      throw new RangeError(`Invalid ISO-8601 timestamp: ${value}`);
    }
    offsetMinutes = (offsetHours * 60 + offsetMinute) * (offsetSign === "+" ? 1 : -1);
  }

  const epochMilliseconds =
    BigInt(date.getTime()) - BigInt(offsetMinutes) * BigInt(60_000);
  const fractionalMicroseconds = BigInt(fraction.padEnd(6, "0").slice(0, 6));
  return epochMilliseconds * BigInt(1_000) + fractionalMicroseconds;
}

function compareInstants(a: string, b: string): number {
  const aInstant = instantMicroseconds(a);
  const bInstant = instantMicroseconds(b);
  return aInstant < bInstant ? -1 : aInstant > bInstant ? 1 : 0;
}

function compareIds(a: string | null, b: string | null): number {
  return (a ?? "").localeCompare(b ?? "");
}

function compareReadCursors(a: ReadCursor, b: ReadCursor): number {
  return compareInstants(a.last_read_at, b.last_read_at) ||
    compareIds(a.last_read_message_id, b.last_read_message_id);
}

function isMessageAfterCursor(
  message: ChatMessage,
  cursor: ReadCursor | null,
): boolean {
  if (!cursor) return true;
  const instantComparison = compareInstants(message.created_at, cursor.last_read_at);
  return instantComparison > 0 ||
    (instantComparison === 0 && compareIds(message.id, cursor.last_read_message_id) > 0);
}

function compareMessages(a: ChatMessage, b: ChatMessage): number {
  return compareInstants(a.created_at, b.created_at) || a.id.localeCompare(b.id);
}

function computeUnreadMessages(
  orderedMessages: ChatMessage[],
  cursor: ReadCursor | null,
  userId: string | null,
): ChatMessage[] {
  if (!userId) return [];
  return orderedMessages.filter(
    (msg) =>
      msg.sender_id !== userId &&
      !msg.deleted_at &&
      msg.status !== "sending" &&
      msg.status !== "failed" &&
      isMessageAfterCursor(msg, cursor),
  );
}

function isDocumentFocusedAndVisible(): boolean {
  if (typeof document === "undefined") return false;
  return (
    document.visibilityState === "visible" &&
    (typeof document.hasFocus !== "function" || document.hasFocus())
  );
}

export interface UseChatRoomResult {
  chatId: string;
  messages: ChatMessage[];
  searchResults: ChatMessage[];
  isSearchingMessages: boolean;
  messageSearchError: string;
  invalidateMessageSearch: () => void;
  searchMessages: (query: string, sender?: "all" | "you" | "them", createdAfter?: string | null) => Promise<void>;
  setMessagePinned: (messageId: string, isPinned: boolean) => Promise<boolean>;
  messagesById: Map<string, ChatMessage>;
  replyToMessageId: string | null;
  currentUserId: string | null;
  isLoading: boolean;
  firstUnreadMessageId: string | null;
  liveUnreadCount: number;
  hasNewMessagesWhileScrolledUp: boolean;
  handleScrollPositionChange: (status: { isAtBottom: boolean; isInitialSettled?: boolean }) => void;
  markConversationRead: () => Promise<void>;
  sendError: string;
  reactionError: string;
  messageActionError: string;
  pendingReactions: Set<string>;
  activeReactionPicker: string | null;
  isOtherTyping: boolean;
  draft: string;
  reactionGroupsByMessage: Map<string, ReactionGroup[]>;
  setActiveReactionPicker: (messageId: string | null | ((active: string | null) => string | null)) => void;
  sendMessage: (event: SubmitEvent<HTMLFormElement>) => Promise<void>;
  retryMessage: (messageId: string) => Promise<void>;
  dismissFailedMessage: (messageId: string) => void;
  setReplyToMessageId: (messageId: string | null) => void;
  editMessage: (messageId: string, content: string) => Promise<boolean>;
  deleteMessage: (messageId: string) => Promise<boolean>;
  toggleReaction: (messageId: string, emoji: QuickReaction) => Promise<void>;
  handleDraftChange: (value: string) => void;
}

export function useChatRoom(chatId: string): UseChatRoomResult {
  const [supabase] = useState(() => createClient());
  const { markChatAsRead, refreshUnreadCounts, setAutoReadChatId } = useSidebar();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [searchResults, setSearchResults] = useState<ChatMessage[]>([]);
  const [isSearchingMessages, setIsSearchingMessages] = useState(false);
  const [messageSearchError, setMessageSearchError] = useState("");
  const [replyToMessageId, setReplyToMessageIdState] = useState<string | null>(null);
  const replySelectionVersionRef = useRef(0);
  const setReplyToMessageId = useCallback((messageId: string | null) => {
    replySelectionVersionRef.current += 1;
    setReplyToMessageIdState(messageId);
  }, []);
  const [reactions, setReactions] = useState<DBReaction[]>([]);
  const [draft, setDraft] = useState("");
  const draftRef = useRef("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const currentUserIdRef = useRef<string | null>(null);
  const messagesRef = useRef<ChatMessage[]>([]);
  const messagesByIdRef = useRef(new Map<string, ChatMessage>());
  const deletedMessageIdsRef = useRef(new Set<string>());
  const [isLoading, setIsLoading] = useState(true);
  const isLoadingRef = useRef(true);
  const [readCursor, setReadCursor] = useState<ReadCursor | null>(null);
  const readCursorRef = useRef<ReadCursor | null>(null);
  const [firstUnreadMessageId, setFirstUnreadMessageId] = useState<string | null>(null);
  const firstUnreadMessageIdRef = useRef<string | null>(null);
  const [hasNewMessagesWhileScrolledUp, setHasNewMessagesWhileScrolledUp] = useState(false);
  const hasMarkedReadSinceOpenRef = useRef(false);
  const isAtBottomRef = useRef(false);
  const isInitialScrollReadyRef = useRef(false);
  const [sendError, setSendError] = useState("");
  const [reactionError, setReactionError] = useState("");
  const [messageActionError, setMessageActionError] = useState("");
  const [pendingReactions, setPendingReactions] = useState<Set<string>>(
    () => new Set(),
  );
  const [activeReactionPicker, setActiveReactionPicker] = useState<string | null>(
    null,
  );
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const pendingReactionKeysRef = useRef(new Set<string>());
  const editVersionsRef = useRef(new Map<string, number>());
  const pinMutationVersionsRef = useRef(new Map<string, number>());
  const confirmedPinStateRef = useRef(new Map<string, { pinned_at: string | null; pinned_by: string | null }>());
  const confirmedPinVersionsRef = useRef(new Map<string, number>());
  const pinQueueByMessageRef = useRef(new Map<string, Promise<void>>());
  const markReadInFlightRef = useRef(false);
  const markReadInFlightSessionRef = useRef<number | null>(null);
  const markReadPendingRef = useRef(false);
  const markReadPendingSessionRef = useRef<number | null>(null);
  const roomSessionRef = useRef(0);
  const roomActiveRef = useRef(false);
  const searchRequestRef = useRef(0);
  const markUnreadMessagesReadRef = useRef<() => Promise<void>>(async () => {});

  const mergeReadCursor = useCallback((incoming: ReadCursor | null): ReadCursor | null => {
    const current = readCursorRef.current;
    const merged = incoming && (!current || compareReadCursors(incoming, current) > 0)
      ? incoming
      : current;

    if (merged !== current) {
      readCursorRef.current = merged;
      setReadCursor(merged);
    }

    const userId = currentUserIdRef.current;
    const unreadMessages = computeUnreadMessages(
      [...messagesRef.current].sort(compareMessages),
      merged,
      userId,
    );
    const firstUnreadId = unreadMessages[0]?.id ?? null;
    firstUnreadMessageIdRef.current = firstUnreadId;
    setFirstUnreadMessageId(firstUnreadId);
    setHasNewMessagesWhileScrolledUp(unreadMessages.length > 0);

    return merged;
  }, []);

  const messagesById = useMemo(
    () => new Map<string, ChatMessage>(messages.map((message) => [message.id, message] as const)),
    [messages],
  );

  const reconcileSearchResult = (updated: Partial<DBMessage> & Pick<DBMessage, "id">) => {
    setSearchResults((current) => current.flatMap((result) => {
      if (result.id !== updated.id) return [result];
      if (updated.deleted_at) return [];
      if (updated.revision !== undefined && updated.revision < result.revision) return [result];
      return [{ ...result, ...updated }];
    }));
  };

  const syncAutoReadStatus = useCallback(() => {
    setAutoReadChatId(
      !isLoadingRef.current &&
        isInitialScrollReadyRef.current &&
        isAtBottomRef.current &&
        isDocumentFocusedAndVisible()
        ? chatId
        : null,
    );
  }, [chatId, setAutoReadChatId]);

  const markUnreadMessagesRead = useCallback(async (): Promise<void> => {
    const userId = currentUserIdRef.current;
    if (
      !userId ||
      typeof document === "undefined" ||
      document.visibilityState !== "visible" ||
      !document.hasFocus() ||
      !isInitialScrollReadyRef.current ||
      !isAtBottomRef.current ||
      !roomActiveRef.current
    ) {
      return;
    }
    const sessionAtStart = roomSessionRef.current;

    const confirmedMessages = messagesRef.current.filter(
      (message) => message.status !== "sending" && message.status !== "failed",
    );
    const latestMessage = confirmedMessages.at(-1);
    const hasUnreadReceipt = confirmedMessages.some(
      (message) => message.sender_id !== userId && !message.read_at,
    );
    const isCursorBehind = Boolean(
      latestMessage &&
        (!readCursorRef.current ||
        isMessageAfterCursor(latestMessage, readCursorRef.current)),
    );

    if (!hasUnreadReceipt && !isCursorBehind) {
      void refreshUnreadCounts();
      setHasNewMessagesWhileScrolledUp(false);
      firstUnreadMessageIdRef.current = null;
      setFirstUnreadMessageId(null);
      return;
    }

    if (
      markReadInFlightRef.current &&
      markReadInFlightSessionRef.current === sessionAtStart
    ) {
      markReadPendingRef.current = true;
      markReadPendingSessionRef.current = sessionAtStart;
      return;
    }

    markReadInFlightRef.current = true;
    markReadInFlightSessionRef.current = sessionAtStart;
    const { data, error } = await supabase.rpc("mark_conversation_read", {
      target_conversation_id: chatId,
      target_message_id: latestMessage?.id ?? null,
    });
    const isCurrentSession =
      roomActiveRef.current && roomSessionRef.current === sessionAtStart;
    if (!isCurrentSession) {
      if (markReadInFlightSessionRef.current === sessionAtStart) {
        markReadInFlightRef.current = false;
        markReadInFlightSessionRef.current = null;
      }
      if (markReadPendingSessionRef.current === sessionAtStart) {
        markReadPendingRef.current = false;
        markReadPendingSessionRef.current = null;
      }
      return;
    }

    if (error) {
      console.error("Failed to mark conversation read:", error.message);
      void refreshUnreadCounts();
    } else {
      const savedRow = (Array.isArray(data) ? data[0] : data) as ReadCursor | null;
      const acknowledgedCursor: ReadCursor | null = savedRow
        ? {
            last_read_message_id: savedRow.last_read_message_id,
            last_read_at: savedRow.last_read_at,
          }
        : latestMessage
          ? {
              last_read_message_id: latestMessage.id,
              last_read_at: latestMessage.created_at,
            }
          : readCursorRef.current;
      const nextCursor = mergeReadCursor(acknowledgedCursor);
      hasMarkedReadSinceOpenRef.current = true;

      const readAt = new Date().toISOString();
      setMessages((current) =>
        current.map((message) =>
          message.sender_id !== userId &&
          !message.read_at &&
          (!nextCursor || !isMessageAfterCursor(message, nextCursor))
            ? { ...message, read_at: readAt }
            : message,
        ),
      );
      const unreadMessagesRemaining = computeUnreadMessages(
        [...messagesRef.current].sort(compareMessages),
        nextCursor,
        userId,
      );
      if (unreadMessagesRemaining.length === 0) {
        markChatAsRead(chatId);
        setHasNewMessagesWhileScrolledUp(false);
        firstUnreadMessageIdRef.current = null;
        setFirstUnreadMessageId(null);
      } else {
        const earliestUnreadMessageId = unreadMessagesRemaining[0].id;
        firstUnreadMessageIdRef.current = earliestUnreadMessageId;
        setFirstUnreadMessageId(earliestUnreadMessageId);
        setHasNewMessagesWhileScrolledUp(true);
        hasMarkedReadSinceOpenRef.current = false;
        void refreshUnreadCounts();
      }
    }
    if (markReadInFlightSessionRef.current === sessionAtStart) {
      markReadInFlightRef.current = false;
      markReadInFlightSessionRef.current = null;
    }
    if (
      markReadPendingRef.current &&
      markReadPendingSessionRef.current === sessionAtStart
    ) {
      markReadPendingRef.current = false;
      markReadPendingSessionRef.current = null;
      if (
        roomActiveRef.current &&
        roomSessionRef.current === sessionAtStart
      ) {
        void markUnreadMessagesReadRef.current();
      }
    }
  }, [chatId, markChatAsRead, mergeReadCursor, refreshUnreadCounts, supabase]);

  const handleScrollPositionChange = useCallback(
    ({
      isAtBottom,
      isInitialSettled = false,
    }: {
      isAtBottom: boolean;
      isInitialSettled?: boolean;
    }) => {
      if (isInitialSettled) {
        isInitialScrollReadyRef.current = true;
      }
      isAtBottomRef.current = isAtBottom;
      syncAutoReadStatus();
      if (
        isAtBottom &&
        isInitialScrollReadyRef.current &&
        (isInitialSettled
          ? document.visibilityState === "visible"
          : isDocumentFocusedAndVisible())
      ) {
        void markUnreadMessagesReadRef.current();
      }
    },
    [syncAutoReadStatus],
  );

  useEffect(() => {
    markUnreadMessagesReadRef.current = markUnreadMessagesRead;
  }, [markUnreadMessagesRead]);

  useEffect(() => {
    messagesRef.current = messages;
    messagesByIdRef.current = messagesById;
  }, [messages, messagesById]);

  useEffect(() => {
    if (
      messages.length > 0 &&
      isInitialScrollReadyRef.current &&
      isAtBottomRef.current &&
      isDocumentFocusedAndVisible()
    ) {
      void markUnreadMessagesReadRef.current();
    }
  }, [messages]);

  useEffect(() => {
    const checkUnread = () => {
      syncAutoReadStatus();
      if (
        isDocumentFocusedAndVisible() &&
        isInitialScrollReadyRef.current &&
        isAtBottomRef.current
      ) {
        void markUnreadMessagesRead();
      }
    };
    const handleBlur = () => {
      syncAutoReadStatus();
    };
    document.addEventListener("visibilitychange", checkUnread);
    window.addEventListener("focus", checkUnread);
    window.addEventListener("blur", handleBlur);
    return () => {
      document.removeEventListener("visibilitychange", checkUnread);
      window.removeEventListener("focus", checkUnread);
      window.removeEventListener("blur", handleBlur);
      setAutoReadChatId(null);
    };
  }, [markUnreadMessagesRead, setAutoReadChatId, syncAutoReadStatus]);

  const liveUnreadCount = useMemo(
    () => computeUnreadMessages(messages, readCursor, currentUserId).length,
    [messages, readCursor, currentUserId],
  );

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

  useEffect(() => {
    let isMounted = true;
    roomActiveRef.current = true;
    const sessionForEffect = roomSessionRef.current;

    async function initChat() {
      isLoadingRef.current = true;
      isInitialScrollReadyRef.current = false;
      isAtBottomRef.current = false;
      hasMarkedReadSinceOpenRef.current = false;
      readCursorRef.current = null;
      firstUnreadMessageIdRef.current = null;
      setAutoReadChatId(null);
      setIsLoading(true);
      setMessages([]);
      setReadCursor(null);
      setFirstUnreadMessageId(null);
      setHasNewMessagesWhileScrolledUp(false);
      confirmedPinStateRef.current.clear();
      confirmedPinVersionsRef.current.clear();
      pinQueueByMessageRef.current.clear();
      deletedMessageIdsRef.current = new Set();
      messagesByIdRef.current = new Map();
      setSendError("");
      setReactionError("");
      setMessageActionError("");
      searchRequestRef.current += 1;
      setSearchResults([]);
      setMessageSearchError("");
      setIsSearchingMessages(false);
      setReactions([]);
      setActiveReactionPicker(null);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (isMounted && user) {
        currentUserIdRef.current = user.id;
        setCurrentUserId(user.id);
      }

      const [messageResult, reactionResult, readStateResult] = await Promise.all([
        supabase
          .from("messages")
          .select("*")
          .eq("conversation_id", chatId)
          .order("created_at", { ascending: true })
          .order("id", { ascending: true }),
        supabase
          .from("message_reactions")
          .select("id, conversation_id, message_id, user_id, emoji, created_at")
          .eq("conversation_id", chatId),
        user
          ? supabase
              .from("conversation_read_states")
              .select("last_read_message_id, last_read_at")
              .eq("conversation_id", chatId)
              .eq("user_id", user.id)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);

      if (!isMounted) return;

      if (readStateResult.error) {
        console.error("Failed to fetch conversation read state:", readStateResult.error.message);
      }

      const fetchedReadState = (readStateResult.data as ReadCursor | null) ?? null;

      const { data, error } = messageResult;
      if (error) {
        console.error("Failed to fetch messages:", error.message);
      } else {
        const fetchedMessages = (data || []) as DBMessage[];
        const loadedMessages = fetchedMessages.map((fetched) => {
          const realtime = messagesByIdRef.current.get(fetched.id);
          const base = deletedMessageIdsRef.current.has(fetched.id) && !realtime?.deleted_at
            ? { ...fetched, content: "This message was deleted", deleted_at: new Date().toISOString() }
            : realtime && (realtime.deleted_at || (realtime.revision ?? 0) > (fetched.revision ?? 0))
            ? { ...fetched, ...realtime }
            : fetched;
          const confirmedPin = confirmedPinStateRef.current.get(fetched.id);
          if (!confirmedPin) {
            confirmedPinStateRef.current.set(fetched.id, {
              pinned_at: base.pinned_at,
              pinned_by: base.pinned_by,
            });
          }
          return confirmedPin ? { ...base, ...confirmedPin } : base;
        });
        messagesRef.current = loadedMessages;
        messagesByIdRef.current = new Map(loadedMessages.map((message) => [message.id, message]));
        confirmedPinStateRef.current = new Map(loadedMessages.map((message) => [message.id,
          confirmedPinVersionsRef.current.has(message.id)
            ? confirmedPinStateRef.current.get(message.id)!
            : { pinned_at: message.pinned_at, pinned_by: message.pinned_by },
        ]));
        loadedMessages.forEach((message) => {
          if (!confirmedPinVersionsRef.current.has(message.id)) confirmedPinVersionsRef.current.set(message.id, 0);
          if (message.deleted_at) deletedMessageIdsRef.current.add(message.id);
        });

        setMessages(loadedMessages);
      }
      mergeReadCursor(fetchedReadState);

      if (reactionResult.error) {
        console.error(
          "Failed to fetch message reactions:",
          reactionResult.error.message,
        );
      } else {
        setReactions((reactionResult.data || []) as DBReaction[]);
      }
      isLoadingRef.current = false;
      setIsLoading(false);
    }

    initChat();
    return () => {
      isMounted = false;
      roomActiveRef.current = false;
      roomSessionRef.current += 1;
      if (markReadPendingSessionRef.current === sessionForEffect) {
        markReadPendingRef.current = false;
        markReadPendingSessionRef.current = null;
      }
      setAutoReadChatId(null);
    };
  }, [chatId, mergeReadCursor, setAutoReadChatId, supabase]);

  // Typing uses ephemeral broadcast events, while read receipts are persisted.
  useEffect(() => {
    const typingChannel = supabase
      .channel(`room:${chatId}`)
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload?.userId === currentUserIdRef.current) return;
        setIsOtherTyping(true);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setIsOtherTyping(false), 2500);
      })
      .on("broadcast", { event: "typing_stop" }, ({ payload }) => {
        if (payload?.userId !== currentUserIdRef.current) setIsOtherTyping(false);
      })
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversation_read_states",
          filter: `conversation_id=eq.${chatId}`,
        },
        ({ new: updated }) => {
          const row = updated as { user_id: string; last_read_message_id: string | null; last_read_at: string };
          if (row.user_id !== currentUserIdRef.current) return;
          const cursor: ReadCursor = {
            last_read_message_id: row.last_read_message_id,
            last_read_at: row.last_read_at,
          };
          const mergedCursor = mergeReadCursor(cursor);
          if (!computeUnreadMessages(messagesRef.current, mergedCursor, row.user_id).length) {
            markChatAsRead(chatId);
          }
        },
      )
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
          confirmedPinStateRef.current.set(newMessage.id, {
            pinned_at: newMessage.pinned_at,
            pinned_by: newMessage.pinned_by,
          });
          confirmedPinVersionsRef.current.set(
            newMessage.id,
            (confirmedPinVersionsRef.current.get(newMessage.id) ?? 0) + 1,
          );
          const existing = messagesRef.current;
          const index = existing.findIndex((msg) => msg.id === newMessage.id);
          messagesRef.current = index === -1
            ? [...existing, newMessage].sort(compareMessages)
            : existing.map((msg) => msg.id === newMessage.id ? { ...msg, ...newMessage } : msg);
          setMessages((prev) => {
            const matchingIndex = prev.findIndex((msg) => msg.id === newMessage.id);
            if (matchingIndex !== -1) {
              const next = [...prev];
              next[matchingIndex] = {
                ...prev[matchingIndex], ...newMessage,
                client_id: prev[matchingIndex].client_id ?? newMessage.id,
                status: "sent",
              };
              return next;
            }

            return [...prev, newMessage];
          });
          if (newMessage.sender_id !== currentUserIdRef.current) {
            if (
              !(
                isInitialScrollReadyRef.current &&
                isAtBottomRef.current &&
                isDocumentFocusedAndVisible()
              ) &&
              !newMessage.deleted_at
            ) {
              if (!firstUnreadMessageIdRef.current || hasMarkedReadSinceOpenRef.current) {
                firstUnreadMessageIdRef.current = newMessage.id;
                setFirstUnreadMessageId(newMessage.id);
                hasMarkedReadSinceOpenRef.current = false;
              }
              setHasNewMessagesWhileScrolledUp(true);
            }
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
          const liveMessage = messagesByIdRef.current.get(message.id);
          const isCurrentRevision = !liveMessage || (message.revision ?? 0) >= (liveMessage.revision ?? 0);
          const confirmedPin = confirmedPinStateRef.current.get(message.id);
          if (isCurrentRevision && (!confirmedPin || confirmedPin.pinned_at !== message.pinned_at || confirmedPin.pinned_by !== message.pinned_by)) {
            confirmedPinStateRef.current.set(message.id, {
              pinned_at: message.pinned_at,
              pinned_by: message.pinned_by,
            });
            confirmedPinVersionsRef.current.set(
              message.id,
              (confirmedPinVersionsRef.current.get(message.id) ?? 0) + 1,
            );
          }
          if (message.deleted_at) deletedMessageIdsRef.current.add(message.id);
          const existingMessage = liveMessage ?? messagesByIdRef.current.get(message.id);
          if (isCurrentRevision) {
            messagesByIdRef.current.set(message.id, { ...existingMessage, ...message });
          }
          const currentMessage = messagesRef.current.find((item) => item.id === message.id);
          if (isCurrentRevision && currentMessage && (
            currentMessage.pinned_at !== message.pinned_at ||
            currentMessage.pinned_by !== message.pinned_by
          )) {
            pinMutationVersionsRef.current.set(
              message.id,
              (pinMutationVersionsRef.current.get(message.id) ?? 0) + 1,
            );
          }
          reconcileSearchResult(message);
          setMessages((prev) => prev.map((item) => {
            if (item.id !== message.id) return item;
            if ((message.revision ?? 0) < (item.revision ?? 0)) return item;

            const newerDelete = Boolean(message.deleted_at) && (
              !item.deleted_at || message.deleted_at! > item.deleted_at
            );
            const newerEdit = !item.deleted_at && !message.deleted_at &&
              (message.revision ?? 0) > (item.revision ?? 0);
            const readAt = item.read_at ?? message.read_at;
            if (newerDelete || newerEdit) {
              editVersionsRef.current.set(message.id, (editVersionsRef.current.get(message.id) ?? 0) + 1);
              return { ...item, ...message, read_at: readAt };
            }
            return {
              ...item,
              read_at: readAt,
              pinned_at: message.pinned_at,
              pinned_by: message.pinned_by,
            };
          }));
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
  }, [chatId, markChatAsRead, markUnreadMessagesRead, mergeReadCursor, supabase]);

  const sendMessage = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !currentUserId) return;

    const capturedReplyToMessageId = replyToMessageId;
    setReplyToMessageId(null);
    const capturedReplyVersion = replySelectionVersionRef.current;
    const messageId = crypto.randomUUID();
    const optimisticMessage: ChatMessage = {
      id: messageId,
      client_id: messageId,
      conversation_id: chatId,
      sender_id: currentUserId,
      content: text,
      created_at: new Date().toISOString(),
      read_at: null,
      edited_at: null,
      deleted_at: null,
      revision: 0,
      reply_to_message_id: capturedReplyToMessageId,
      pinned_at: null,
      pinned_by: null,
      status: "sending",
    };

    setSendError("");
    setDraft("");
    draftRef.current = "";
    setMessages((prev) => [...prev, optimisticMessage]);

    if (typingStopRef.current) clearTimeout(typingStopRef.current);
    if (typingChannelRef.current) {
      void typingChannelRef.current.send({
        type: "broadcast",
        event: "typing_stop",
        payload: { userId: currentUserId },
      });
    }

    const { data, error } = await supabase
      .from("messages")
      .insert({
        id: messageId,
        conversation_id: chatId,
        sender_id: currentUserId,
        content: text,
        ...(capturedReplyToMessageId !== null ? { reply_to_message_id: capturedReplyToMessageId } : {}),
      })
      .select("*")
      .single();

    if (error) {
      console.error("Failed to send message:", error.message);
      const canRestoreComposer = !draftRef.current.trim() &&
        replySelectionVersionRef.current === capturedReplyVersion;
      setMessages((prev) => canRestoreComposer
        ? prev.filter((msg) => !(msg.id === messageId && msg.status === "sending"))
        : prev.map((msg) => msg.id === messageId && msg.status === "sending"
          ? { ...msg, status: "failed" }
          : msg),
      );
      if (canRestoreComposer) {
        setDraft(text);
        draftRef.current = text;
        setReplyToMessageId(capturedReplyToMessageId);
      }
      setSendError(error.message || "Could not send message.");
    } else if (data) {
      const confirmed = data as DBMessage;
      const pin = confirmedPinVersionsRef.current.has(messageId)
        ? confirmedPinStateRef.current.get(messageId)
        : null;
      const acknowledged = { ...confirmed, ...(pin ?? {}) };
      messagesByIdRef.current.set(messageId, acknowledged);
      messagesRef.current = messagesRef.current.map((message) =>
        message.id === messageId || message.client_id === messageId
          ? { ...acknowledged, client_id: message.client_id ?? messageId, status: "sent" }
          : message,
      );
      setMessages((prev) => {
        return prev.map((msg) =>
          msg.id === messageId || msg.client_id === messageId
            ? { ...acknowledged, client_id: msg.client_id ?? messageId, status: "sent" }
            : msg,
        );
      });
    }
  };

  const retryMessage = async (messageId: string) => {
    const failed = messages.find((message) => message.id === messageId && message.status === "failed");
    if (!failed || !currentUserId) return;
    setMessages((current) => current.map((message) => message.id === messageId ? { ...message, status: "sending" } : message));
    const { data, error } = await supabase.from("messages").insert({
      id: messageId,
      conversation_id: chatId,
      sender_id: currentUserId,
      content: failed.content,
      ...(failed.reply_to_message_id !== null ? { reply_to_message_id: failed.reply_to_message_id } : {}),
    }).select("*").single();

    const reconcileConfirmed = (confirmed: DBMessage) => {
      const pin = confirmedPinVersionsRef.current.has(messageId)
        ? confirmedPinStateRef.current.get(messageId)
        : null;
      const acknowledged = { ...confirmed, ...(pin ?? {}) };
      messagesByIdRef.current.set(messageId, acknowledged);
      messagesRef.current = messagesRef.current.map((message) =>
        message.id === messageId || message.client_id === messageId
          ? { ...acknowledged, client_id: message.client_id ?? messageId, status: "sent" }
          : message,
      );
      setMessages((current) => current.map((message) =>
        message.id === messageId || message.client_id === messageId
          ? { ...acknowledged, client_id: message.client_id ?? messageId, status: "sent" }
          : message,
      ));
      setSendError("");
    };

    if (error) {
      if (error.code === "23505") {
        const { data: existing } = await supabase
          .from("messages")
          .select("*")
          .eq("id", messageId)
          .single();
        if (existing) {
          reconcileConfirmed(existing as DBMessage);
          return;
        }
      }
      setMessages((current) => current.map((message) => message.id === messageId && message.status === "sending" ? { ...message, status: "failed" } : message));
      setSendError(error.message || "Could not send message.");
    } else if (data) {
      reconcileConfirmed(data as DBMessage);
    }
  };

  const dismissFailedMessage = (messageId: string) => setMessages((current) => current.filter((message) => !(message.id === messageId && message.status === "failed")));

  const editMessage = async (messageId: string, content: string) => {
    const nextContent = content.trim();
    if (!currentUserId || !nextContent) return false;
    setMessageActionError("");
    const editVersion = (editVersionsRef.current.get(messageId) ?? 0) + 1;
    editVersionsRef.current.set(messageId, editVersion);
    const { data, error } = await supabase.rpc("edit_message", {
      target_message_id: messageId,
      new_content: nextContent,
    });
    if (error) {
      console.error("Failed to edit message:", error.message);
      setMessageActionError(error.message || "Could not edit message.");
      return false;
    }
    if (editVersionsRef.current.get(messageId) !== editVersion) return true;
    const returnedMessage = data as DBMessage | null;
    setMessages((current) => current.map((message) =>
      message.id === messageId
        ? message.deleted_at || (returnedMessage && message.revision >= returnedMessage.revision)
          ? message
          : returnedMessage
            ? {
                ...message,
                content: returnedMessage.content,
                edited_at: returnedMessage.edited_at,
                revision: returnedMessage.revision,
              }
            : { ...message, content: nextContent, edited_at: new Date().toISOString(), revision: message.revision + 1 }
        : message,
    ));
    const editedMessage = messagesByIdRef.current.get(messageId);
    if (editedMessage) {
      messagesByIdRef.current.set(messageId, {
        ...editedMessage,
        content: returnedMessage?.content ?? nextContent,
        edited_at: returnedMessage?.edited_at ?? new Date().toISOString(),
        revision: returnedMessage?.revision ?? editedMessage.revision + 1,
      });
    }
    reconcileSearchResult({
      id: messageId,
      content: returnedMessage?.content ?? nextContent,
      edited_at: returnedMessage?.edited_at ?? new Date().toISOString(),
      revision: returnedMessage?.revision ?? (messagesRef.current.find((message) => message.id === messageId)?.revision ?? 0) + 1,
    });
    return true;
  };

  const deleteMessage = async (messageId: string) => {
    if (!currentUserId) return false;
    setMessageActionError("");
    const { error } = await supabase.rpc("delete_message_for_everyone", {
      target_message_id: messageId,
    });
    if (error) {
      console.error("Failed to delete message:", error.message);
      setMessageActionError(error.message || "Could not delete message.");
      return false;
    }
    setMessages((current) => current.map((message) =>
      message.id === messageId
        ? { ...message, content: "This message was deleted", deleted_at: new Date().toISOString() }
        : message,
    ));
    deletedMessageIdsRef.current.add(messageId);
    const deletedMessage = messagesByIdRef.current.get(messageId);
    if (deletedMessage) {
      messagesByIdRef.current.set(messageId, {
        ...deletedMessage,
        content: "This message was deleted",
        deleted_at: new Date().toISOString(),
      });
    }
    reconcileSearchResult({
      id: messageId,
      content: "This message was deleted",
      deleted_at: new Date().toISOString(),
    });
    setReactions((current) => current.filter((reaction) => reaction.message_id !== messageId));
    return true;
  };

  const invalidateMessageSearch = () => {
    searchRequestRef.current += 1;
    setIsSearchingMessages(false);
    setMessageSearchError("");
  };

  const searchMessages = async (query: string, sender: "all" | "you" | "them" = "all", createdAfter: string | null = null) => {
    const requestId = ++searchRequestRef.current;
    const normalizedQuery = query.trim();
    setMessageSearchError("");
    if (!normalizedQuery) {
      setSearchResults([]);
      setIsSearchingMessages(false);
      return;
    }

    setIsSearchingMessages(true);
    const { data, error } = await supabase.rpc("search_conversation_messages", {
      target_conversation_id: chatId,
      search_text: normalizedQuery,
      sender_filter: sender,
      created_after: createdAfter,
    });
    if (requestId !== searchRequestRef.current) return;
    if (error) {
      console.error("Failed to search messages:", error.message);
      setMessageSearchError(error.message || "Could not search messages.");
      setSearchResults([]);
    } else {
      const reconciledResults = ((data || []) as DBMessage[]).flatMap((result) => {
        if (deletedMessageIdsRef.current.has(result.id)) return [];
        const liveMessage = messagesByIdRef.current.get(result.id);
        if (!liveMessage) return [result];
        if (liveMessage.deleted_at) return [];

        const hasNewerRevision = liveMessage.revision > result.revision;
        const hasNewerEdit = Boolean(liveMessage.edited_at) && (
          !result.edited_at || new Date(liveMessage.edited_at!).getTime() > new Date(result.edited_at).getTime()
        );
        return hasNewerRevision || hasNewerEdit
          ? [{
            ...result,
            content: liveMessage.content,
            edited_at: liveMessage.edited_at,
            revision: liveMessage.revision,
          }]
          : [result];
      });
      setSearchResults(reconciledResults);
    }
    setIsSearchingMessages(false);
  };

  const setMessagePinned = async (messageId: string, isPinned: boolean) => {
    if (!currentUserId) return false;
    const message = messagesRef.current.find((item) => item.id === messageId);
    if (!message || message.deleted_at || Boolean(message.pinned_at) === isPinned) return false;

    setMessageActionError("");
    const requestVersion = (pinMutationVersionsRef.current.get(messageId) ?? 0) + 1;
    pinMutationVersionsRef.current.set(messageId, requestVersion);
    const pinnedAt = isPinned ? new Date().toISOString() : null;
    const pinnedBy = isPinned ? currentUserId : null;
    setMessages((current) => current.map((item) => item.id === messageId
      ? { ...item, pinned_at: pinnedAt, pinned_by: pinnedBy }
      : item));

    const previousRequest = pinQueueByMessageRef.current.get(messageId) ?? Promise.resolve();
    let confirmationVersionAtRequestStart = 0;
    const rpcRequest = previousRequest.catch(() => {}).then(() => {
      confirmationVersionAtRequestStart = confirmedPinVersionsRef.current.get(messageId) ?? 0;
      return supabase.rpc("set_message_pinned", {
        target_message_id: messageId,
        should_pin: isPinned,
      });
    });
    const queueTail = rpcRequest.then(() => {}, () => {});
    pinQueueByMessageRef.current.set(messageId, queueTail);
    const { data, error } = await rpcRequest;
    if (pinQueueByMessageRef.current.get(messageId) === queueTail) {
      pinQueueByMessageRef.current.delete(messageId);
    }
    if (error) {
      console.error("Failed to update pinned message:", error.message);
      setMessageActionError(error.message || "Could not update pinned message.");
      if (pinMutationVersionsRef.current.get(messageId) === requestVersion) {
        const confirmedPin = confirmedPinStateRef.current.get(messageId) ?? {
          pinned_at: null,
          pinned_by: null,
        };
        setMessages((current) => current.map((item) => item.id === messageId
          ? { ...item, ...confirmedPin }
          : item));
      }
      return false;
    }
    const serverPin = (Array.isArray(data) ? data[0] : data) as {
      pinned_at: string | null;
      pinned_by: string | null;
    } | null;
    if (serverPin) {
      const latestConfirmationVersion = confirmedPinVersionsRef.current.get(messageId) ?? 0;
      if (latestConfirmationVersion === confirmationVersionAtRequestStart) {
        confirmedPinVersionsRef.current.set(messageId, latestConfirmationVersion + 1);
        confirmedPinStateRef.current.set(messageId, serverPin);
        if (pinMutationVersionsRef.current.get(messageId) === requestVersion) {
          const liveMessage = messagesByIdRef.current.get(messageId);
          if (liveMessage) messagesByIdRef.current.set(messageId, { ...liveMessage, ...serverPin });
          setMessages((current) => current.map((item) => item.id === messageId
            ? { ...item, ...serverPin }
            : item));
        }
      } else if (pinMutationVersionsRef.current.get(messageId) === requestVersion) {
        const readConfirmationVersion = confirmedPinVersionsRef.current.get(messageId) ?? 0;
        const { data: authoritativeMessage, error: readError } = await supabase
          .from("messages")
          .select("pinned_at, pinned_by, revision")
          .eq("id", messageId)
          .maybeSingle();
        if (readError) {
          console.error("Failed to reconcile pinned message:", readError.message);
        } else if (
          authoritativeMessage &&
          pinMutationVersionsRef.current.get(messageId) === requestVersion &&
          (confirmedPinVersionsRef.current.get(messageId) ?? 0) === readConfirmationVersion
        ) {
          const liveMessage = messagesByIdRef.current.get(messageId);
          if ((authoritativeMessage.revision ?? 0) >= (liveMessage?.revision ?? 0)) {
            const confirmedState = {
              pinned_at: authoritativeMessage.pinned_at,
              pinned_by: authoritativeMessage.pinned_by,
            };
            confirmedPinVersionsRef.current.set(messageId, readConfirmationVersion + 1);
            confirmedPinStateRef.current.set(messageId, confirmedState);
            if (liveMessage) {
              messagesByIdRef.current.set(messageId, { ...liveMessage, ...confirmedState });
            }
            setMessages((current) => current.map((item) => item.id === messageId &&
              (authoritativeMessage.revision ?? 0) >= (item.revision ?? 0)
              ? { ...item, ...confirmedState }
              : item));
          }
        }
      }
    }
    return true;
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
    draftRef.current = value;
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

  return {
    chatId,
    messages,
    searchResults,
    isSearchingMessages,
    messageSearchError,
    invalidateMessageSearch,
    searchMessages,
    setMessagePinned,
    messagesById,
    replyToMessageId,
    currentUserId,
    isLoading,
    firstUnreadMessageId,
    liveUnreadCount,
    hasNewMessagesWhileScrolledUp,
    handleScrollPositionChange,
    markConversationRead: markUnreadMessagesRead,
    sendError,
    reactionError,
    messageActionError,
    pendingReactions,
    activeReactionPicker,
    isOtherTyping,
    draft,
    reactionGroupsByMessage,
    setActiveReactionPicker,
    sendMessage,
    retryMessage,
    dismissFailedMessage,
    setReplyToMessageId,
    editMessage,
    deleteMessage,
    toggleReaction,
    handleDraftChange,
  };
}
