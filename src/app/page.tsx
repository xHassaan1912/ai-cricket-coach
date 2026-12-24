export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-300">
        Scaffold Ready
      </span>
      <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
        AI Cricket Coach
      </h1>
      <p className="max-w-xl text-sm text-slate-400 sm:text-base">
        Feature-first Next.js scaffold initialized. Features are built cleanly on
        dedicated branches per AGENTS.md.
      </p>
    </main>
  );
}
