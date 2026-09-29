"use client";

import { SubmitEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Menu, Search, SendHorizontal } from "lucide-react";

import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Message } from "@/data/mockdata";
import { useSidebar } from "@/context/SidebarContext";

export default function NewMessagePage() {
  const router = useRouter();
  const { chats, setChats, setIsSidebarOpen } = useSidebar();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const people = chats.filter((chat) => !chat.isGroup);
  const visiblePeople = people.filter((person) =>
    person.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const selectedPerson = people.find((person) => person.id === selectedId);

  const sendMessage = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!selectedPerson || !text) return;

    const message: Message = {
      id: `${selectedPerson.id}-${selectedPerson.messages.length + 1}`,
      text,
      timestamp: "now",
      isSent: true,
    };

    setChats((previous) =>
      previous.map((chat) =>
        chat.id === selectedPerson.id
          ? {
              ...chat,
              lastMessage: text,
              timestamp: "now",
              messages: [...chat.messages, message],
            }
          : chat,
      ),
    );
    setIsSidebarOpen(false);
    router.push(`/messages/${selectedPerson.id}`);
  };

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col">
      <header className="flex h-19 shrink-0 items-center gap-3 border-b border-(--daldal-border) px-4 sm:px-8">
        <Button
          type="button"
          aria-label="Open chats menu"
          onClick={() => setIsSidebarOpen(true)}
          variant="secondary"
          iconOnly
          className="h-10 min-h-10 w-10 cursor-pointer p-0 lg:hidden"
          leftIcon={<Menu className="h-5 w-5" />}
        >
          <span className="sr-only">Open chats menu</span>
        </Button>
        <h2 className="text-lg font-bold">New message</h2>
      </header>

      <div className="flex min-h-0 flex-1 flex-col">
        <section className="mx-auto flex w-full max-w-3xl min-h-0 flex-1 flex-col px-4 py-5 sm:px-8">
          <div className="flex items-start gap-3 border-b border-(--daldal-border) pb-4">
            <span className="pt-3 text-sm font-semibold text-(--daldal-text-muted)">
              To:
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {selectedPerson ? (
                <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-(--daldal-surface-soft-2) py-1 pl-1 pr-3 text-sm font-medium">
                  <Avatar chat={selectedPerson} small />
                  <span className="max-w-40 truncate">
                    {selectedPerson.name}
                  </span>
                </span>
              ) : null}
              <div className="relative min-w-44 flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--daldal-text-muted)"
                  aria-hidden="true"
                />
                <Input
                  id="recipient-search"
                  aria-label="Search people"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search people"
                  className="h-11 cursor-text rounded-xl pl-10 pr-3"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between py-4">
            <h3 className="text-sm font-bold">People</h3>
            {selectedPerson ? (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="cursor-pointer text-xs font-semibold text-(--daldal-text-muted) hover:text-(--daldal-text)"
              >
                Change recipient
              </button>
            ) : null}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {visiblePeople.length ? (
              <ul className="flex flex-col">
                {visiblePeople.map((person) => {
                  const isSelected = selectedId === person.id;

                  return (
                    <li key={person.id}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedId(person.id)}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-left transition ${
                          isSelected
                            ? "bg-(--daldal-surface-soft-2)"
                            : "hover:bg-(--daldal-surface-soft)"
                        }`}
                      >
                        <span className="relative">
                          <Avatar chat={person} />
                          {person.isOnline ? (
                            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-(--daldal-surface) bg-(--daldal-success)" />
                          ) : null}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">
                            {person.name}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-(--daldal-text-muted)">
                            {person.isOnline
                              ? "Active now"
                              : person.lastMessage}
                          </span>
                        </span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            isSelected
                              ? "border-(--daldal-primary-active) bg-(--daldal-primary-active) text-(--daldal-text)"
                              : "border-(--daldal-border-strong)"
                          }`}
                        >
                          {isSelected ? <Check className="h-3 w-3" /> : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-3 py-8 text-center text-sm text-(--daldal-text-muted)">
                No people found for “{search}”.
              </p>
            )}
          </div>
        </section>

        <footer className="border-t border-(--daldal-border) bg-(--daldal-surface) px-4 py-4 sm:px-8">
          <form
            onSubmit={sendMessage}
            className="mx-auto flex w-full max-w-3xl items-end gap-3"
          >
            <label className="sr-only" htmlFor="new-message-draft">
              Write a message
            </label>
            <textarea
              id="new-message-draft"
              rows={2}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={!selectedPerson}
              placeholder={
                selectedPerson
                  ? `Message ${selectedPerson.name}...`
                  : "Select a person to write a message"
              }
              className="min-h-11 min-w-0 flex-1 resize-y rounded-xl border border-(--daldal-border) bg-(--daldal-input-bg) px-4 py-3 text-sm text-(--daldal-text) outline-none transition placeholder:text-(--daldal-text-muted) focus:border-(--daldal-primary-active) focus:ring-4 focus:ring-(--daldal-primary) disabled:cursor-not-allowed disabled:opacity-60"
            />
            <Button
              type="submit"
              aria-label="Send message"
              title="Send message"
              iconOnly
              disabled={!selectedPerson || !draft.trim()}
              className="h-11 min-h-11 w-11 shrink-0 cursor-pointer p-0"
              leftIcon={<SendHorizontal className="h-5 w-5" />}
            >
              <span className="sr-only">Send message</span>
            </Button>
          </form>
        </footer>
      </div>
    </section>
  );
}
