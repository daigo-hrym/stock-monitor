"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { importFinancialSnapshotsCsv } from "@/app/financial-snapshots/actions";
import { initialCsvImportState } from "@/domain/financial-snapshot-csv";

export function FinancialSnapshotCsvImport() {
  const [state, formAction] = useActionState(
    importFinancialSnapshotsCsv,
    initialCsvImportState,
  );

  return (
    <form action={formAction} className="space-y-5">
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
        <p>
          全行の検証に成功した場合のみ登録します。既存SnapshotやCSV内重複がある場合は、DBを変更せずエラーにします。
        </p>
        <a
          href="/templates/financial-snapshots-template.csv"
          download
          className="mt-2 inline-flex font-medium text-cyan-700 hover:underline"
        >
          CSVテンプレートをダウンロード
        </a>
      </div>

      <label className="block text-sm font-medium text-slate-700">
        CSV file
        <input
          name="csvFile"
          type="file"
          accept=".csv,text/csv"
          required
          className="mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
        />
      </label>

      <ImportButton />

      {state.status === "success" ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Import succeeded: {state.successCount}件を登録しました。
        </div>
      ) : null}

      {state.status === "error" ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-semibold">
            Import failed: 成功0件 / エラー{state.errors.length}件
          </p>
          <ul className="mt-3 space-y-2">
            {state.errors.map((error, index) => (
              <li key={`${error.lineNumber ?? "file"}-${index}`}>
                {error.lineNumber ? `Line ${error.lineNumber}: ` : ""}
                {error.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </form>
  );
}

function ImportButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? "Importing..." : "Import CSV"}
    </button>
  );
}
