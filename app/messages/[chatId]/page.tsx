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

import { use, useEffect, useRef, useState } from "react";

import { useSidebar } from "@/context/SidebarContext";
import { ChatHeader } from "./_components/chat-header";
import { ChatTimeline } from "./_components/chat-timeline";
import { ConversationInfoSheet } from "./_components/conversation-info-sheet";
import { MessageComposer } from "./_components/message-composer";
import { useChatRoom } from "./_components/use-chat-room";
import { jumpToChatMessage } from "./_components/message-navigation";
import { formatLastSeen, type ChatPageProps } from "./_components/types";
import type { LongPressOverlayState } from "./_components/mobile-message-actions";

export default function ChatRoomPage({ params }: ChatPageProps) {
  const { chatId } = use(params);
  const { setIsSidebarOpen, chats } = useSidebar();
  const chat = useChatRoom(chatId);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [drawerView, setDrawerView] = useState<"info" | "search">("info");
  const [isPinnedBannerVisible, setIsPinnedBannerVisible] = useState(true);
  const previousPinnedRef = useRef<{ chatId: string; ids: Set<string> }>({ chatId, ids: new Set() });
  const [longPressOverlay, setLongPressOverlay] = useState<LongPressOverlayState | null>(null);
  const pendingSearchMessageIdRef = useRef<string | null>(null);
  const [searchJumpVersion, setSearchJumpVersion] = useState(0);
  const activeChat = chats.find((item) => item.id === chatId) ?? null;
  useEffect(() => {
    const pinnedIds = new Set(chat.messages.filter((message) => message.pinned_at && !message.deleted_at).map((message) => message.id));
    if (previousPinnedRef.current.chatId !== chatId) {
      previousPinnedRef.current = { chatId, ids: pinnedIds };
      setIsPinnedBannerVisible(true);
      return;
    }
    const hasNewPin = [...pinnedIds].some((id) => !previousPinnedRef.current.ids.has(id));
    previousPinnedRef.current.ids = pinnedIds;
    if (hasNewPin) setIsPinnedBannerVisible(true);
  }, [chatId, chat.messages]);
  const replyToMessage = chat.messagesById.get(chat.replyToMessageId ?? "") ?? null;
  const chatTitle = activeChat?.name ?? "Chat Room";
  const presenceLabel = !activeChat ? "Direct message"
    : activeChat.isGroup ? "Group conversation"
      : activeChat.isOnline ? "Online"
        : activeChat.lastSeen ? `Last seen ${formatLastSeen(activeChat.lastSeen)}`
          : "Offline";
  const dismissLongPressOverlay = () => setLongPressOverlay(null);
  const jumpToSearchResult = (messageId: string) => {
    setIsInfoOpen(false);
    pendingSearchMessageIdRef.current = messageId;
    setSearchJumpVersion((version) => version + 1);
  };

  useEffect(() => {
    const pendingMessageId = pendingSearchMessageIdRef.current;
    if (!pendingMessageId || chat.isLoading) return;
    jumpToChatMessage(pendingMessageId);
    pendingSearchMessageIdRef.current = null;
  }, [chat.isLoading, chat.messages, searchJumpVersion]);

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-background">
      <ChatHeader
        activeChat={activeChat}
        chatTitle={chatTitle}
        isOtherTyping={chat.isOtherTyping}
        onOpenSidebar={() => setIsSidebarOpen(true)}
        onOpenInfo={() => { setDrawerView("info"); setIsInfoOpen(true); }}
        isSearchOpen={drawerView === "search" && isInfoOpen}
        onToggleSearch={() => { setDrawerView("search"); setIsInfoOpen(true); }}
        isPinnedBannerVisible={isPinnedBannerVisible}
        onTogglePinnedBanner={() => setIsPinnedBannerVisible((visible) => !visible)}
        presenceLabel={presenceLabel}
      />
      <ChatTimeline
        chat={chat}
        chatTitle={chatTitle}
        longPressOverlay={longPressOverlay}
        setLongPressOverlay={setLongPressOverlay}
        onDismissLongPress={dismissLongPressOverlay}
        showPinnedBanner={isPinnedBannerVisible}
      />
      <MessageComposer
        sendError={chat.sendError}
        draft={chat.draft}
        onDraftChange={chat.handleDraftChange}
        onSubmit={chat.sendMessage}
        replyToMessage={replyToMessage}
        onCancelReply={() => chat.setReplyToMessageId(null)}
      />
      <ConversationInfoSheet
        isOpen={isInfoOpen}
        setIsOpen={setIsInfoOpen}
        activeChat={activeChat}
        chatTitle={chatTitle}
        presenceLabel={presenceLabel}
        messageCount={chat.messages.length}
        chatId={chatId}
        view={drawerView}
        setView={setDrawerView}
        chat={chat}
        onSelectMessage={jumpToSearchResult}
      />
    </section>
  );
}
