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

import { ChevronDown, ChevronUp, Pin, X } from "lucide-react";
import { useState } from "react";

import type { ChatMessage } from "./types";

interface PinnedMessagesProps {
  messages: ChatMessage[];
  onJumpToMessage: (messageId: string) => void;
  setMessagePinned: (messageId: string, isPinned: boolean) => Promise<boolean>;
}

export function PinnedMessages({ messages, onJumpToMessage, setMessagePinned }: PinnedMessagesProps) {
  const [expanded, setExpanded] = useState(false);
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  if (messages.length === 0) return null;

  const visibleMessages = expanded ? messages : messages.slice(0, 2);
  const togglePin = async (messageId: string) => {
    setPendingIds((current) => new Set(current).add(messageId));
    await setMessagePinned(messageId, false);
    setPendingIds((current) => {
      const next = new Set(current);
      next.delete(messageId);
      return next;
    });
  };

  return (
    <section aria-label="Pinned messages" className="mb-4 overflow-hidden rounded-xl border border-primary/20 bg-card shadow-2xs">
      <header className="flex items-center justify-between gap-3 border-b border-border px-3 py-2">
        <h2 className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <Pin className="size-3.5 text-primary" aria-hidden="true" /> Pinned messages <span className="text-muted-foreground">{messages.length}</span>
        </h2>
        {messages.length > 2 ? (
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded((current) => !current)} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground">
            {expanded ? "Show less" : "Show all"}{expanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
          </button>
        ) : null}
      </header>
      <ul className="divide-y divide-border">
        {visibleMessages.map((message) => (
          <li key={message.id} className="flex min-w-0 items-center gap-2 px-3 py-2">
            <button type="button" onClick={() => onJumpToMessage(message.id)} className="min-w-0 flex-1 truncate text-left text-sm text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {message.content}
            </button>
            <time dateTime={message.created_at} className="shrink-0 text-[10px] text-muted-foreground">{new Date(message.created_at).toLocaleDateString()}</time>
            <button type="button" aria-label="Unpin message" title="Unpin message" disabled={pendingIds.has(message.id)} onClick={() => void togglePin(message.id)} className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50">
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
