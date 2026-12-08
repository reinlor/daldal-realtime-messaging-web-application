"use client";

import Link from "next/link";
import Image from "next/image";
import { AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { SubmitEvent, useState } from "react";
import { useRouter } from "next/navigation";

import Logo from "@/public/icons/Logo.svg";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/Input";
import { Separator } from "@/components/ui/separator";
import { createClient } from "@/lib/supabase/client";

export default function SignupForm() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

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
    if (field === "password" || field === "confirmPassword") {
      setError((currentError) =>
        currentError === "Passwords do not match." ? "" : currentError,
      );
    }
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
    try {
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
    } catch {
      setError(
        "We couldn't confirm your signup. Check your email for a confirmation link, or try logging in.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full min-w-0 max-w-xl">
      {/* Navigation & Header Section */}
      <header className="mb-8">
        <nav
          className="mb-6 flex flex-wrap items-center justify-between gap-4"
          aria-label="Page navigation"
        >
          <Link
            href="/auth/login"
            aria-label="Back to login"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "gap-2 rounded-full",
            })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Login</span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1f1d20] p-1.5 shadow-sm">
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

        <Badge
          variant="soft"
          className="mb-5 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em]"
        >
          Create your account
        </Badge>
        <h1 className="max-w-120 text-balance text-4xl font-black leading-[1.05] tracking-[-0.045em] text-foreground md:text-5xl">
          Create your Daldal account
        </h1>

        <p className="mt-4 max-w-xl text-sm leading-7 text-(--daldal-text-soft) md:text-base">
          Join Daldal and stay connected with the people who matter.
        </p>
      </header>

      {/* Registration Form */}
      <Card className="shadow-sm">
        <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-6">
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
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
                onChange={(event) =>
                  updateField("dateOfBirth", event.target.value)
                }
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
            </div>

            {/* Feedback Messages */}
            {error ? (
              <Alert variant="destructive" role="alert">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            {message ? (
              <Alert variant="success" role="status">
                <CheckCircle2 aria-hidden="true" />
                <AlertDescription>{message}</AlertDescription>
              </Alert>
            ) : null}

            <div className="pt-2">
              <Button
                className="w-full"
                variant="primary"
                size="lg"
                type="submit"
                loading={isLoading}
              >
                {isLoading ? "Creating account..." : "Create Account"}
              </Button>
            </div>
          </CardContent>

          <Separator />

          <CardFooter className="justify-center text-sm text-muted-foreground sm:justify-start">
            <p>
              Already have an account?{" "}
              <Link
                href="/auth/login"
                className="font-bold text-foreground transition hover:text-(--daldal-text-soft)"
              >
                Log in
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
