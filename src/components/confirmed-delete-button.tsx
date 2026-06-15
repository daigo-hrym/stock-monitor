"use client";

import { useFormStatus } from "react-dom";

type ConfirmedDeleteButtonProps = {
  action: () => Promise<void>;
  confirmationMessage: string;
  label?: string;
};

export function ConfirmedDeleteButton({
  action,
  confirmationMessage,
  label = "削除",
}: ConfirmedDeleteButtonProps) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(confirmationMessage)) {
          event.preventDefault();
        }
      }}
    >
      <DeleteButton label={label} />
    </form>
  );
}

function DeleteButton({ label }: { label: string }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? "削除中..." : label}
    </button>
  );
}
