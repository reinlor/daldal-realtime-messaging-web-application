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

import { Chat } from "@/data/mockdata";

interface AvatarProps {
  chat: Pick<Chat, "initials" | "avatarColor">;
  small?: boolean;
}

export function Avatar({ chat, small = false }: AvatarProps) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-bold text-(--daldal-text) ${
        chat.avatarColor
      } ${small ? "h-8 w-8 text-[10px]" : "h-11 w-11 text-xs"}`}
      aria-hidden="true"
    >
      {chat.initials}
    </span>
  );
}