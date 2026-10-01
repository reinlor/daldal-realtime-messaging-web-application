"use client";

import Link from "next/link";
import Image from "next/image";
import { SubmitEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "@/public/icons/Logo.svg";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createClient } from "@/utils/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setIsLoading(false);
      return;
    }

    router.push("/messages");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-(--daldal-surface) text-(--daldal-text)">
      <div className="grid min-h-screen lg:grid-cols-[minmax(520px,0.95fr)_minmax(480px,1.05fr)]">
        {/* Left Column: Form & Interaction Area */}
        <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-14">
          <div className="w-full max-w-xl">
            {/* Page Header */}
            <header className="mb-8">
              <div className="mb-10 flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-(--daldal-text) text-(--daldal-surface) shadow-sm">
                  <Image
                    src={Logo}
                    alt="Daldal logo"
                    className="h-full w-full object-contain"
                    priority
                  />
                </span>
                <span className="text-xs font-black uppercase tracking-[0.22em] text-(--daldal-text-soft)">
                  Daldal
                </span>
              </div>

              <div>
                <span className="mb-6 inline-flex items-center rounded-full border border-(--daldal-border) bg-(--daldal-surface-soft) px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-(--daldal-text-soft)">
                  Welcome back
                </span>
                <h1 className="max-w-120 text-balance text-4xl font-black leading-[1.05] tracking-[-0.045em] text-(--daldal-text) md:text-6xl">
                  Talk, laugh, Daldal.
                </h1>
              </div>

              <p className="mt-4 max-w-lg text-sm md:text-base leading-7 text-(--daldal-text-soft)">
                The personal messaging app for staying close to the people who
                matter — chat, share, and enjoy everyday daldalan.
              </p>
            </header>

            {/* Authentication Form */}
            <form onSubmit={handleSubmit} className="w-full max-w-xl space-y-5">
              <Input
                label="Username or Email"
                id="username-or-email"
                type="text"
                autoComplete="username"
                placeholder="Username or email"
                className="h-12"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <Input
                label="Password"
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className="h-12"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />

              {error && (
                <p
                  role="alert"
                  className="text-sm font-medium text-(--daldal-error)"
                >
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4">
                <Link
                  href="/auth/forgotpass"
                  className="text-sm font-semibold text-(--daldal-text-soft) transition hover:text-(--daldal-text)"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="pt-4">
                <Button
                  className="w-full"
                  variant="primary"
                  type="submit"
                  loading={isLoading}
                >
                  {isLoading ? "Logging in..." : "Log in"}
                </Button>
              </div>

              {/* Form / Page Footer */}
              <footer className="pt-2 text-sm text-(--daldal-text-muted)">
                New to Daldal?{" "}
                <Link
                  href="/auth/signup"
                  className="font-bold text-(--daldal-text) hover:text-(--daldal-text-soft)"
                >
                  Create an account
                </Link>
              </footer>
            </form>
          </div>
        </section>

        {/* Right Column: Decorative Background */}
        <aside
          className="relative isolate hidden min-h-screen overflow-hidden bg-[linear-gradient(135deg,var(--daldal-primary)_0%,var(--daldal-surface-soft)_100%)] lg:flex lg:items-center lg:justify-center"
          aria-hidden="true"
        />
      </div>
    </main>
  );
}
