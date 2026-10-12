import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-(--daldal-surface) text-(--daldal-text)">
      <div className="grid min-h-screen lg:grid-cols-[minmax(520px,0.95fr)_minmax(480px,1.05fr)]">
        <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-14">
          <div className="w-full max-w-xl">{children}</div>
        </section>

        <aside
          className="relative isolate hidden min-h-screen overflow-hidden bg-[linear-gradient(135deg,var(--daldal-primary)_0%,var(--daldal-surface-soft)_100%)] lg:flex lg:items-center lg:justify-center"
          aria-hidden="true"
        />
      </div>
    </main>
  );
}
