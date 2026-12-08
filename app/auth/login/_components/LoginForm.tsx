"use client";

import Link from "next/link";
import Image from "next/image";
import { SubmitEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff } from "lucide-react";

import Logo from "@/public/icons/Logo.svg";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/Input";
import { Separator } from "@/components/ui/separator";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const credentialsRef = useRef({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    const submittedCredentials = credentialsRef.current;

    const credentialsUnchanged = () =>
      credentialsRef.current.email === submittedCredentials.email &&
      credentialsRef.current.password === submittedCredentials.password;

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        if (credentialsUnchanged()) setError(signInError.message);
        setIsLoading(false);
        return;
      }

      router.push("/messages");
      router.refresh();
    } catch {
      if (credentialsUnchanged()) setError("Log in failed. Try again.");
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full min-w-0 max-w-xl">
      {/* Page Header */}
      <header className="mb-8">
        <div className="mb-8 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1f1d20] p-1.5 shadow-sm">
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

        <Badge
          variant="soft"
          className="mb-5 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em]"
        >
          Welcome back
        </Badge>
        <h1 className="max-w-120 text-balance text-4xl font-black leading-[1.05] tracking-[-0.045em] text-foreground md:text-5xl">
          Talk, laugh, Daldal.
        </h1>

        <p className="mt-4 max-w-lg text-sm leading-7 text-(--daldal-text-soft) md:text-base">
          The personal messaging app for staying close to the people who matter
          — chat, share, and enjoy everyday daldalan.
        </p>
      </header>

      {/* Authentication Form */}
      <Card className="shadow-sm">
        <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-6">
          <CardContent className="space-y-5">
            <Input
              label="Email"
              id="username-or-email"
              type="text"
              autoComplete="username"
              placeholder="Email"
              className="h-12"
              value={email}
              onChange={(event) => {
                const value = event.target.value;
                credentialsRef.current.email = value;
                setEmail(value);
                setError("");
              }}
              required
            />

            <Input
              label="Password"
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className="h-12"
              value={password}
              onChange={(event) => {
                const value = event.target.value;
                credentialsRef.current.password = value;
                setPassword(value);
                setError("");
              }}
              endAdornment={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              }
              required
            />

            {error ? (
              <Alert variant="destructive" role="alert">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <Link
                href="/auth/forgotpass"
                className="text-sm font-semibold text-(--daldal-text-soft) transition hover:text-foreground"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              className="w-full"
              variant="primary"
              size="lg"
              type="submit"
              loading={isLoading}
            >
              {isLoading ? "Logging in..." : "Log in"}
            </Button>
          </CardContent>

          <Separator />

          <CardFooter className="text-sm text-muted-foreground">
            <p>
              New to Daldal?{" "}
              <Link
                href="/auth/signup"
                className="font-bold text-foreground transition hover:text-(--daldal-text-soft)"
              >
                Create an account
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
