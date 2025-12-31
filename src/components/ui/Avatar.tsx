import Image from "next/image";
import { CSSProperties } from "react";

interface AvatarProps {
  name: string;
  src?: string;
  size?: number;
}

const colors = [
  "#1fd06b",
  "#16a6ff",
  "#f59e0b",
  "#a855f7",
  "#ef4444",
  "#10b981",
  "#0ea5e9",
];

function getInitials(name: string) {
  if (!name) return "?";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getColor(name: string) {
  const index =
    name
      .split("")
      .map((char) => char.charCodeAt(0))
      .reduce((acc, curr) => acc + curr, 0) % colors.length;
  return colors[index];
}

export function Avatar({ name, src, size = 44 }: AvatarProps) {
  const initials = getInitials(name);
  const fallbackColor = getColor(name);
  const style: CSSProperties = {
    width: size,
    height: size,
    background: fallbackColor,
  };

  return (
    <div
      className="flex items-center justify-center rounded-full text-sm font-semibold text-white overflow-hidden"
      style={style}
    >
      {src ? (
        <Image
          src={src}
          alt={name}
          width={size}
          height={size}
          className="h-full w-full object-cover"
        />
      ) : (
        initials
      )}
    </div>
  );
}
