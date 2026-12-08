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

import { Check, Clock, SmilePlus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

import { cn } from "@/lib/utils";

import { QUICK_REACTIONS, type ChatMessage, type QuickReaction, type ReactionGroup } from "./types";

interface MessageBubbleProps {
  message: ChatMessage;
  index: number;
  prevMessage?: ChatMessage;
  nextMessage?: ChatMessage;
  currentUserId: string | null;
  reactionGroups: ReactionGroup[];
  pendingReactions: Set<string>;
  pickerIsOpen: boolean;
  toggleReaction: (messageId: string, emoji: QuickReaction) => void;
  setActiveReactionPicker: (messageId: string | null | ((active: string | null) => string | null)) => void;
  retryMessage: (messageId: string) => void;
  dismissFailedMessage: (messageId: string) => void;
}

export function MessageBubble({
  message,
  index,
  prevMessage,
  nextMessage,
  currentUserId,
  reactionGroups,
  pendingReactions,
  pickerIsOpen,
  toggleReaction,
  setActiveReactionPicker,
  retryMessage,
  dismissFailedMessage,
}: MessageBubbleProps) {
  const isSent = message.sender_id === currentUserId;
  const isSending = message.status === "sending";
  const isFailed = message.status === "failed";
  const canReact = Boolean(currentUserId) && !isSending;
  const isNewGroup = !prevMessage || prevMessage.sender_id !== message.sender_id;
  const isEndOfGroup = !nextMessage || nextMessage.sender_id !== message.sender_id;

  const quickReactionButtons = (
    <>
      {QUICK_REACTIONS.map((emoji) => {
        const selected = reactionGroups.some(
          (group) => group.emoji === emoji && group.reactedByMe,
        );
        const isPending = pendingReactions.has(`${message.id}:${emoji}`);

        return (
          <button
            key={emoji}
            type="button"
            aria-label={`React with ${emoji}`}
            aria-pressed={selected}
            title={`React with ${emoji}`}
            disabled={!currentUserId || isPending}
            onClick={() => {
              void toggleReaction(message.id, emoji);
              setActiveReactionPicker(null);
            }}
            className={cn(
              "flex size-8 cursor-pointer items-center justify-center rounded-lg text-base transition hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-wait disabled:opacity-50",
              selected ? "bg-accent" : null,
            )}
          >
            {emoji}
          </button>
        );
      })}
    </>
  );

  const formattedTime = new Date(message.created_at).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <article
      className={cn(
        "flex items-end gap-2",
        isSent ? "justify-end" : "justify-start",
        isNewGroup && index > 0 ? "mt-3" : null,
      )}
    >
      <div
        className={cn(
          "group/message relative flex min-w-0 max-w-[78%] flex-col sm:max-w-[65%]",
          isSent ? "items-end" : "items-start",
        )}
      >
        <div className="relative min-w-0 max-w-full">
          <div
            className={cn(
              "max-w-full rounded-2xl px-4 py-2.5 text-sm leading-6 break-words [overflow-wrap:anywhere] whitespace-pre-wrap transition-opacity duration-200",
              isSent
                ? "rounded-br-md bg-primary text-primary-foreground shadow-2xs"
                : "rounded-bl-md border border-border bg-card text-card-foreground shadow-2xs",
              isSending ? "opacity-70" : null,
            )}
          >
            {message.content}
          </div>
          {canReact ? (
            <div
              aria-label="Quick reactions"
              className={cn(
                "pointer-events-none absolute -top-11 z-10 hidden items-center gap-0.5 rounded-xl border border-border bg-card p-1 shadow-md opacity-0 transition-opacity group-hover/message:pointer-events-auto group-hover/message:opacity-100 group-focus-within/message:pointer-events-auto group-focus-within/message:opacity-100 [@media(hover:hover)]:flex",
                isSent ? "right-0" : "left-0",
              )}
            >
              {quickReactionButtons}
            </div>
          ) : null}
        </div>

        {isFailed ? (
          <div className="mt-1 flex items-center gap-2 text-xs text-destructive">
            <span>Message failed to send.</span>
            <button type="button" className="underline" onClick={() => retryMessage(message.id)}><RotateCcw className="mr-1 inline size-3"/>Retry</button>
            <button type="button" aria-label="Discard failed message" onClick={() => dismissFailedMessage(message.id)}><X className="size-3"/></button>
          </div>
        ) : null}

        {pickerIsOpen && canReact ? (
          <div
            aria-label="Quick reactions"
            className={cn(
              "absolute -top-11 z-10 flex items-center gap-0.5 rounded-xl border border-border bg-card p-1 shadow-md [@media(hover:hover)]:hidden",
              isSent ? "right-0" : "left-0",
            )}
          >
            {quickReactionButtons}
          </div>
        ) : null}

        {reactionGroups.length > 0 || canReact ? (
          <div
            className={cn(
              "mt-1 flex min-h-7 max-w-full flex-wrap items-center gap-1",
              isSent ? "justify-end" : "justify-start",
            )}
          >
            {reactionGroups.map((group) => (
              <button
                key={group.emoji}
                type="button"
                aria-label={`${group.emoji}, ${group.count} ${group.count === 1 ? "reaction" : "reactions"}${group.reactedByMe ? ", reacted by you" : ""}`}
                aria-pressed={group.reactedByMe}
                title={`${group.count} ${group.count === 1 ? "reaction" : "reactions"}${group.reactedByMe ? " including yours" : ""}`}
                disabled={
                  pendingReactions.has(`${message.id}:${group.emoji}`) ||
                  !QUICK_REACTIONS.includes(group.emoji as QuickReaction)
                }
                onClick={() =>
                  QUICK_REACTIONS.includes(group.emoji as QuickReaction) &&
                  void toggleReaction(message.id, group.emoji as QuickReaction)
                }
                className={cn(
                  "inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2 text-xs transition hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-default",
                  group.reactedByMe
                    ? "border-(--daldal-border-strong) bg-primary/50"
                    : "border-border bg-card",
                )}
              >
                <span aria-hidden="true">{group.emoji}</span>
                <span>{group.count}</span>
              </button>
            ))}
            {canReact ? (
              <button
                type="button"
                aria-label={pickerIsOpen ? "Close reaction picker" : "Add a reaction"}
                aria-expanded={pickerIsOpen}
                onClick={() =>
                  setActiveReactionPicker((active) =>
                    active === message.id ? null : message.id,
                  )
                }
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [@media(hover:hover)]:hidden"
              >
                <SmilePlus className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}

        {isEndOfGroup ? (
          <div
            className={cn(
              "mt-1 flex items-center gap-1 text-[10px] text-muted-foreground",
              isSent ? "justify-end" : null,
            )}
          >
            <time>{formattedTime}</time>
            {isSent ? (
              isSending ? (
                <span className="inline-flex items-center" title="Sending...">
                  <Clock className="h-3 w-3 animate-pulse" aria-hidden="true" />
                  <span className="sr-only">Sending</span>
                </span>
              ) : (
                <span className="inline-flex items-center" title={message.read_at ? "Read" : "Sent"}>
                  <Check className="h-3 w-3" aria-hidden="true" />
                  {message.read_at ? <Check className="-ml-2 h-3 w-3" aria-hidden="true" /> : null}
                  <span className="sr-only">{message.read_at ? "Read" : "Sent"}</span>
                </span>
              )
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
