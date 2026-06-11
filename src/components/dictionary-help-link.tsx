import Link from "next/link";

type DictionaryHelpLinkProps = {
  label?: string;
  scoreKey?: string;
  badgeId?: string;
  section?: "scores" | "badges";
  className?: string;
};

export function DictionaryHelpLink({
  label = "View all definitions in Dictionary",
  scoreKey,
  badgeId,
  section,
  className = "",
}: DictionaryHelpLinkProps) {
  const href = badgeId
    ? `/dictionary?section=badges#badge-${badgeId}`
    : scoreKey
      ? `/dictionary#score-${scoreKey}`
      : section === "badges"
        ? "/dictionary?section=badges"
      : "/dictionary";

  return (
    <Link
      href={href}
      className={`inline-flex items-center text-sm font-medium text-cyan-700 transition hover:text-cyan-900 hover:underline ${className}`}
    >
      {label}
    </Link>
  );
}
