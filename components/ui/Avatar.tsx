"use client";

import * as React from "react";
import Image from "next/image";

import { FormattedChat } from "@/context/SidebarContext";
import { cn } from "@/lib/utils";

export type AvatarSize = "sm" | "default" | "lg";

const sizeClasses: Record<AvatarSize, string> = {
  sm: "h-8 w-8 text-[10px]",
  default: "h-11 w-11 text-xs",
  lg: "h-14 w-14 text-sm",
};

const sizePixels: Record<AvatarSize, string> = {
  sm: "32px",
  default: "44px",
  lg: "56px",
};

export interface AvatarProps extends React.ComponentProps<"span"> {
  chat?: Pick<FormattedChat, "name" | "avatarUrl"> | null;
  name?: string;
  avatarUrl?: string | null;
  small?: boolean;
  size?: AvatarSize;
}

function getInitials(displayName: string): string {
  return (
    displayName
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U"
  );
}

function Avatar({
  chat,
  name,
  avatarUrl,
  small = false,
  size,
  className,
  children,
  ...props
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const resolvedSize: AvatarSize = size ?? (small ? "sm" : "default");

  if (children) {
    return (
      <span
        data-slot="avatar"
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full select-none",
          sizeClasses[resolvedSize],
          className,
        )}
        {...props}
      >
        {children}
      </span>
    );
  }

  const displayName = name || chat?.name || "User";
  const imageSrc = avatarUrl ?? chat?.avatarUrl;
  const showImage = Boolean(imageSrc && failedSrc !== imageSrc);

  return (
    <span
      data-slot="avatar"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full select-none",
        sizeClasses[resolvedSize],
        className,
      )}
      {...props}
    >
      {showImage && imageSrc ? (
        <Image
          src={imageSrc}
          alt={displayName}
          fill
          sizes={sizePixels[resolvedSize]}
          className="object-cover"
          onError={() => setFailedSrc(imageSrc)}
        />
      ) : (
        <AvatarFallback aria-hidden="true">
          {getInitials(displayName)}
        </AvatarFallback>
      )}
    </span>
  );
}

function AvatarImage({
  className,
  alt = "",
  src,
  ...props
}: React.ComponentProps<typeof Image>) {
  return (
    <Image
      data-slot="avatar-image"
      src={src}
      alt={alt}
      fill
      className={cn("aspect-square size-full object-cover", className)}
      {...props}
    />
  );
}

function AvatarFallback({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="avatar-fallback"
      className={cn(
        "flex size-full items-center justify-center rounded-full bg-muted font-bold text-foreground",
        className,
      )}
      {...props}
    />
  );
}

function AvatarBadge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="avatar-badge"
      className={cn(
        "absolute right-0 bottom-0 size-3 rounded-full border-2 border-background bg-(--daldal-success)",
        className,
      )}
      {...props}
    />
  );
}

export { Avatar, AvatarImage, AvatarFallback, AvatarBadge };
