/** The homepage's one recurring mark: the ✱ star, drawn (so it never falls back to another font). */
export function Star({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-12 -12 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.6" />
      <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.6" transform="rotate(60)" />
      <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.6" transform="rotate(120)" />
    </svg>
  );
}

export function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" />
    </svg>
  );
}
