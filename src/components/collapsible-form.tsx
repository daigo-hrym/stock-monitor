import type { ReactNode } from "react";

type CollapsibleFormProps = {
  buttonLabel: string;
  title: string;
  description?: string;
  defaultOpen?: boolean;
  children: ReactNode;
};

export function CollapsibleForm({
  buttonLabel,
  title,
  description,
  defaultOpen = false,
  children,
}: CollapsibleFormProps) {
  return (
    <details
      open={defaultOpen}
      className="group rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="group-open:hidden">+ {buttonLabel}</span>
          <span className="hidden group-open:inline">− Close form</span>
        </span>
        <span className="text-xs font-normal text-slate-500">
          <span className="group-open:hidden">Open</span>
          <span className="hidden group-open:inline">Expanded</span>
        </span>
      </summary>

      <div className="border-t border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        ) : null}
        <div className="mt-5">{children}</div>
      </div>
    </details>
  );
}
