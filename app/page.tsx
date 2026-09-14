import { createClient } from "@/utils/supabase/server";

export default async function Home() {
  // Initialize the Supabase server client
  const supabase = await createClient();
  
  
  // TODO: This is a test function, you may remove this block
  await supabase.auth.signInWithPassword({
    email: "sample@gmail.com",
    password: "2EJu2Bn4*dfh727",
  });
  
  const { data: { user } } = await supabase.auth.getUser();
  console.log(user)
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <h1 className="text-2xl font-bold">Supabase Connection Test</h1>
      
      <p className="mt-4 text-zinc-600">
        Status: {user ? `Logged in as ${user.email}` : "Not logged in (Connection successful!)"}
      </p>
    </main>
  );
}