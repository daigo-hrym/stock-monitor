import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateFinancialSnapshot } from "@/app/financial-snapshots/actions";
import { FinancialSnapshotFields } from "@/components/financial-snapshot-fields";
import { FormMessage } from "@/components/form-message";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Edit Financial Snapshot",
};

type EditFinancialSnapshotPageProps = {
  params: Promise<{
    snapshotId: string;
  }>;
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function EditFinancialSnapshotPage({
  params,
  searchParams,
}: EditFinancialSnapshotPageProps) {
  const { snapshotId } = await params;
  const [snapshot, message] = await Promise.all([
    prisma.financialSnapshot.findUnique({
      where: { id: snapshotId },
      include: {
        company: {
          select: {
            id: true,
            ticker: true,
            name: true,
            exchange: true,
          },
        },
      },
    }),
    searchParams,
  ]);

  if (!snapshot) {
    notFound();
  }

  const updateAction = updateFinancialSnapshot.bind(null, snapshot.id);

  return (
    <div className="space-y-8">
      <Link
        href="/financial-snapshots"
        className="inline-flex text-sm font-medium text-cyan-700 hover:underline"
      >
        ← Financial Snapshotsへ戻る
      </Link>

      <header>
        <p className="text-xs font-semibold tracking-[0.18em] text-cyan-700 uppercase">
          {snapshot.company.ticker} · {snapshot.company.exchange}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
          Edit Financial Snapshot
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          {snapshot.company.name}のSnapshotを修正します。Companyの変更はできません。
        </p>
      </header>

      <FormMessage error={message.error} />

      <form
        action={updateAction}
        className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <FinancialSnapshotFields snapshot={snapshot} />
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Update Snapshot
          </button>
          <Link
            href="/financial-snapshots"
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
