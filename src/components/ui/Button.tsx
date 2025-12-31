import { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
}

const baseStyles =
  "inline-flex items-center justify-center gap-2 rounded-[var(--radius)] px-4 py-3 text-sm font-semibold transition-all duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 shadow-sm disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--primary)] text-white hover:bg-[var(--primary-strong)] active:translate-y-[1px] focus-visible:outline-[var(--primary)]",
  secondary:
    "bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] hover:-translate-y-[1px] focus-visible:outline-[var(--primary)]",
  ghost:
    "bg-transparent text-[var(--foreground)] hover:bg-black/5 focus-visible:outline-[var(--primary)]",
  danger:
    "bg-[var(--danger)] text-white hover:bg-[#d9363f] active:translate-y-[1px] focus-visible:outline-[var(--danger)]",
};

export function Button({
  variant = "primary",
  fullWidth,
  className,
  ...props
}: ButtonProps) {
  const classes = [
    baseStyles,
    variants[variant],
    fullWidth ? "w-full" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button className={classes} {...props} />
  );
}
