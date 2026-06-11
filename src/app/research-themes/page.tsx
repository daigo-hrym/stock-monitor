import type { Metadata } from "next";
import Link from "next/link";
import { createResearchTheme, deleteResearchTheme } from "./actions";
import { ResearchThemeStatus } from "@/generated/prisma/enums";
import { CollapsibleForm } from "@/components/collapsible-form";
import { ConfirmedDeleteButton } from "@/components/confirmed-delete-button";
import { EmptyState } from "@/components/empty-state";
import { FormMessage } from "@/components/form-message";
import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Research Themes",
};

type ResearchThemesPageProps = {
  searchParams: Promise<{
    add?: string;
    error?: string;
    success?: string;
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

export default async function ResearchThemesPage({
  searchParams,
}: ResearchThemesPageProps) {
  const [themes, message] = await Promise.all([
    prisma.researchTheme.findMany({
      orderBy: [{ createdAt: "desc" }, { title: "asc" }],
      include: {
        _count: {
          select: {
            companies: true,
          },
        },
      },
    }),
    searchParams,
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Research Themes"
        description="業界、技術、社会変化など、銘柄調査の起点となるテーマを管理します。"
      />

      <FormMessage error={message.error} success={message.success} />

      <CollapsibleForm
        buttonLabel="Add Research Theme"
        title="調査テーマを登録"
        defaultOpen={Boolean(message.error || message.add === "theme")}
      >
        <form action={createResearchTheme} className="grid gap-4">
          <label className="text-sm font-medium text-slate-700">
            タイトル
            <input
              className={inputClassName}
              name="title"
              placeholder="生成AIによる業務効率化"
              maxLength={120}
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            目的
            <textarea
              className={inputClassName}
              name="purpose"
              placeholder="成長が持続する市場と恩恵を受ける企業を整理する"
              rows={3}
              maxLength={1000}
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            検索条件
            <textarea
              className={inputClassName}
              name="searchCriteria"
              placeholder="売上成長率、営業利益率、関連事業の構成比など"
              rows={3}
              maxLength={2000}
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            ステータス
            <select
              className={inputClassName}
              name="status"
              defaultValue={ResearchThemeStatus.DRAFT}
              required
            >
              {Object.values(ResearchThemeStatus).map((status) => (
                <option key={status} value={status}>
                  {statusLabels[status]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 sm:w-fit"
          >
            登録する
          </button>
        </form>
      </CollapsibleForm>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-950">
            調査テーマ一覧
          </h2>
          <span className="text-sm text-slate-500">{themes.length}件</span>
        </div>

        {themes.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Research Themeがまだありません"
              reason="調査目的と検索条件をテーマとして記録すると、銘柄探索の起点を残せます。"
              actionLabel="Add your first research theme"
              actionHref="/research-themes?add=theme"
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            {themes.map((theme) => (
              <article
                key={theme.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <h3 className="font-semibold text-slate-950">{theme.title}</h3>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <span className="shrink-0 rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-medium text-cyan-700">
                      {statusLabels[theme.status]}
                    </span>
                    <Link
                      href={`/research-themes/${theme.id}/edit`}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      Edit
                    </Link>
                    <ConfirmedDeleteButton
                      action={deleteResearchTheme.bind(null, theme.id)}
                      confirmationMessage={`${theme.title} を削除します。関連Companyがある場合は削除できません。`}
                    />
                  </div>
                </div>
                <dl className="mt-4 space-y-4 text-sm">
                  <div>
                    <dt className="font-medium text-slate-500">目的</dt>
                    <dd className="mt-1 whitespace-pre-wrap text-slate-700">
                      {theme.purpose}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-slate-500">検索条件</dt>
                    <dd className="mt-1 whitespace-pre-wrap text-slate-700">
                      {theme.searchCriteria}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-slate-500">
                      関連Company
                    </dt>
                    <dd className="mt-1 text-slate-700">
                      {theme._count.companies}件
                      {theme._count.companies > 0
                        ? "（関連解除まで削除不可）"
                        : ""}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
