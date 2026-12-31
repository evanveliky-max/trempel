import { ICONS, type IconName } from "./iconPaths";

export type { IconName };

interface Props {
  name: IconName;
  size?: number;
  stroke?: number;
  filled?: boolean;
  className?: string;
}

/** Decoration only: the button or link around it carries the name. */
export function Icon({
  name,
  size = 24,
  stroke = 2,
  filled = false,
  className,
}: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {ICONS[name]}
    </svg>
  );
}
