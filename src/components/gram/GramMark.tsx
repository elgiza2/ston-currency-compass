/** STONE octagonal S mint mark. */
export function GramMark({ className }: { className?: string }) {
  return <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path fill="currentColor" d="M14 2h20l12 12v20L34 46H14L2 34V14Z" />
    <path className="stroke-background" fill="none" strokeWidth="4" strokeLinecap="square" strokeLinejoin="miter" d="M32 14H18l-4 4 4 6h12l4 6-4 4H16" />
  </svg>;
}
