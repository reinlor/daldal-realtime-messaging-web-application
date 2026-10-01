"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { SubmitEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "@/public/icons/Logo.svg";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createClient } from "@/utils/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const supabase = createClient();

  // State Management
  const [form, setForm] = useState({
    username: "",
    dateOfBirth: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Field Update Helper
  function updateField(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  // Supabase Signup Handler
  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          display_name: form.username,
          date_of_birth: form.dateOfBirth,
          phone: form.phone,
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setIsLoading(false);
      return;
    }

    if (data.session) {
      router.push("/");
      router.refresh();
      return;
    }

    setMessage(
      "Account created. Check your email to confirm your account before logging in.",
    );
    setIsLoading(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-(--daldal-surface) px-6 py-8 text-(--daldal-text) sm:px-10">
      <section className="w-full max-w-lg">
        {/* Navigation & Header Section */}
        <header className="mb-8">
          <nav
            className="mb-6 flex items-center justify-between gap-4"
            aria-label="Page navigation"
          >
            <Link
              href="/auth/login"
              aria-label="Back to login"
              className="inline-flex items-center gap-1 md:gap-2 rounded-full border border-(--daldal-border) bg-(--daldal-surface-soft) px-4 py-2 text-[10px] md:text-sm font-semibold text-(--daldal-text-soft) transition hover:bg-(--daldal-surface-soft-2) hover:text-(--daldal-text) focus:outline-none focus-visible:ring-4 focus-visible:ring-(--daldal-primary)"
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
            <h1 className="max-w-120 text-balance text-4xl font-black leading-[1.05] tracking-[-0.045em] text-(--daldal-text) md:text-6xl">
              Create your Daldal account
            </h1>
          </div>

          <p className="mt-4 max-w-xl text-sm md:text-base leading-7 text-(--daldal-text-soft)">
            Join Daldal and stay connected with the people who matter.
          </p>
        </header>

        {/* Registration Form */}
        <form
          onSubmit={handleSubmit}
          className="flex w-full flex-col space-y-4"
        >
          <Input
            label="Username"
            id="username"
            type="text"
            autoComplete="username"
            placeholder="e.g., daldal_user"
            className="h-12"
            value={form.username}
            onChange={(event) => updateField("username", event.target.value)}
            required
          />

          <Input
            label="Date of Birth"
            id="date-of-birth"
            type="date"
            autoComplete="bday"
            placeholder="YYYY-MM-DD"
            className="h-12"
            value={form.dateOfBirth}
            onChange={(event) => updateField("dateOfBirth", event.target.value)}
            required
          />

          <Input
            label="Email Address"
            id="email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            className="h-12"
            value={form.email}
            onChange={(event) => updateField("email", event.target.value)}
            required
          />

          <Input
            label="Phone Number"
            id="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+63 555 123 4567"
            className="h-12"
            value={form.phone}
            onChange={(event) => updateField("phone", event.target.value)}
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
            minLength={8}
            value={form.password}
            onChange={(event) => updateField("password", event.target.value)}
            required
          />

          <Input
            label="Confirm Password"
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            placeholder="Confirm password"
            className="h-12"
            value={form.confirmPassword}
            onChange={(event) =>
              updateField("confirmPassword", event.target.value)
            }
            required
          />

          {/* Feedback Messages */}
          {error && (
            <p
              role="alert"
              className="text-sm font-medium text-(--daldal-error)"
            >
              {error}
            </p>
          )}

          {message && (
            <p
              role="status"
              className="text-sm font-medium text-(--daldal-success)"
            >
              {message}
            </p>
          )}

          {/* Form Submit */}
          <div className="pt-4">
            <Button
              className="w-full"
              variant="primary"
              type="submit"
              loading={isLoading}
            >
              {isLoading ? "Creating account..." : "Create Account"}
            </Button>
          </div>

          {/* Footer */}
          <footer className="pt-2 text-center text-sm text-(--daldal-text-muted) sm:text-left">
            Already have an account?{" "}
            <Link
              href="/auth/login"
              className="font-bold text-(--daldal-text) hover:text-(--daldal-text-soft)"
            >
              Log in
            </Link>
          </footer>
        </form>
      </section>
    </main>
  );
}
