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

import { Info, Menu, Pin, Search, X } from "lucide-react";

import { Avatar, AvatarBadge } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import type { ActiveChat } from "./types";

interface ChatHeaderProps {
  activeChat: ActiveChat;
  chatTitle: string;
  isOtherTyping: boolean;
  onOpenSidebar: () => void;
  onOpenInfo: () => void;
  isSearchOpen: boolean;
  onToggleSearch: () => void;
  isPinnedBannerVisible: boolean;
  onTogglePinnedBanner: () => void;
  presenceLabel: string;
}

export function ChatHeader({
  activeChat,
  chatTitle,
  isOtherTyping,
  onOpenSidebar,
  onOpenInfo,
  isSearchOpen,
  onToggleSearch,
  isPinnedBannerVisible,
  onTogglePinnedBanner,
  presenceLabel,
}: ChatHeaderProps) {
  return (
    <header className="flex h-19 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4 sm:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Button
          type="button"
          aria-label="Open chats menu"
          onClick={onOpenSidebar}
          variant="secondary"
          size="icon"
          iconOnly
          className="lg:hidden"
          leftIcon={<Menu className="h-5 w-5" />}
        >
          <span className="sr-only">Open chats menu</span>
        </Button>

        <span className="relative shrink-0">
          <Avatar chat={activeChat} name={chatTitle} small />
          {activeChat?.isOnline ? (
            <AvatarBadge
              className="size-2.5"
              aria-label="Online status indicator"
            />
          ) : null}
        </span>

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-bold tracking-tight sm:text-base">
            {chatTitle}
          </h2>
          <p className="truncate text-xs text-muted-foreground">
            {isOtherTyping ? "Typing…" : presenceLabel}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          iconOnly
          title={isSearchOpen ? "Close message search" : "Search messages"}
          aria-label={isSearchOpen ? "Close message search" : "Search messages"}
          aria-pressed={isSearchOpen}
          onClick={onToggleSearch}
          leftIcon={isSearchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
        >
          <span className="sr-only">{isSearchOpen ? "Close message search" : "Search messages"}</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          iconOnly
          title={isPinnedBannerVisible ? "Hide pinned messages" : "Show pinned messages"}
          aria-label={isPinnedBannerVisible ? "Hide pinned messages" : "Show pinned messages"}
          aria-pressed={isPinnedBannerVisible}
          onClick={onTogglePinnedBanner}
          className={isPinnedBannerVisible ? "text-pink-400 hover:bg-pink-500/10 hover:text-pink-300" : undefined}
          leftIcon={<Pin className="h-5 w-5" />}
        >
          <span className="sr-only">{isPinnedBannerVisible ? "Hide pinned messages" : "Show pinned messages"}</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          iconOnly
          title="Conversation info"
          onClick={onOpenInfo}
          leftIcon={<Info className="h-5 w-5" />}
        >
          <span className="sr-only">Conversation info</span>
        </Button>
      </div>
    </header>
  );
}
