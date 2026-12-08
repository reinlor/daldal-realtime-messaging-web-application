import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="grid min-h-dvh lg:grid-cols-[minmax(480px,0.95fr)_minmax(440px,1.05fr)]">
        <section className="flex min-w-0 items-center justify-center px-6 py-10 sm:px-10 lg:px-14">
          <div className="w-full min-w-0 max-w-xl">{children}</div>
        </section>

        <aside
          className="relative isolate hidden min-h-dvh min-w-0 overflow-hidden border-l border-border bg-[linear-gradient(145deg,var(--daldal-primary)_0%,var(--daldal-surface-soft)_55%,var(--daldal-surface-soft-2)_100%)] p-12 lg:flex lg:flex-col lg:items-center lg:justify-center"
          aria-hidden="true"
        >
          <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/35 blur-3xl dark:bg-white/5" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-(--daldal-primary-active)/25 blur-3xl" />

          <div className="relative w-full min-w-0 max-w-md space-y-5 rounded-3xl border border-border/80 bg-card/85 p-6 shadow-xl backdrop-blur-md">
            <div className="flex min-w-0 items-center justify-between gap-2 border-b border-border pb-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground">
                  MS
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">Maya Santos</p>
                  <p className="truncate text-xs text-(--daldal-success)">Online now</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-(--daldal-surface-soft-2) px-2.5 py-1 text-[11px] font-semibold text-(--daldal-text-soft)">
                Live chat
              </span>
            </div>

            <div className="space-y-3 text-sm">
              <div className="max-w-[82%] rounded-2xl rounded-bl-md border border-border bg-background px-4 py-2.5 text-foreground shadow-2xs">
                Hey! Are we still on for coffee later?
              </div>
              <div className="ml-auto max-w-[82%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground shadow-2xs">
                Always! Bringing snacks too.
              </div>
              <div className="max-w-[75%] rounded-2xl rounded-bl-md border border-border bg-background px-4 py-2.5 text-foreground shadow-2xs">
                See you at 4!
              </div>
            </div>

            <p className="pt-2 text-xs font-medium text-muted-foreground">
              Warm, real-time conversations built for everyday catch-ups.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
