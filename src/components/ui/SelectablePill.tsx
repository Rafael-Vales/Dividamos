import { ReactNode } from "react";

interface SelectablePillProps {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
}

export function SelectablePill({
  selected,
  onClick,
  children,
}: SelectablePillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "flex w-full items-center justify-between rounded-[var(--radius)] border px-4 py-3 text-left text-sm font-semibold transition-colors",
        selected
          ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--foreground)]"
          : "border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className="flex-1">{children}</span>
      <span
        className={[
          "flex h-6 w-11 items-center rounded-full border border-[var(--border)] bg-white p-1 transition-all",
          selected ? "border-[var(--primary)] bg-[var(--primary)]/10" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <span
          className={[
            "h-4 w-4 rounded-full bg-white shadow",
            selected ? "translate-x-4 bg-[var(--primary)]" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        />
      </span>
    </button>
  );
}
