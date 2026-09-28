"use client"
import { Button } from "@/components/ui/Button";
import { Menu } from "lucide-react";
import { useSidebar } from "@/context/SidebarContext";

export default function ChatsIndexPage() {
  const { setIsSidebarOpen } = useSidebar();

  return (
    <div className="flex flex-1 items-center justify-center p-8 text-center text-(--daldal-text-muted)">
      <Button
        type="button"
        aria-label="Open chats menu"
        onClick={() => setIsSidebarOpen(true)}
        variant="secondary"
        iconOnly
        className="absolute left-3 top-3 h-10 min-h-10 w-10 cursor-pointer p-0 lg:hidden"
        leftIcon={<Menu className="h-5 w-5" />}
      >
        <span className="sr-only">Open chats menu</span>
      </Button>
      <p className="text-sm font-medium">Select a conversation to start chatting.</p>
    </div>
  );
}