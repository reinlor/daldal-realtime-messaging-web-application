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

import { Search, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

import type { UseChatRoomResult } from "./use-chat-room";

interface ChatSearchPanelProps {
  chat: UseChatRoomResult;
  onSelectMessage: (messageId: string) => void;
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const match = query.trim();
  const index = text.toLocaleLowerCase().indexOf(match.toLocaleLowerCase());
  if (!match || index < 0) return text;

  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded bg-primary/25 font-semibold text-foreground">{text.slice(index, index + match.length)}</mark>
      {text.slice(index + match.length)}
    </>
  );
}

export function ChatSearchPanel({ chat, onSelectMessage }: ChatSearchPanelProps) {
  const [query, setQuery] = useState("");
  const [completedQuery, setCompletedQuery] = useState<string | null>(null);
  const searchRequestRef = useRef(0);

  const submitSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedQuery = query.trim();
    if (!normalizedQuery) return;
    const requestId = ++searchRequestRef.current;
    setCompletedQuery(null);
    await chat.searchMessages(normalizedQuery);
    if (searchRequestRef.current === requestId) setCompletedQuery(normalizedQuery);
  };

  return (
    <section aria-label="Search conversation" className="shrink-0 border-b border-border bg-card px-4 py-3 sm:px-8">
      <form autoComplete="off" onSubmit={submitSearch} className="mx-auto flex w-full max-w-3xl items-center gap-2">
        <label htmlFor="message-search" className="sr-only">Search messages</label>
        <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-input bg-background px-3 focus-within:ring-2 focus-within:ring-ring">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            id="message-search"
            type="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              searchRequestRef.current += 1;
              setCompletedQuery(null);
              void chat.searchMessages("");
            }}
            placeholder="Search this conversation..."
            maxLength={200}
            className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          {query ? (
            <button type="button" aria-label="Clear search" onClick={() => { setQuery(""); searchRequestRef.current += 1; setCompletedQuery(null); void chat.searchMessages(""); }} className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground">
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <button type="submit" disabled={!query.trim() || chat.isSearchingMessages} className="h-10 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">
          {chat.isSearchingMessages ? "Searching..." : "Search"}
        </button>
      </form>
      <div className="mx-auto mt-2 max-h-56 w-full max-w-3xl overflow-y-auto" aria-live="polite">
        {chat.messageSearchError ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{chat.messageSearchError}</p>
        ) : chat.isSearchingMessages ? (
          <p className="px-1 py-2 text-sm text-muted-foreground">Searching conversation history...</p>
        ) : query.trim() && completedQuery === query.trim() && chat.searchResults.length ? (
          <ul className="space-y-1 rounded-2xl border border-border bg-card p-1.5 shadow-md">
            {chat.searchResults.map((message) => (
              <li key={message.id}>
                <button type="button" onClick={() => onSelectMessage(message.id)} className="flex w-full cursor-pointer items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 hover:bg-primary/10 focus-visible:bg-primary/10 focus-visible:outline-none">
                  <span className="line-clamp-2 min-w-0 flex-1 text-sm text-foreground"><HighlightMatch text={message.content} query={query} /></span>
                  <time dateTime={message.created_at} className="shrink-0 pt-0.5 text-xs text-muted-foreground">{new Date(message.created_at).toLocaleDateString()}</time>
                </button>
              </li>
            ))}
          </ul>
        ) : query.trim() && completedQuery === query.trim() ? (
          <p className="px-1 py-2 text-sm text-muted-foreground">No messages matched that search.</p>
        ) : (
          <p className="px-1 py-2 text-sm text-muted-foreground">Search message text across the full conversation.</p>
        )}
      </div>
    </section>
  );
}
