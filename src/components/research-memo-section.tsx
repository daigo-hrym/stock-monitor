import type { ResearchMemo } from "@/generated/prisma/client";
import { ResearchMemoSourceType } from "@/generated/prisma/enums";
import {
  createManualResearchMemo,
  generateResearchMemoDraft,
} from "@/app/companies/[companyId]/actions";
import { CollapsibleForm } from "@/components/collapsible-form";

export function ResearchMemoSection({
  companyId,
  memos,
  isAIConfigured,
}: {
  companyId: string;
  memos: ResearchMemo[];
  isAIConfigured: boolean;
}) {
  const generateAction = generateResearchMemoDraft.bind(null, companyId);
  const manualAction = createManualResearchMemo.bind(null, companyId);

  return (
    <section className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.16em] text-cyan-700 uppercase">
              Analysis support
            </p>
            <h2 className="mt-2 text-xl font-semibold text-slate-950">
              Research Memo History
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Company data and monitoring history can be summarized into an AI
              draft. Manual memos remain available without the OpenAI API.
            </p>
          </div>
          <form action={generateAction}>
            <button
              type="submit"
              disabled={!isAIConfigured}
              className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Generate AI Research Memo Draft
            </button>
          </form>
        </div>

        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
          AI output is a draft for analysis support, not investment advice.
          Review the source records and make Buy / Monitor / Pass / Exit
          decisions yourself.
        </div>

        {!isAIConfigured ? (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">
            OpenAI API is not configured. Set{" "}
            <code className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-xs">
              OPENAI_API_KEY
            </code>{" "}
            in{" "}
            <code className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-xs">
              .env.local
            </code>{" "}
            and restart the development server. The key value is never shown
            on this page.
          </div>
        ) : null}
      </div>

      <CollapsibleForm
        buttonLabel="Add Manual Research Memo"
        title="Manual Research Memo"
        description="OpenAI APIを使わずに、ユーザー自身の分析メモを保存します。"
      >
        <form action={manualAction} className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">title</span>
            <input
              name="title"
              required
              maxLength={160}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-950 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              placeholder="例: 2026年6月 定期レビュー"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">content</span>
            <textarea
              name="content"
              required
              maxLength={30000}
              rows={12}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm leading-6 text-slate-950 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              placeholder="財務トレンド、仮説との整合性、懸念点、次に確認することを記録します。"
            />
          </label>
          <button
            type="submit"
            className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Save manual memo
          </button>
        </form>
      </CollapsibleForm>

      {memos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center">
          <h3 className="font-semibold text-slate-900">
            Research Memoはまだありません
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            AI Draftを生成するか、Manual Research Memoを追加してください。
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {memos.map((memo) => (
            <MemoCard key={memo.id} memo={memo} />
          ))}
        </div>
      )}
    </section>
  );
}

function MemoCard({ memo }: { memo: ResearchMemo }) {
  const isAI = memo.sourceType === ResearchMemoSourceType.AI_DRAFT;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                isAI
                  ? "bg-violet-100 text-violet-800"
                  : "bg-cyan-100 text-cyan-800"
              }`}
            >
              {isAI ? "AI Draft" : "Manual"}
            </span>
            {memo.model ? (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-600">
                {memo.model}
              </span>
            ) : null}
          </div>
          <h3 className="mt-3 text-lg font-semibold text-slate-950">
            {memo.title}
          </h3>
        </div>
        <time className="text-xs text-slate-500">
          {formatMemoDate(memo.createdAt)}
        </time>
      </div>

      <div className="mt-5 whitespace-pre-wrap text-sm leading-7 text-slate-700">
        {memo.content}
      </div>

      {memo.promptSummary ? (
        <details className="mt-5 border-t border-slate-200 pt-4 text-xs text-slate-500">
          <summary className="cursor-pointer font-medium text-slate-600">
            Prompt data summary
          </summary>
          <p className="mt-2 font-mono leading-5">{memo.promptSummary}</p>
        </details>
      ) : null}
    </article>
  );
}

function formatMemoDate(value: Date) {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}
