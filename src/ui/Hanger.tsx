/** Work in progress: a hanger draws itself in one line, again and again. Without motion, or still, it is simply there. */
export function Hanger({ size, still = false, className = '' }: { size: number; still?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 100 90"
      width={size}
      aria-hidden="true"
      className={`shrink-0 fill-none stroke-current ${className}`}
      strokeWidth={size < 40 ? 8 : 5} // a small one needs a thicker line
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        pathLength={1}
        strokeDasharray={1}
        className={still ? undefined : 'animate-draw'}
        d="M41 27a9 9 0 1 1 13 8c-3 2-4 4-4 8L88 66c5 3 3 9-3 9H15c-6 0-8-6-3-9L50 43"
      />
    </svg>
  );
}
