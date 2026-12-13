import type { ReactNode } from "react";

/**
 * A value that may still be a placeholder. While `demo` is true it gets a thin
 * dotted gold underline; once the real value is in the content file the mark
 * goes away by itself.
 */
export function Demo({ demo, children, className = "" }: { demo: boolean; children: ReactNode; className?: string }) {
  if (!demo) return <span className={className || undefined}>{children}</span>;
  return (
    <span className={`demo-value ${className}`.trim()} data-demo>
      {children}
    </span>
  );
}
