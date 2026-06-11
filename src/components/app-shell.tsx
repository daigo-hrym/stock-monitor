import Link from "next/link";

const navigation = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/research-themes", label: "Research Themes" },
  { href: "/companies", label: "Companies" },
  { href: "/cards", label: "Cards" },
  { href: "/financial-snapshots", label: "Financial Snapshots" },
  { href: "/watchlist", label: "Watchlist" },
  { href: "/notifications", label: "Notifications" },
];

const principles = [
  "AIは最終投資判断をしない",
  "Buy / Monitor / Pass / Exit は人間が判断する",
  "当初仮説と現在状況のギャップを追う",
];

export function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="border-b border-slate-800 bg-slate-950 px-5 py-6 text-slate-100 lg:min-h-screen lg:border-r lg:border-b-0">
        <div className="lg:sticky lg:top-6">
          <Link href="/dashboard" className="block">
            <p className="text-xs font-medium tracking-[0.2em] text-cyan-400 uppercase">
              Local-first research
            </p>
            <p className="mt-2 text-lg font-semibold tracking-tight">
              stock-thesis-monitor
            </p>
          </Link>

          <nav className="mt-6 flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="shrink-0 rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <section className="mt-8 hidden rounded-xl border border-slate-800 bg-slate-900/70 p-4 lg:block">
            <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Decision principles
            </h2>
            <ul className="mt-3 space-y-3 text-xs leading-5 text-slate-300">
              {principles.map((principle) => (
                <li key={principle}>{principle}</li>
              ))}
            </ul>
          </section>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="border-b border-slate-200 bg-white px-6 py-4 lg:px-10">
          <p className="text-sm text-slate-600">
            仮説を記録し、事実の変化を追い、判断は人間が行う。
          </p>
        </header>
        <main className="px-6 py-8 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
