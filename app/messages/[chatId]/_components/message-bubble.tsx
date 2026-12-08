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

import { Check, Clock, SmilePlus, RotateCcw, X, Pencil, Trash2, Save, TriangleAlert, Reply } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

import { cn } from "@/lib/utils";

import { QUICK_REACTIONS, type ChatMessage, type QuickReaction, type ReactionGroup } from "./types";

const MESSAGE_ACTION_WINDOW_MS = 15 * 60 * 1000;

interface MessageBubbleProps {
  message: ChatMessage;
  replyToMessage: ChatMessage | null;
  onReply: (messageId: string) => void;
  onJumpToMessage: (messageId: string) => void;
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
  editMessage: (messageId: string, content: string) => Promise<boolean>;
  deleteMessage: (messageId: string) => Promise<boolean>;
}

export function MessageBubble({
  message,
  replyToMessage,
  onReply,
  onJumpToMessage,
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
  editMessage,
  deleteMessage,
}: MessageBubbleProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.content);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleteConfirmationOpen, setIsDeleteConfirmationOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [now, setNow] = useState(0);
  const [wasManageable, setWasManageable] = useState(false);
  const isDeletingRef = useRef(false);
  const deleteTriggerRef = useRef<HTMLElement | null>(null);
  const deleteDialogRef = useRef<HTMLDivElement>(null);
  const deleteDialogTitleId = useId();
  const deleteDialogDescriptionId = useId();
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const swipeResetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const isSent = message.sender_id === currentUserId;
  const isSending = message.status === "sending";
  const isFailed = message.status === "failed";
  const isDeleted = Boolean(message.deleted_at);
  const actionExpiresAt = new Date(message.created_at).getTime() + MESSAGE_ACTION_WINDOW_MS;
  const canManage = isSent && !isSending && !isFailed && !isDeleted && now < actionExpiresAt;
  const canReact = Boolean(currentUserId) && !isSending && !isDeleted;
  const canReply = Boolean(currentUserId) && !isSending;
  const isSwipingForReply = Math.abs(swipeOffset) > 8;
  const isNewGroup = !prevMessage || prevMessage.sender_id !== message.sender_id;
  const isEndOfGroup = !nextMessage || nextMessage.sender_id !== message.sender_id;

  if (wasManageable !== canManage) {
    setWasManageable(canManage);
    if (!canManage && isEditing) setIsEditing(false);
  }

  useEffect(() => {
    if (!isSent || isDeleted) return;
    if (now === 0) {
      const timeout = setTimeout(() => setNow(Date.now()), 0);
      return () => clearTimeout(timeout);
    }
    if (now >= actionExpiresAt || actionExpiresAt - Date.now() <= 0) return;

    const timeout = setTimeout(() => setNow(Date.now()), actionExpiresAt - Date.now());
    return () => clearTimeout(timeout);
  }, [actionExpiresAt, isDeleted, isSent, now]);

  useEffect(() => () => {
    if (swipeResetTimeoutRef.current) clearTimeout(swipeResetTimeoutRef.current);
  }, []);

  useEffect(() => {
    if (!isDeleteConfirmationOpen) return;
    const dialogElement = deleteDialogRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isDeletingRef.current) {
        setIsDeleteConfirmationOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      window.requestAnimationFrame(() => {
        if (dialogElement?.isConnected) return;
        const trigger = deleteTriggerRef.current;
        if (trigger?.isConnected) {
          trigger.focus();
          return;
        }
        document.getElementById("message-draft")?.focus();
      });
    };
  }, [isDeleteConfirmationOpen]);

  useEffect(() => {
    if (isDeleteConfirmationOpen && isDeleting && document.activeElement === document.body) {
      deleteDialogRef.current?.focus();
    }
  }, [isDeleteConfirmationOpen, isDeleting]);

  const confirmDelete = async () => {
    if (isDeleting || !canManage) return;
    isDeletingRef.current = true;
    setIsDeleting(true);
    try {
      const deleted = await deleteMessage(message.id);
      if (deleted) setIsDeleteConfirmationOpen(false);
    } finally {
      isDeletingRef.current = false;
      setIsDeleting(false);
    }
  };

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
      id={`message-${message.id}`}
      onTouchStart={(event) => {
        if (!canReply) return;
        if (swipeResetTimeoutRef.current) clearTimeout(swipeResetTimeoutRef.current);
        touchStartXRef.current = event.changedTouches[0]?.clientX ?? null;
        touchStartYRef.current = event.changedTouches[0]?.clientY ?? null;
        setSwipeOffset(0);
      }}
      onTouchMove={(event) => {
        if (touchStartXRef.current === null || touchStartYRef.current === null) return;
        const touch = event.changedTouches[0];
        if (!touch || Math.abs(touch.clientX - touchStartXRef.current) < Math.abs(touch.clientY - touchStartYRef.current)) return;
        const deltaX = touch.clientX - touchStartXRef.current;
        const isReplyDirection = isSent ? deltaX < 0 : deltaX > 0;
        setSwipeOffset(isReplyDirection ? Math.max(-76, Math.min(76, deltaX)) : 0);
      }}
      onTouchEnd={(event) => {
        const startX = touchStartXRef.current;
        touchStartXRef.current = null;
        touchStartYRef.current = null;
        const endX = event.changedTouches[0]?.clientX;
        const deltaX = startX !== null && endX !== undefined ? endX - startX : 0;
        const isReplyDirection = isSent ? deltaX < 0 : deltaX > 0;
        if (startX !== null && endX !== undefined && Math.abs(deltaX) >= 64 && isReplyDirection && canReply) {
          onReply(message.id);
          swipeResetTimeoutRef.current = setTimeout(() => setSwipeOffset(0), 180);
        } else {
          setSwipeOffset(0);
        }
      }}
      onTouchCancel={() => { touchStartXRef.current = null; touchStartYRef.current = null; setSwipeOffset(0); }}
      className={cn(
        "relative flex items-end gap-2",
        isSent ? "justify-end" : "justify-start",
        isNewGroup && index > 0 ? "mt-3" : null,
      )}
    >
      {isSwipingForReply ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-1/2 z-0 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-[opacity,transform] duration-100",
            swipeOffset > 0 ? "left-1" : "right-1",
          )}
          style={{ opacity: Math.min(1, Math.abs(swipeOffset) / 48), transform: `translateY(-50%) scale(${Math.min(1, Math.abs(swipeOffset) / 48)})` }}
        >
          <Reply className="size-4" />
        </span>
      ) : null}
      <div
        style={{
          transform: `translateX(${swipeOffset * 0.35}px)`,
          transition: touchStartXRef.current === null ? "transform 180ms ease-out" : "none",
        }}
        className={cn(
          "group/message relative flex min-w-0 max-w-[78%] flex-col sm:max-w-[65%]",
          isSent ? "items-end" : "items-start",
        )}
      >
        <div className="relative min-w-0 max-w-full">
          {isEditing && canManage && !isDeleted ? (
            <form
              className="flex min-w-56 flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-2xs"
              onSubmit={async (event) => {
                event.preventDefault();
                if (!editText.trim() || isSaving) return;
                setIsSaving(true);
                const saved = await editMessage(message.id, editText);
                setIsSaving(false);
                if (saved) setIsEditing(false);
              }}
            >
              <textarea
                aria-label="Edit message"
                autoFocus
                rows={Math.min(6, Math.max(2, editText.split("\n").length))}
                maxLength={4000}
                value={editText}
                onChange={(event) => setEditText(event.target.value)}
                className="w-full resize-y rounded-lg border border-input bg-background px-2 py-1.5 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              />
              <div className="flex justify-end gap-1">
                <button type="button" onClick={() => { setIsEditing(false); setEditText(message.content); }} className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs hover:bg-accent" disabled={isSaving}>
                  <X className="size-3.5" aria-hidden="true" /> Cancel
                </button>
                <button type="submit" disabled={!editText.trim() || isSaving} className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-2 text-xs text-primary-foreground disabled:opacity-50">
                  <Save className="size-3.5" aria-hidden="true" /> {isSaving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          ) : (
          <>
          {message.reply_to_message_id ? (
            <button
              type="button"
              onClick={() => onJumpToMessage(message.reply_to_message_id!)}
              className="mb-1 flex max-w-full flex-col border-l-2 border-primary/60 pl-2 text-left text-xs text-muted-foreground hover:text-foreground"
              aria-label="Go to replied message"
            >
              <span className="font-medium">Replying to message</span>
              <span className="max-w-full truncate">
                {replyToMessage?.deleted_at ? "This message was deleted" : replyToMessage?.content ?? "Message unavailable"}
              </span>
            </button>
          ) : null}
          <div
            className={cn(
              "max-w-full rounded-2xl px-4 py-2.5 text-sm leading-6 break-words [overflow-wrap:anywhere] whitespace-pre-wrap transition-opacity duration-200",
              isSent
                ? "rounded-br-md bg-primary text-primary-foreground shadow-2xs"
                : "rounded-bl-md border border-border bg-card text-card-foreground shadow-2xs",
              isSending ? "opacity-70" : null,
            )}
          >
            {isDeleted ? <span className="italic opacity-75">This message was deleted</span> : message.content}
          </div>
          {canReact && !isDeleted && !isEditing ? (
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
          </>
          )}
        </div>

        {isFailed ? (
          <div className="mt-1 flex items-center gap-2 text-xs text-destructive">
            <span>Message failed to send.</span>
            <button type="button" className="underline" onClick={() => retryMessage(message.id)}><RotateCcw className="mr-1 inline size-3"/>Retry</button>
            <button type="button" aria-label="Discard failed message" onClick={() => dismissFailedMessage(message.id)}><X className="size-3"/></button>
          </div>
        ) : null}

        {(canManage || canReply) && !isEditing ? (
          <div className={cn("mt-1 flex items-center gap-2", isSent ? "justify-end" : "justify-start")}>
            {canReply ? (
              <button type="button" aria-label="Reply to message" title="Reply" onClick={() => onReply(message.id)} className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                <Reply className="size-3" aria-hidden="true" /> Reply
              </button>
            ) : null}
            {canManage ? (
            <>
            <button type="button" aria-label="Edit message" title="Edit message" onClick={() => { setEditText(message.content); setIsEditing(true); }} className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              <Pencil className="size-3" aria-hidden="true" /> Edit
            </button>
            <button type="button" aria-label="Delete message for everyone" title="Delete for everyone" onClick={(event) => { deleteTriggerRef.current = event.currentTarget; setIsDeleteConfirmationOpen(true); }} className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              <Trash2 className="size-3" aria-hidden="true" /> Delete
            </button>
            </>
            ) : null}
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

        {message.edited_at && !isDeleted ? <span className="mt-1 text-[10px] text-muted-foreground">Edited</span> : null}

        {!isDeleted && (reactionGroups.length > 0 || canReact) ? (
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
      {isDeleteConfirmationOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
          <button
            type="button"
            aria-label="Cancel message deletion"
            disabled={isDeleting}
            onClick={() => setIsDeleteConfirmationOpen(false)}
            className="absolute inset-0 cursor-default"
          />
          <div
            ref={deleteDialogRef}
            role="alertdialog"
            aria-modal="true"
            tabIndex={-1}
            aria-labelledby={deleteDialogTitleId}
            aria-describedby={deleteDialogDescriptionId}
            className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-2xl"
            onKeyDown={(event) => {
              if (event.key !== "Tab") return;
              const controls = event.currentTarget.querySelectorAll<HTMLElement>(
                'button:not(:disabled), [href], input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
              );
              const first = controls[0];
              const last = controls[controls.length - 1];
              if (controls.length === 0) {
                event.preventDefault();
                deleteDialogRef.current?.focus();
                return;
              }
              if (event.shiftKey && (
                document.activeElement === first ||
                document.activeElement === event.currentTarget
              )) {
                event.preventDefault();
                last?.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
              }
            }}
          >
            <div className="mb-4 flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <TriangleAlert className="size-5" aria-hidden="true" />
            </div>
            <h2 id={deleteDialogTitleId} className="text-lg font-semibold tracking-tight text-foreground">
              Delete message for everyone?
            </h2>
            <p id={deleteDialogDescriptionId} className="mt-2 text-sm leading-6 text-muted-foreground">
              This message will be replaced with “This message was deleted” for everyone in this conversation. This can’t be undone.
            </p>
            <div className="mt-6 flex flex-col-reverse justify-end gap-2 sm:flex-row">
              <Button
                variant="outline"
                onClick={() => setIsDeleteConfirmationOpen(false)}
                disabled={isDeleting}
                autoFocus
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => void confirmDelete()}
                loading={isDeleting}
              >
                Delete for everyone
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
}
