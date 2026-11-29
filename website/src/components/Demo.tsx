import type { ReactNode } from "react";

/** The id of the one "Sample information" note every flagged value points at (rendered once, in the footer). */
export const DEMO_NOTE_ID = "demo-note";

/**
 * A value that may still be a placeholder. While `demo` is true it gets a thin
 * dotted gold underline and is described as "Sample information"; once the
 * real value is in the content file the mark goes away by itself.
 */
export function Demo({ demo, children, className = "" }: { demo: boolean; children: ReactNode; className?: string }) {
  if (!demo) return <span className={className || undefined}>{children}</span>;
  return (
    <span className={`demo-value ${className}`.trim()} aria-describedby={DEMO_NOTE_ID} data-demo>
      {children}
    </span>
  );
}
