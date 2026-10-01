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

import Image from "next/image";
import { FormattedChat } from "@/context/SidebarContext";

interface AvatarProps {
  chat?: Pick<FormattedChat, "name" | "avatarUrl"> | null;
  name?: string;
  avatarUrl?: string | null;
  small?: boolean;
}

export function Avatar({ chat, name, avatarUrl, small = false }: AvatarProps) {
  const displayName = name || chat?.name || "User";
  const imageSrc = avatarUrl ?? chat?.avatarUrl;

  const initials = displayName
    .trim()
    .split(" ")
    .map((word) => word[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "U";

  const sizeClasses = small ? "h-8 w-8 text-[10px]" : "h-11 w-11 text-xs";

  if (imageSrc) {
    return (
      <span className={`relative shrink-0 overflow-hidden rounded-full ${sizeClasses}`}>
        <Image
          src={imageSrc}
          alt={displayName}
          fill
          className="object-cover"
        />
      </span>
    );
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-(--daldal-surface-soft-2) font-bold text-(--daldal-text) ${sizeClasses}`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}