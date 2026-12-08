import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

import Logo from "@/public/icons/Logo.svg";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const Home = () => {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-background p-6 text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,var(--daldal-primary)_0%,transparent_48%)] opacity-35"
      />

      <div className="relative z-10 flex w-full min-w-0 max-w-md flex-col items-center gap-6">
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

        <Card className="w-full text-center shadow-md">
          <CardHeader className="items-center justify-items-center gap-3 text-center">
            <Badge variant="soft" className="gap-2 px-3 py-1">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
              </span>
              Active Development
            </Badge>

            <div className="space-y-1.5">
              <CardTitle className="text-2xl font-black tracking-tight">
                Work in Progress
              </CardTitle>
              <CardDescription>
                Most features and parts of this application are currently under
                active development.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            <div className="rounded-xl border border-border bg-(--daldal-surface-soft) p-4 text-left">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Tech Stack
              </h2>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">Next.js</Badge>
                <Badge variant="outline">Tailwind CSS</Badge>
                <Badge variant="outline">Supabase</Badge>
              </div>
            </div>
          </CardContent>

          <Separator />

          <CardFooter className="pt-0">
            <Link
              href="/auth/login"
              className={buttonVariants({
                variant: "primary",
                size: "lg",
                className: "w-full gap-2",
              })}
            >
              <span>Test the Application</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
};

export default Home;
