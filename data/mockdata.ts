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

// TODO: REmove this after creating database fetch logic
export interface Message {
  id: string;
  text: string;
  timestamp: string;
  isSent: boolean;
}

export interface Chat {
  id: string;
  name: string;
  isGroup?: boolean;
  initials: string;
  avatarColor: string;
  lastMessage: string;
  timestamp: string;
  unread: number;
  isOnline: boolean;
  messages: Message[];
}

export const initialChats: Chat[] = [
  {
    id: "maya",
    name: "Maya Santos",
    initials: "MS",
    avatarColor: "bg-[#e8c4d1]",
    lastMessage: "That sounds perfect. See you tomorrow!",
    timestamp: "26m",
    unread: 2,
    isOnline: true,
    messages: [
      {
        id: "maya-1",
        text: "Hey! Are we still on for coffee tomorrow?",
        timestamp: "32m",
        isSent: false,
      },
      {
        id: "maya-2",
        text: "Absolutely. I found a quiet spot near the park.",
        timestamp: "29m",
        isSent: true,
      },
      {
        id: "maya-3",
        text: "That sounds perfect. See you tomorrow!",
        timestamp: "26m",
        isSent: false,
      },
    ],
  },
  {
    id: "noah",
    name: "Noah Williams",
    initials: "NW",
    avatarColor: "bg-[#c8d9d5]",
    lastMessage: "The photos turned out so good.",
    timestamp: "1d",
    unread: 0,
    isOnline: false,
    messages: [
      {
        id: "noah-1",
        text: "Sending the photos from the weekend now.",
        timestamp: "1d",
        isSent: false,
      },
      {
        id: "noah-2",
        text: "The photos turned out so good.",
        timestamp: "1d",
        isSent: true,
      },
    ],
  },
  {
    id: "lena",
    name: "Lena Cruz",
    initials: "LC",
    avatarColor: "bg-[#d8cbe7]",
    lastMessage: "Thank you for checking in ✨",
    timestamp: "1w",
    unread: 0,
    isOnline: true,
    messages: [
      {
        id: "lena-1",
        text: "How has your week been going?",
        timestamp: "1w",
        isSent: true,
      },
      {
        id: "lena-2",
        text: "A little busy, but good. Thank you for checking in ✨",
        timestamp: "1w",
        isSent: false,
      },
    ],
  },
  {
    id: "team",
    name: "Weekend plans",
    isGroup: true,
    initials: "WP",
    avatarColor: "bg-[#f0d8b8]",
    lastMessage: "Let's vote on the beach house.",
    timestamp: "2w",
    unread: 4,
    isOnline: false,
    messages: [
      {
        id: "team-1",
        text: "Let's vote on the beach house.",
        timestamp: "2w",
        isSent: false,
      },
      {
        id: "team-2",
        text: "I am in. The view looks incredible.",
        timestamp: "2w",
        isSent: true,
      },
    ],
  },
];
