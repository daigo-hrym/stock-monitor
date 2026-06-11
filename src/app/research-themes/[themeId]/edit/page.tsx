import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateResearchTheme } from "@/app/research-themes/actions";
import { ResearchThemeStatus } from "@/generated/prisma/enums";
import { FormMessage } from "@/components/form-message";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Edit Research Theme",
};

type EditResearchThemePageProps = {
  params: Promise<{
    themeId: string;
  }>;
  searchParams: Promise<{
    error?: string;
  }>;
};

const inputClassName =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

const statusLabels: Record<ResearchThemeStatus, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  PAUSED: "Paused",
  ARCHIVED: "Archived",
};

export default async function EditResearchThemePage({
  params,
  searchParams,
}: EditResearchThemePageProps) {
  const { themeId } = await params;
  const [theme, message] = await Promise.all([
    prisma.researchTheme.findUnique({
      where: { id: themeId },
    }),
    searchParams,
  ]);

  if (!theme) {
    notFound();
  }

  const updateAction = updateResearchTheme.bind(null, theme.id);

  return (
    <div className="space-y-8">
      <Link
        href="/research-themes"
        className="inline-flex text-sm font-medium text-cyan-700 hover:underline"
      >
        ← Researchへ戻る
      </Link>

      <header>
        <p className="text-xs font-semibold tracking-[0.18em] text-cyan-700 uppercase">
          Research Theme
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
          Edit Research Theme
        </h1>
      </header>

      <FormMessage error={message.error} />

      <form
        action={updateAction}
        className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <label className="text-sm font-medium text-slate-700">
          title
          <input
            className={inputClassName}
            name="title"
            defaultValue={theme.title}
            maxLength={120}
            required
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          purpose
          <textarea
            className={inputClassName}
            name="purpose"
            defaultValue={theme.purpose}
            rows={4}
            maxLength={1000}
            required
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          searchCriteria
          <textarea
            className={inputClassName}
            name="searchCriteria"
            defaultValue={theme.searchCriteria}
            rows={4}
            maxLength={2000}
            required
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          status
          <select
            className={inputClassName}
            name="status"
            defaultValue={theme.status}
            required
          >
            {Object.values(ResearchThemeStatus).map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Update Research Theme
          </button>
          <Link
            href="/research-themes"
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
