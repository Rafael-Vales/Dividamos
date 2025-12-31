import { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div
      className={[
        "rounded-[24px] bg-[var(--card)] shadow-[0_12px_38px_rgba(15,23,42,0.12)] border border-[var(--border)]",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}
