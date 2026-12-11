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

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { AlertCircle, MessageSquareHeart } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageBubble } from "./message-bubble";
import { MobileMessageActions, type LongPressOverlayState } from "./mobile-message-actions";
import { PinnedMessages } from "./pinned-messages";
import type { UseChatRoomResult } from "./use-chat-room";

interface ChatTimelineProps {
  chat: UseChatRoomResult;
  chatTitle: string;
  longPressOverlay: LongPressOverlayState | null;
  setLongPressOverlay: Dispatch<SetStateAction<LongPressOverlayState | null>>;
  onDismissLongPress: () => void;
}

export function ChatTimeline({ chat, chatTitle, longPressOverlay, setLongPressOverlay, onDismissLongPress }: ChatTimelineProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
  const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMessageId = chat.messages.at(-1)?.id;
  const previousLastMessageId = useRef<string | undefined>(undefined);
  const pinnedMessages = chat.messages
    .filter((message) => message.pinned_at && !message.deleted_at)
    .sort((left, right) => {
      const rightPinnedAt = new Date(right.pinned_at ?? right.created_at).getTime();
      const leftPinnedAt = new Date(left.pinned_at ?? left.created_at).getTime();
      return rightPinnedAt - leftPinnedAt || right.created_at.localeCompare(left.created_at);
    });
  const jumpToMessage = (messageId: string) => {
    document.getElementById(`message-${messageId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedMessageId(messageId);
    if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    highlightTimeoutRef.current = setTimeout(() => setHighlightedMessageId(null), 1800);
  };

  useEffect(() => {
    if (chat.isLoading) return;
    if (lastMessageId && lastMessageId !== previousLastMessageId.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    previousLastMessageId.current = lastMessageId;
  }, [chat.isLoading, lastMessageId]);

  useEffect(() => () => {
    if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
  }, []);

  return (
    <section aria-label="Messages" aria-busy={chat.isLoading || undefined} className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-(--daldal-surface-soft) px-4 py-6 sm:px-8">
      <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-1">
        <PinnedMessages messages={pinnedMessages} onJumpToMessage={jumpToMessage} setMessagePinned={chat.setMessagePinned} />
        {chat.reactionError ? <Alert variant="destructive" role="alert"><AlertCircle aria-hidden="true" /><AlertDescription>{chat.reactionError}</AlertDescription></Alert> : null}
        {chat.messageActionError ? <Alert variant="destructive" role="alert"><AlertCircle aria-hidden="true" /><AlertDescription>{chat.messageActionError}</AlertDescription></Alert> : null}
        {chat.isLoading ? (
          <div className="space-y-4">
            <p className="text-center text-xs text-muted-foreground">Loading messages...</p>
            <div className="flex justify-start"><Skeleton className="h-12 w-56 max-w-[78%] rounded-2xl rounded-bl-sm" /></div>
            <div className="flex justify-end"><Skeleton className="h-12 w-48 max-w-[78%] rounded-2xl rounded-br-sm" /></div>
            <div className="flex justify-start"><Skeleton className="h-16 w-64 max-w-[78%] rounded-2xl rounded-bl-sm" /></div>
          </div>
        ) : chat.messages.length === 0 ? (
          <div className="mx-auto my-8 flex max-w-xs flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-8 text-center shadow-2xs">
            <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground"><MessageSquareHeart className="h-5 w-5" aria-hidden="true" /></span>
            <p className="text-sm font-medium text-foreground">No messages yet. Say hello!</p>
          </div>
        ) : chat.messages.map((message, index) => (
          <MessageBubble
            key={message.client_id ?? message.id}
            message={message}
            isHighlighted={highlightedMessageId === message.id}
            index={index}
            replyToMessage={message.reply_to_message_id ? chat.messagesById.get(message.reply_to_message_id) ?? null : null}
            onReply={chat.setReplyToMessageId}
            onJumpToMessage={jumpToMessage}
            prevMessage={chat.messages[index - 1]}
            nextMessage={chat.messages[index + 1]}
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
            setMessagePinned={chat.setMessagePinned}
            isLongPressActive={longPressOverlay?.messageId === message.id}
            onLongPressStart={(messageId, rect, actions) => {
              chat.setActiveReactionPicker(null);
              setLongPressOverlay({ messageId, top: rect.top, left: rect.left, width: rect.width, actions });
            }}
            onDismissLongPress={onDismissLongPress}
          />
        ))}
        <div ref={messagesEndRef} />
        {chat.isOtherTyping ? <p className="truncate px-2 pt-1 text-xs text-muted-foreground" aria-live="polite">{chatTitle} is typing...</p> : null}
      </div>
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
    </section>
  );
}
