"use client";

import { useEffect, useRef } from "react";
export function FooterArtwork() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const art = ref.current;
    if (!art || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      art.dataset.artIn = "";
      observer.disconnect();
    }, { rootMargin: "0px 0px 68px", threshold: 0.1 });
    observer.observe(art);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="ft-art" data-testid="footer-art">
      <div className="ft-art-canvas ft-art-light">
        {/* Render the approved source at its native ratio, without a crop. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/venue/sole-storefront-st-clair-v2.png" width={1672} height={941} alt="Illustration of ŚOLE Coffee House &amp; Bar in St Clair Village" loading="lazy" decoding="async" />
      </div>
    </div>
  );
}
