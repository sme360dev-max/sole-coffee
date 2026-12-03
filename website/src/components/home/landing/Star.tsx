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

export function PinIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 32" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M12 0C5.4 0 0 5.3 0 11.9 0 20.5 12 32 12 32s12-11.5 12-20.1C24 5.3 18.6 0 12 0Zm0 16.6a4.8 4.8 0 1 1 0-9.6 4.8 4.8 0 0 1 0 9.6Z" />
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
