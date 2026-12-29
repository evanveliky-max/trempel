/** Light that goes over the picture while a new one is made. */
export function Sweep({ atOnce = false }: { atOnce?: boolean }) {
  return (
    <span
      className="absolute inset-x-0 top-0 h-[90px] animate-sweep bg-linear-to-b from-white/0 to-white/85 motion-reduce:hidden"
      style={atOnce ? { animationDelay: '0s' } : undefined}
    />
  );
}
