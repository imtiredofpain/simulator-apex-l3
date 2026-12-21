import type { ReactNode } from "react";
import { packLevel, type PackageLevel } from "@shared/lib/packLevel";
import { cn } from "@shared/lib/utils";
import "./packLevel.css";

// 24px grid, with distinct silhouettes that remain legible without colour.
const symbols = {
  unit: <>
    <path d="M9 3h6v4l2.4 3.2c.4.5.6 1.2.6 1.8v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-7c0-.6.2-1.3.6-1.8L9 7Z" />
    <path d="M9 6h6M6 12h12M6 17h12" />
  </>,
  group: <>
    <path d="M3 11V9l2-3V3h4v3l2 3v2m2 0V9l2-3V3h4v3l2 3v2M5 6h4m6 0h4" />
    <path d="M2 11h20l-1 8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm8 4h4" />
  </>,
  set: <>
    <rect x="2" y="8" width="20" height="4" rx="1" />
    <path d="M4 12v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8M12 8v13M12 8C9 0 4 2 5 5c.6 2 3 3 7 3Zm0 0c3-8 8-6 7-3-.6 2-3 3-7 3Z" />
  </>,
  box: <>
    <path d="m12 2 9 5v10l-9 5-9-5V7Zm0 10 9-5m-9 5L3 7m9 5v10" />
    <path d="m7.5 4.5 9 5v3" />
  </>,
  pallet: <>
    <path d="M2 18h20M4 18v3m8-3v3m8-3v3M3 15V9h18v6ZM7.5 9V3h9v6M12 9v6M7.5 9v2M16.5 9v2M12 3v2" />
  </>,
  unknown: <>
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <path d="M9 9a3 3 0 1 1 4.4 2.7Q12 12.5 12 14m0 3h.01" />
  </>,
};

export function PackLevelIcon({ level, className }: { level: PackageLevel; className?: string }) {
  const { tone } = packLevel(level);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.75"
      data-level={tone}
      className={cn("level-icon size-4 shrink-0", className)}
    >
      {symbols[tone]}
    </svg>
  );
}

export function PackLevelLabel({
  level, children, title, plain = false,
}: {
  level: PackageLevel;
  children?: ReactNode;
  title?: string;
  plain?: boolean;
}) {
  const { name, label, tone } = packLevel(level);
  return (
    <span
      className={cn("level-label", !plain && "level-badge")}
      data-level={tone}
      title={title || label}
    >
      <PackLevelIcon level={level} />
      {children || name}
    </span>
  );
}
