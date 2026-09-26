import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import Logo from "@/public/icons/Logo.svg";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function ForgotPasswordPage() {
  return (
    <main className="min-h-screen bg-(--daldal-surface) text-(--daldal-text)">
      <section className="flex min-h-screen items-center justify-center px-6 py-10">
        <div className="w-full max-w-xl rounded-4xl border border-(--daldal-border) bg-(--daldal-surface) p-8 shadow-sm sm:p-10">
          {/* Card Header Section */}
          <header className="mb-8">
            <nav
              className="mb-7 flex items-center justify-between"
              aria-label="Page navigation"
            >
              <Link
                href="/auth/login"
                aria-label="Back to login"
                className="inline-flex items-center gap-1 md:gap-2 rounded-full border border-(--daldal-border) bg-(--daldal-surface-soft) px-4 py-2 text-xs md:text-sm font-semibold text-(--daldal-text-soft) transition hover:bg-(--daldal-surface-soft-2) hover:text-(--daldal-text) focus:outline-none focus-visible:ring-4 focus-visible:ring-(--daldal-primary)"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Login</span>
              </Link>

              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-(--daldal-text) text-(--daldal-surface)">
                <Image
                  src={Logo}
                  alt="Daldal logo"
                  className="h-full w-full object-contain"
                  priority
                />
              </span>
            </nav>

            <div>
              <span className="mb-6 inline-flex items-center rounded-full border border-(--daldal-border) bg-(--daldal-surface-soft) px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-(--daldal-text-soft)">
                Reset access
              </span>
              <h1 className="text-balance text-2xl md:text-4xl font-black leading-tight tracking-[-0.035em] text-(--daldal-text)">
                Reset your password
              </h1>
            </div>

            <p className="mt-4 text-[14px] md:text-sm leading-6 text-(--daldal-text-soft)">
              Enter the email address connected to your Daldal account and we’ll
              help you get back in.
            </p>
          </header>

          {/* Reset Request Form */}
          <form className="space-y-5">
            <Input
              label="Email Address"
              id="email-address"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              className="h-12"
              required
            />

            <Button className="w-full" variant="primary" type="submit">
              Send reset link
            </Button>
          </form>

          {/* Card Footer */}
          <footer className="pt-6 text-sm text-(--daldal-text-muted)">
            Remember your password?{" "}
            <Link
              href="/auth/login"
              className="font-bold text-(--daldal-text) hover:text-(--daldal-text-soft)"
            >
              Log in
            </Link>
          </footer>
        </div>
      </section>
    </main>
  );
}
