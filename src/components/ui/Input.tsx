import { InputHTMLAttributes, ReactNode } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: ReactNode;
  actionSlot?: ReactNode;
}

export function Input({ label, icon, actionSlot, className, ...props }: InputProps) {
  return (
    <label className="flex w-full flex-col gap-2 text-sm font-medium text-[var(--muted)]">
      {label && <span>{label}</span>}
      <div
        className={[
          "flex items-center gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-base shadow-sm",
          "focus-within:border-[var(--primary)] focus-within:ring-1 focus-within:ring-[var(--primary)]",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {icon && <span className="text-lg text-[var(--muted)]">{icon}</span>}
        <input
          className="w-full bg-transparent text-[var(--foreground)] outline-none placeholder:text-[var(--muted)]"
          {...props}
        />
        {actionSlot}
      </div>
    </label>
  );
}
