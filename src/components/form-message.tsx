type FormMessageProps = {
  error?: string;
  success?: string;
};

export function FormMessage({ error, success }: FormMessageProps) {
  const message = error ?? success;

  if (!message) {
    return null;
  }

  return (
    <p
      className={
        error
          ? "rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          : "rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
      }
    >
      {message}
    </p>
  );
}
