import type { FinancialSnapshot } from "@/generated/prisma/client";
import {
  financialSnapshotFieldGroups,
  formatDecimal,
} from "@/lib/financial-snapshot";

type FinancialSnapshotFieldsProps = {
  snapshot: FinancialSnapshot;
};

const inputClassName =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

export function FinancialSnapshotFields({
  snapshot,
}: FinancialSnapshotFieldsProps) {
  return (
    <div className="space-y-8">
      <fieldset>
        <legend className="text-sm font-semibold text-slate-950">
          基本情報
        </legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <label className="text-sm font-medium text-slate-700">
            fiscalYear
            <input
              className={inputClassName}
              name="fiscalYear"
              type="number"
              min={1900}
              max={2200}
              defaultValue={snapshot.fiscalYear}
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            fiscalPeriod
            <input
              className={inputClassName}
              name="fiscalPeriod"
              defaultValue={snapshot.fiscalPeriod}
              maxLength={20}
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            periodEndDate
            <input
              className={inputClassName}
              name="periodEndDate"
              type="date"
              defaultValue={snapshot.periodEndDate.toISOString().slice(0, 10)}
              required
            />
          </label>
        </div>
      </fieldset>

      {financialSnapshotFieldGroups.map((group) => (
        <fieldset key={group.title}>
          <legend className="text-sm font-semibold text-slate-950">
            {group.title}
          </legend>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {group.fields.map((field) => (
              <label
                key={field.name}
                className="text-sm font-medium text-slate-700"
              >
                {field.label}
                <input
                  className={inputClassName}
                  name={field.name}
                  type="number"
                  step="any"
                  defaultValue={formatDecimal(snapshot[field.name], "")}
                />
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
