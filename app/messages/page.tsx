"use client";

import Link from "next/link";
import { Menu, MessageSquare, SquarePen } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useSidebar } from "@/context/SidebarContext";

export default function ChatsIndexPage() {
  const { setIsSidebarOpen } = useSidebar();

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-(--daldal-surface-soft)">
      <header className="flex h-19 shrink-0 items-center gap-3 border-b border-border bg-background px-4 sm:px-8 lg:hidden">
        <Button
          type="button"
          aria-label="Open chats menu"
          onClick={() => setIsSidebarOpen(true)}
          variant="secondary"
          size="icon"
          iconOnly
          leftIcon={<Menu className="h-5 w-5" />}
        >
          <span className="sr-only">Open chats menu</span>
        </Button>
        <span className="text-sm font-bold tracking-tight">Messages</span>
      </header>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-6 sm:p-8">
        <Card className="w-full max-w-sm text-center shadow-sm">
          <CardHeader className="items-center justify-items-center gap-3 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-2xs">
              <MessageSquare className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <CardTitle className="text-lg font-bold">
                Your Daldal inbox
              </CardTitle>
              <CardDescription>
                Select a conversation to start chatting.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="pt-0">
            <Link
              href="/messages/new"
              className={buttonVariants({
                variant: "primary",
                className: "w-full gap-2",
              })}
            >
              <SquarePen className="h-4 w-4" aria-hidden="true" />
              <span>Start a new message</span>
            </Link>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
