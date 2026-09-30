import Link from "next/link";

const Home = () => {

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-950 p-6 text-gray-100">
      <div className="w-full max-w-md space-y-8 rounded-2xl border border-gray-800 bg-gray-900/60 p-8 text-center shadow-xl backdrop-blur-sm">

        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-400">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500"></span>
          </span>
          Active Development
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Work in Progress
          </h1>
          <p className="text-sm text-gray-400">
            Most features and parts of this application are currently under active development.
          </p>
        </div>

        {/* Tech Stack Card */}
        <div className="rounded-xl border border-gray-800/80 bg-gray-950/50 p-4 text-left">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Tech Stack
          </h2>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-md border border-gray-700 bg-gray-800 px-2.5 py-1 text-xs font-medium text-gray-200">
              Next.js
            </span>
            <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300">
              Tailwind CSS
            </span>
            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
              Supabase
            </span>
          </div>
        </div>

        <div>
          <Link
            href="/auth/login"
            className="inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 active:scale-[0.98]"
          >
            Test the Application
          </Link>
        </div>

      </div>
    </main>
  )
}

export default Home