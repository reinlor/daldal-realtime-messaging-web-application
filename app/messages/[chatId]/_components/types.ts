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

import type { FormattedChat } from "@/context/SidebarContext";

export interface DBMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  read_at: string | null;
  edited_at: string | null;
  deleted_at: string | null;
  revision: number;
  reply_to_message_id: string | null;
  pinned_at: string | null;
  pinned_by: string | null;
  pin_revision: number;
}

export type MessageDeliveryStatus = "sending" | "sent" | "failed";

export interface ChatMessage extends DBMessage {
  status?: MessageDeliveryStatus;
  client_id?: string;
}

export interface DBReaction {
  id: string;
  conversation_id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

export const QUICK_REACTIONS = ["❤️", "😂", "👍", "😮", "😢", "🎉"] as const;
export type QuickReaction = (typeof QUICK_REACTIONS)[number];

export interface ReactionGroup {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface ChatPageProps {
  params: Promise<{ chatId: string }>;
}

export type ActiveChat = FormattedChat | null;

export function formatLastSeen(lastSeen: string) {
  const elapsedSeconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(lastSeen).getTime()) / 1000),
  );

  if (elapsedSeconds < 60) return "just now";

  const formatter = new Intl.RelativeTimeFormat(undefined, {
    numeric: "auto",
  });

  if (elapsedSeconds < 60 * 60) {
    return formatter.format(-Math.floor(elapsedSeconds / 60), "minute");
  }
  if (elapsedSeconds < 24 * 60 * 60) {
    return formatter.format(-Math.floor(elapsedSeconds / (60 * 60)), "hour");
  }
  if (elapsedSeconds < 7 * 24 * 60 * 60) {
    return formatter.format(-Math.floor(elapsedSeconds / (24 * 60 * 60)), "day");
  }

  return new Date(lastSeen).toLocaleDateString();
}
