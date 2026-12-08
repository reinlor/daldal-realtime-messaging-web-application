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
import { AlertCircle, MessageSquareHeart } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useSidebar } from "@/context/SidebarContext";
import { ChatHeader } from "./_components/chat-header";
import { ConversationInfoSheet } from "./_components/conversation-info-sheet";
import { MessageBubble } from "./_components/message-bubble";
import { MobileMessageActions, type LongPressOverlayState } from "./_components/mobile-message-actions";
import { MessageComposer } from "./_components/message-composer";
import { useChatRoom } from "./_components/use-chat-room";
import { formatLastSeen, type ChatPageProps } from "./_components/types";

export default function ChatRoomPage({ params }: ChatPageProps) {
  const { chatId } = use(params);
  const { setIsSidebarOpen, chats } = useSidebar();
  const chat = useChatRoom(chatId);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [longPressOverlay, setLongPressOverlay] = useState<LongPressOverlayState | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const activeChat = chats.find((item) => item.id === chatId) ?? null;
  const replyToMessage = chat.messages.find((message) => message.id === chat.replyToMessageId) ?? null;
  const chatTitle = activeChat?.name ?? "Chat Room";
  const presenceLabel = !activeChat ? "Direct message"
    : activeChat.isGroup ? "Group conversation"
      : activeChat.isOnline ? "Online"
        : activeChat.lastSeen ? `Last seen ${formatLastSeen(activeChat.lastSeen)}`
          : "Offline";
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat.messages]);

  const dismissLongPressOverlay = () => setLongPressOverlay(null);

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-background">
      <ChatHeader activeChat={activeChat} chatTitle={chatTitle}
        isOtherTyping={chat.isOtherTyping} onOpenSidebar={() => setIsSidebarOpen(true)}
        onOpenInfo={() => setIsInfoOpen(true)} presenceLabel={presenceLabel} />

      <section
        aria-label="Messages"
        aria-busy={chat.isLoading || undefined}
        className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-(--daldal-surface-soft) px-4 py-6 sm:px-8"
      >
        <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-1">
          {chat.reactionError ? (
            <Alert variant="destructive" role="alert">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{chat.reactionError}</AlertDescription>
            </Alert>
          ) : null}
          {chat.messageActionError ? (
            <Alert variant="destructive" role="alert">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{chat.messageActionError}</AlertDescription>
            </Alert>
          ) : null}
          {chat.isLoading ? (
            <div className="space-y-4">
              <p className="text-center text-xs text-muted-foreground">
                Loading messages...
              </p>
              <div className="flex justify-start"><Skeleton className="h-12 w-56 max-w-[78%] rounded-2xl rounded-bl-sm" /></div>
              <div className="flex justify-end"><Skeleton className="h-12 w-48 max-w-[78%] rounded-2xl rounded-br-sm" /></div>
              <div className="flex justify-start"><Skeleton className="h-16 w-64 max-w-[78%] rounded-2xl rounded-bl-sm" /></div>
            </div>
          ) : chat.messages.length === 0 ? (
            <div className="mx-auto my-8 flex max-w-xs flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-8 text-center shadow-2xs">
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <MessageSquareHeart className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-sm font-medium text-foreground">
                No messages yet. Say hello!
              </p>
            </div>
          ) : (
            chat.messages.map((message, index) => (
              <MessageBubble key={message.client_id ?? message.id} message={message} index={index}
                replyToMessage={chat.messages.find((item) => item.id === message.reply_to_message_id) ?? null}
                onReply={chat.setReplyToMessageId}
                onJumpToMessage={(messageId) => document.getElementById(`message-${messageId}`)?.scrollIntoView({ behavior: "smooth", block: "center" })}
                prevMessage={chat.messages[index - 1]} nextMessage={chat.messages[index + 1]}
                currentUserId={chat.currentUserId}
                reactionGroups={chat.reactionGroupsByMessage.get(message.id) ?? []}
                pendingReactions={chat.pendingReactions}
                pickerIsOpen={chat.activeReactionPicker === message.id}
                toggleReaction={(messageId, emoji) => { void chat.toggleReaction(messageId, emoji); }}
                setActiveReactionPicker={chat.setActiveReactionPicker}
                retryMessage={chat.retryMessage}
                dismissFailedMessage={chat.dismissFailedMessage}
                editMessage={chat.editMessage}
                deleteMessage={chat.deleteMessage}
                isLongPressActive={longPressOverlay?.messageId === message.id}
                onLongPressStart={(messageId, rect, actions) => {
                  chat.setActiveReactionPicker(null);
                  setLongPressOverlay({
                    messageId,
                    top: rect.top,
                    left: rect.left,
                    width: rect.width,
                    actions,
                  });
                }}
                onDismissLongPress={dismissLongPressOverlay} />
            ))
          )}
          <div ref={messagesEndRef} />
          {chat.isOtherTyping ? (
            <p className="truncate px-2 pt-1 text-xs text-muted-foreground" aria-live="polite">{chatTitle} is typing…</p>
          ) : null}
        </div>
      </section>
      <MobileMessageActions
        overlay={longPressOverlay}
        messages={chat.messages}
        reactionGroups={longPressOverlay ? chat.reactionGroupsByMessage.get(longPressOverlay.messageId) ?? [] : []}
        pendingReactions={chat.pendingReactions}
        setOverlay={setLongPressOverlay}
        onReply={chat.setReplyToMessageId}
        onReaction={(messageId, emoji) => { void chat.toggleReaction(messageId, emoji); }}
        onClearPicker={() => chat.setActiveReactionPicker(null)}
      />
      <MessageComposer sendError={chat.sendError} draft={chat.draft}
        onDraftChange={chat.handleDraftChange} onSubmit={chat.sendMessage}
        replyToMessage={replyToMessage} onCancelReply={() => chat.setReplyToMessageId(null)} />
      <ConversationInfoSheet isOpen={isInfoOpen} setIsOpen={setIsInfoOpen}
        activeChat={activeChat} chatTitle={chatTitle} presenceLabel={presenceLabel}
        messageCount={chat.messages.length} chatId={chatId} />
    </section>
  );
}
