import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import Logo from "@/public/icons/Logo.svg";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function SignupPage() {
  return (
    <main className="min-h-screen bg-(--daldal-surface) text-(--daldal-text)">
      <div className="grid min-h-screen lg:grid-cols-[minmax(520px,0.95fr)_minmax(480px,1.05fr)]">
        {/* Left Column: Interactive Form Area */}
        <section className="flex items-center justify-center px-6 py-8 sm:px-10 lg:px-14">
          <div className="w-full max-w-2xl">
            {/* Page / Form Header */}
            <header className="mb-8">
              <nav
                className="mb-6 flex items-center justify-between gap-4"
                aria-label="Page navigation"
              >
                <Link
                  href="/login"
                  aria-label="Back to login"
                  className="inline-flex items-center gap-2 rounded-full border border-(--daldal-border) bg-(--daldal-surface-soft) px-4 py-2 text-sm font-semibold text-(--daldal-text-soft) transition hover:bg-(--daldal-surface-soft-2) hover:text-(--daldal-text) focus:outline-none focus-visible:ring-4 focus-visible:ring-(--daldal-primary)"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Login</span>
                </Link>

                <div className="flex items-center gap-3">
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
              </nav>

              <div>
                <span className="mb-6 inline-flex items-center rounded-full border border-(--daldal-border) bg-(--daldal-surface-soft) px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-(--daldal-text-soft)">
                  Create your account
                </span>
                <h1 className="max-w-120 text-balance text-5xl font-black leading-[1.05] tracking-[-0.045em] text-(--daldal-text) sm:text-6xl">
                  Create your Daldal account
                </h1>
              </div>

              <p className="mt-4 max-w-xl text-base leading-7 text-(--daldal-text-soft)">
                Join Daldal and stay connected with the people who matter.
              </p>
            </header>

            {/* Account Registration Form */}
            <form className="w-full max-w-2xl space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="First Name"
                  id="first-name"
                  type="text"
                  autoComplete="given-name"
                  placeholder="First name"
                  className="h-12"
                  required
                />

                <Input
                  label="Last Name"
                  id="last-name"
                  type="text"
                  autoComplete="family-name"
                  placeholder="Last name"
                  className="h-12"
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Date of Birth"
                  id="date-of-birth"
                  type="date"
                  autoComplete="bday"
                  placeholder="YYYY-MM-DD"
                  className="h-12"
                  required
                />

                <Input
                  label="Email Address"
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  className="h-12"
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Phone Number"
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+63 555 123 4567"
                  className="h-12"
                  required
                />

                <Input
                  label="Password"
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Create a password"
                  className="h-12"
                  helperText="Use 8+ characters"
                  required
                />
              </div>

              <Input
                label="Confirm Password"
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                placeholder="Confirm password"
                className="h-12"
                required
              />

              <div className="pt-4">
                <Button className="w-full" variant="primary" type="submit">
                  Create Account
                </Button>
              </div>

              {/* Form / Page Footer */}
              <footer className="pt-2 text-center text-sm text-(--daldal-text-muted) sm:text-left">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-bold text-(--daldal-text) hover:text-(--daldal-text-soft)"
                >
                  Log in
                </Link>
              </footer>
            </form>
          </div>
        </section>

        {/* Right Column: Decorative Visual Side */}
        <aside
          className="relative isolate hidden min-h-screen overflow-hidden bg-[linear-gradient(135deg,var(--daldal-primary)_0%,var(--daldal-surface-soft)_100%)] lg:flex lg:items-center lg:justify-center"
          aria-hidden="true"
        />
      </div>
    </main>
  );
}
