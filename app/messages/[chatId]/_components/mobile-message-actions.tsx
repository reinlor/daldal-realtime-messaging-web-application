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

import { Copy, Pencil, Pin, Reply, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";

import { QUICK_REACTIONS, type ChatMessage, type QuickReaction, type ReactionGroup } from "./types";

export interface LongPressMessageActions {
  canReply: boolean;
  canManage: boolean;
  canPin: boolean;
  edit: () => void;
  delete: (trigger: HTMLButtonElement) => void;
  togglePin: (shouldPin: boolean) => Promise<boolean>;
}

export interface LongPressOverlayState {
  messageId: string;
  top: number;
  left: number;
  width: number;
  actions: LongPressMessageActions;
  openedAt: number;
}

interface MobileMessageActionsProps {
  overlay: LongPressOverlayState | null;
  messages: ChatMessage[];
  reactionGroups: ReactionGroup[];
  pendingReactions: Set<string>;
  setOverlay: Dispatch<SetStateAction<LongPressOverlayState | null>>;
  onReply: (messageId: string) => void;
  onReaction: (messageId: string, emoji: QuickReaction) => void;
  onClearPicker: () => void;
}

export function MobileMessageActions({
  overlay,
  messages,
  reactionGroups,
  pendingReactions,
  setOverlay,
  onReply,
  onReaction,
  onClearPicker,
}: MobileMessageActionsProps) {
  const [copyError, setCopyError] = useState<{ openedAt: number; message: string } | null>(null);
  const dismiss = useCallback((targetOpenedAt?: number) => {
    setOverlay((current) => {
      if (!current || (targetOpenedAt !== undefined && current.openedAt !== targetOpenedAt)) return current;
      setCopyError(null);
      return null;
    });
  }, [setOverlay]);
  useEffect(() => {
    if (!overlay) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector('[aria-modal="true"]')) {
        dismiss(overlay.openedAt);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [overlay, dismiss]);

  const message = overlay ? messages.find((item) => item.id === overlay.messageId) : null;
  if (!overlay || !message) return null;
  const openedAt = overlay.openedAt;

  const pillWidth = QUICK_REACTIONS.length * 44 + (QUICK_REACTIONS.length - 1) * 2 + 10;
  const viewportWidth = typeof window === "undefined" ? 0 : window.innerWidth;
  const pillLeft = viewportWidth
    ? Math.max(8, Math.min(viewportWidth - pillWidth - 8, overlay.left + (overlay.width - pillWidth) / 2))
    : 8;

  return (
    <>
      <button
        type="button"
        aria-label="Dismiss message actions"
        onClick={() => { if (performance.now() - overlay.openedAt >= 300) dismiss(); }}
        className="fixed inset-0 z-40 hidden bg-black/20 [@media(hover:none)]:block"
      />
      {!message.deleted_at ? (
        <div
          role="group"
          aria-label="Quick reactions"
          onClick={(event) => event.stopPropagation()}
          className="fixed z-50 hidden max-w-[calc(100vw-1rem)] items-center gap-0.5 rounded-full border border-border bg-card p-1 shadow-xl [@media(hover:none)]:flex"
          style={{ top: Math.max(8, overlay.top - 48), left: pillLeft }}
        >
          {QUICK_REACTIONS.map((emoji: QuickReaction) => {
            const selected = reactionGroups.some((group) => group.emoji === emoji && group.reactedByMe);
            const isPending = pendingReactions.has(`${message.id}:${emoji}`);
            return (
              <button
                key={emoji}
                type="button"
                aria-label={`React with ${emoji}`}
                aria-pressed={selected}
                disabled={isPending}
                onClick={() => {
                  onReaction(message.id, emoji);
                  onClearPicker();
                  dismiss();
                }}
                className="flex size-11 shrink-0 items-center justify-center rounded-full text-base transition hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
              >
                {emoji}
              </button>
            );
          })}
        </div>
      ) : null}
      <div
        role="toolbar"
        aria-label="Message actions"
        onClick={(event) => event.stopPropagation()}
        className="fixed inset-x-3 z-50 hidden items-stretch justify-around rounded-2xl border border-border bg-card px-2 py-2 shadow-2xl [@media(hover:none)]:flex"
        style={{ bottom: "max(env(safe-area-inset-bottom), 0.75rem)" }}
      >
        {copyError?.openedAt === openedAt ? <p role="alert" className="absolute bottom-full left-0 mb-2 w-full rounded-lg bg-destructive px-3 py-2 text-center text-xs text-destructive-foreground shadow-lg">{copyError.message}</p> : null}
        <button
          type="button"
          onClick={() => {
            const sessionAtStart = openedAt;
            setCopyError(null);
            const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
            if (!clipboard?.writeText) {
              if (openedAt === sessionAtStart) setCopyError({ openedAt, message: "Clipboard access is unavailable. You can still select and copy this message." });
              return;
            }
            void clipboard.writeText(message.content).then(() => {
              if (openedAt === sessionAtStart) dismiss(sessionAtStart);
            }).catch((error: unknown) => {
              console.error("Could not copy message:", error);
              if (openedAt === sessionAtStart) setCopyError({ openedAt, message: "Could not copy this message. Check clipboard permissions and try again." });
            });
          }}
          className="flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs text-foreground hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <Copy className="size-5" aria-hidden="true" /> Copy
        </button>
        {overlay.actions.canReply ? (
          <button
            type="button"
            onClick={() => {
              onReply(message.id);
              dismiss();
            }}
            className="flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs text-foreground hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Reply className="size-5" aria-hidden="true" /> Reply
          </button>
        ) : null}
        {overlay.actions.canPin ? (
          <button
            type="button"
            onClick={() => {
              const openedAtAtStart = overlay.openedAt;
              void overlay.actions.togglePin(!Boolean(message.pinned_at)).then((saved) => {
                if (saved) dismiss(openedAtAtStart);
              });
            }}
            className="flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs text-foreground hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Pin className="size-5" aria-hidden="true" /> {message.pinned_at ? "Unpin" : "Pin"}
          </button>
        ) : null}
        {overlay.actions.canManage ? (
          <>
            <button
              type="button"
              onClick={() => {
                overlay.actions.edit();
                dismiss();
              }}
              className="flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs text-foreground hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <Pencil className="size-5" aria-hidden="true" /> Edit
            </button>
            <button
              type="button"
              onClick={(event) => overlay.actions.delete(event.currentTarget)}
              className="flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs text-destructive hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <Trash2 className="size-5" aria-hidden="true" /> Delete
            </button>
          </>
        ) : null}
      </div>
    </>
  );
}
