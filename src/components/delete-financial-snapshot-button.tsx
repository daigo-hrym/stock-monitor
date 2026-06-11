"use client";

import { useFormStatus } from "react-dom";
import { deleteFinancialSnapshot } from "@/app/financial-snapshots/actions";

type DeleteFinancialSnapshotButtonProps = {
  snapshotId: string;
  label: string;
};

export function DeleteFinancialSnapshotButton({
  snapshotId,
  label,
}: DeleteFinancialSnapshotButtonProps) {
  const deleteAction = deleteFinancialSnapshot.bind(null, snapshotId);

  return (
    <form
      action={deleteAction}
      onSubmit={(event) => {
        if (
          !window.confirm(
            `${label} を削除します。Financial Snapshotのみが削除され、元に戻せません。`,
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <DeleteButton />
    </form>
  );
}

function DeleteButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? "Deleting..." : "Delete"}
    </button>
  );
}
