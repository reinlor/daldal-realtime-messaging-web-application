import { createClient } from "@/utils/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <h1 className="text-2xl font-bold">Welcome to Daldal</h1>

      <p className="mt-4 text-zinc-600">
        {user ? `Logged in as ${user.email}` : "You are not logged in."}
      </p>
    </main>
  );
}