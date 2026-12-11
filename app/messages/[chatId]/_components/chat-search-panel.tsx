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
  otherName: string;
  chatId: string;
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

export function ChatSearchPanel({ chat, onSelectMessage, otherName, chatId }: ChatSearchPanelProps) {
  const [query, setQuery] = useState("");
  const [completedQuery, setCompletedQuery] = useState<string | null>(null);
  const [activeSearchQuery, setActiveSearchQuery] = useState<string | null>(null);
  const [sender, setSender] = useState("all");
  const [dateRange, setDateRange] = useState("any");
  const [cutoff, setCutoff] = useState<number | null>(null);
  const searchRequestRef = useRef(0);

  const runSearch = async (text: string, nextSender = sender, nextCutoff = cutoff) => {
    const normalized = text.trim();
    if (!normalized) return;
    const requestId = ++searchRequestRef.current;
    setActiveSearchQuery(normalized);
    setCompletedQuery(null);
    await chat.searchMessages(normalized, nextSender === "you" ? "you" : nextSender === "other" ? "them" : "all", nextCutoff === null ? null : new Date(nextCutoff).toISOString());
    if (searchRequestRef.current === requestId) setCompletedQuery(normalized);
  };

  const baseResults = query.trim() ? chat.searchResults : chat.messages;
  const results = baseResults.filter((message) =>
    (sender === "all" || (sender === "you" ? message.sender_id === chat.currentUserId : message.sender_id !== chat.currentUserId)) &&
    (cutoff === null || new Date(message.created_at).getTime() >= cutoff),
  );
  const filtersActive = sender !== "all" || dateRange !== "any";

  const submitSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedQuery = query.trim();
    if (!normalizedQuery) return;
    await runSearch(normalizedQuery);
  };

  return (
    <section aria-label="Search conversation" className="flex min-h-0 flex-1 flex-col px-3 pb-4">
      <form autoComplete="off" onSubmit={submitSearch} className="flex w-full items-center gap-2 py-3">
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
              setActiveSearchQuery(null);
              chat.invalidateMessageSearch();
              if (!event.target.value.trim()) void chat.searchMessages("");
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
        <button type="submit" aria-label="Search" disabled={!query.trim() || chat.isSearchingMessages} className="sr-only">Search</button>
      </form>
      <div className="flex flex-wrap items-center gap-1.5 pb-2">
        {[ ["all", "All"], ["you", "You"], ["other", otherName] ].map(([value, label]) => <button key={value} type="button" onClick={() => { setSender(value); if (query.trim()) void runSearch(query, value); }} className={`rounded-full px-2.5 py-1 text-xs ${sender === value ? "bg-primary/15 text-primary" : "bg-accent text-muted-foreground"}`}>{label}</button>)}
        <select aria-label="Filter by date" value={dateRange} onChange={(event) => { const value = event.target.value; setDateRange(value); const now = Date.now(); const nextCutoff = value === "today" ? new Date().setHours(0, 0, 0, 0) : value === "7" ? now - 7 * 86400000 : value === "30" ? now - 30 * 86400000 : null; setCutoff(nextCutoff); if (query.trim()) void runSearch(query, sender, nextCutoff); }} className="h-7 rounded-lg border border-border bg-background px-2 text-xs text-foreground"><option value="any">Any time</option><option value="today">Today</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select>
        {filtersActive ? <button type="button" onClick={() => { setSender("all"); setDateRange("any"); setCutoff(null); if (query.trim()) void runSearch(query, "all", null); }} className="ml-auto text-xs text-primary hover:underline">Clear filters</button> : null}
      </div>
      <p className="px-1 pb-2 text-xs text-muted-foreground" aria-live="polite">{chat.isSearchingMessages ? "Searching..." : completedQuery === query.trim() && query.trim() ? `${results.length} results` : filtersActive ? `${results.length} matching messages` : "Type to search message history"}</p>
      <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar px-1" aria-live="polite">
        {Boolean(query.trim()) && activeSearchQuery === query.trim() && chat.messageSearchError ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{chat.messageSearchError}</p>
        ) : chat.isSearchingMessages ? (
          <p className="px-1 py-2 text-sm text-muted-foreground">Searching conversation history...</p>
        ) : (query.trim() ? completedQuery === query.trim() : filtersActive) && results.length ? (
          <ul className="space-y-1.5">
            {results.map((message) => (
              <li key={message.id}>
                <button type="button" onClick={() => onSelectMessage(message.id)} className="w-full cursor-pointer rounded-xl p-3 text-left transition-colors hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:outline-none">
                  <span className="mb-1.5 flex items-center gap-2"><span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary">{message.sender_id === chat.currentUserId ? "Y" : otherName.charAt(0).toUpperCase()}</span><span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">{message.sender_id === chat.currentUserId ? "You" : otherName}</span><time dateTime={message.created_at} className="shrink-0 text-[11px] text-muted-foreground">{new Date(message.created_at).toLocaleString()}</time></span>
                  <span className="line-clamp-2 text-sm text-foreground"><HighlightMatch text={message.content} query={query} /></span>
                </button>
              </li>
            ))}
          </ul>
        ) : (query.trim() && completedQuery === query.trim()) || filtersActive ? (
          <p className="px-1 py-2 text-center text-sm text-muted-foreground">No messages found for ‘{query.trim()}’</p>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-sm text-muted-foreground"><Search className="size-8 opacity-50" /><p>Search for words or phrases in this chat</p></div>
        )}
      </div>
    </section>
  );
}
