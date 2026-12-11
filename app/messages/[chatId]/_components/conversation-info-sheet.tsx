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

import { ArrowLeft, Search, Users } from "lucide-react";

import { Avatar, AvatarBadge } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";

import type { ActiveChat } from "./types";
import type { UseChatRoomResult } from "./use-chat-room";
import { ChatSearchPanel } from "./chat-search-panel";

interface ConversationInfoSheetProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  activeChat: ActiveChat;
  chatTitle: string;
  presenceLabel: string;
  messageCount: number;
  chatId: string;
  view: "info" | "search";
  setView: (view: "info" | "search") => void;
  chat: UseChatRoomResult;
  onSelectMessage: (messageId: string) => void;
}

export function ConversationInfoSheet({
  isOpen,
  setIsOpen,
  activeChat,
  chatTitle,
  presenceLabel,
  messageCount,
  chatId,
  view,
  setView,
  chat,
  onSelectMessage,
}: ConversationInfoSheetProps) {
  return (
    <Sheet open={isOpen} onOpenChange={(open) => { setIsOpen(open); if (!open) setView("info"); }}>
      <SheetContent side="right" className="flex flex-col">
        <SheetHeader>
          {view === "search" ? <button type="button" onClick={() => setView("info")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Back to info</button> : null}
          <SheetTitle>{view === "search" ? "Search messages" : "Conversation info"}</SheetTitle>
          {view === "info" ? <SheetDescription>Details for this Daldal conversation.</SheetDescription> : null}
        </SheetHeader>

        {view === "search" ? <ChatSearchPanel key={chatId} chat={chat} onSelectMessage={onSelectMessage} otherName={chatTitle} chatId={chatId} /> : <>

        <div className="mt-6 flex flex-col items-center gap-3 text-center">
          <span className="relative">
            <Avatar chat={activeChat} name={chatTitle} size="lg" />
            {activeChat?.isOnline ? <AvatarBadge /> : null}
          </span>
          <div className="w-full min-w-0 space-y-1">
            <h3 className="break-words text-base font-bold text-foreground">
              {chatTitle}
            </h3>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant="soft" className="gap-1">
                {activeChat?.isGroup ? (
                  <>
                    <Users className="size-3" aria-hidden="true" />
                    <span>Group chat</span>
                  </>
                ) : (
                  <span>Direct message</span>
                )}
              </Badge>
              {!activeChat?.isGroup ? (
                <Badge variant="outline">{presenceLabel}</Badge>
              ) : null}
            </div>
          </div>
        </div>

        <Separator className="my-6" />
        <button type="button" onClick={() => setView("search")} className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition-colors hover:bg-accent"><span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary"><Search className="size-4" /></span><span className="flex-1">Search in conversation</span><span aria-hidden="true" className="text-lg text-muted-foreground transition-transform group-hover:translate-x-0.5">›</span></button>

        <dl className="mt-6 min-w-0 space-y-3 text-sm">
          <div className="flex min-w-0 items-center justify-between gap-4 rounded-xl border border-border bg-(--daldal-surface-soft) px-4 py-3">
            <dt className="text-muted-foreground">Messages loaded</dt>
            <dd className="shrink-0 font-semibold text-foreground">{messageCount}</dd>
          </div>
          <div className="flex min-w-0 items-center justify-between gap-4 rounded-xl border border-border bg-(--daldal-surface-soft) px-4 py-3">
            <dt className="shrink-0 text-muted-foreground">Conversation ID</dt>
            <dd className="min-w-0 truncate font-mono text-xs text-foreground">
              {chatId}
            </dd>
          </div>
        </dl>

        <SheetFooter>
          <SheetClose className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            Close
          </SheetClose>
        </SheetFooter>
        </>}
      </SheetContent>
    </Sheet>
  );
}
