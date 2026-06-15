import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { getNotificationOverview } from "@/lib/dashboard-data";

const navigation = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/companies", label: "Companies" },
  { href: "/cards", label: "Gallery" },
  { href: "/comparison", label: "Comparison" },
  { href: "/dictionary", label: "Measures" },
  { href: "/research-themes", label: "Research" },
];

export async function AppShell({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { counts } = await getNotificationOverview();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="border-b border-slate-800 bg-slate-950 px-5 py-6 text-slate-100 lg:min-h-screen lg:border-r lg:border-b-0">
        <div className="lg:sticky lg:top-6">
          <Link href="/dashboard" className="block">
            <p className="text-xl font-semibold tracking-tight text-cyan-400">
              Stock Gallery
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
        </div>
      </aside>

      <div className="min-w-0">
        <AppHeader counts={counts} />
        <main className="px-6 py-8 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
