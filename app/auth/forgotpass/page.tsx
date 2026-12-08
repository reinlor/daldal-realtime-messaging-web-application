import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";

import Logo from "@/public/icons/Logo.svg";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/Input";
import { Separator } from "@/components/ui/separator";

export default function ForgotPasswordPage() {
  return (
    <Card className="w-full min-w-0 max-w-xl rounded-3xl p-2 shadow-sm sm:p-4">
      <CardHeader className="gap-4">
        <nav
          className="mb-2 flex flex-wrap items-center justify-between gap-4"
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

          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1f1d20] p-1.5 shadow-sm">
            <Image
              src={Logo}
              alt="Daldal logo"
              className="h-full w-full object-contain"
              priority
            />
          </span>
        </nav>

        <div>
          <Badge
            variant="soft"
            className="mb-4 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em]"
          >
            Reset access
          </Badge>
          <CardTitle className="text-balance text-2xl font-black leading-tight tracking-[-0.035em] md:text-4xl">
            Reset your password
          </CardTitle>
          <CardDescription className="mt-3 text-sm leading-6 text-(--daldal-text-soft)">
            Enter the email address connected to your Daldal account and we’ll
            help you get back in.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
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

          <Button className="w-full" variant="primary" size="lg" type="submit">
            Send reset link
          </Button>
        </form>
      </CardContent>

      <Separator />

      <CardFooter className="text-sm text-muted-foreground">
        <p>
          Remember your password?{" "}
          <Link
            href="/auth/login"
            className="font-bold text-foreground transition hover:text-(--daldal-text-soft)"
          >
            Log in
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
