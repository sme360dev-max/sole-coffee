"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { crew, site } from "@/lib/content";
import { Picture } from "@/components/Picture";
import { useT } from "@/lib/i18n";

const HREF = "/book/?type=function";

/**
 * "Hosting something?": the burgundy Functions & Catering panel at the foot of /menu.
 * It opens from a thin line in the middle as it scrolls in, the title letters rise in, then the
 * arrow. Pointer inside: a soft light follows it and the arrow leans towards it. Hover (fine
 * pointers): the title gives way to a slow marquee and three of the crew peek up and clink.
 * Click: the panel grows to fill the screen, then on to the booking. Reduced motion: still.
 */
export function HostBanner() {
  const router = useRouter();
  const ref = useRef<HTMLAnchorElement>(null);
  const [state, setState] = useState<"wait" | "go">("wait");
  const [cover, setCover] = useState<{ t: number; r: number; b: number; l: number } | null>(null);
  const m = site.menu;

  // in, once, as it scrolls into view
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // reduced motion: "wait" styles nothing, the panel is simply there
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setState("go");
        io.disconnect();
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // the pointer inside: one rAF writes the light's and the arrow's transforms
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const light = el.querySelector<HTMLElement>(".mh-light");
    const arrow = el.querySelector<HTMLElement>(".mh-arrow-mag");
    let frame = 0;
    let box = el.getBoundingClientRect();
    let x = 0;
    let y = 0;
    const paint = () => {
      frame = 0;
      if (light) light.style.transform = `translate3d(${x - 260}px, ${y - 260}px, 0)`;
      if (arrow) {
        const a = arrow.getBoundingClientRect();
        const dx = box.left + x - (a.left + a.width / 2);
        const dy = box.top + y - (a.top + a.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        const pull = Math.min(8, d / 12);
        arrow.style.transform = `translate3d(${(dx / d) * pull}px, ${(dy / d) * pull}px, 0)`;
      }
    };
    const enter = () => {
      box = el.getBoundingClientRect();
    };
    const move = (e: PointerEvent) => {
      x = e.clientX - box.left;
      y = e.clientY - box.top;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const leave = () => {
      if (arrow) arrow.style.transform = "";
    };
    el.addEventListener("pointerenter", enter, { passive: true });
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  // the click: the panel grows to fill the screen, then on to the booking
  const go = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    setCover({ t: r.top, r: window.innerWidth - r.right, b: window.innerHeight - r.bottom, l: r.left });
    window.setTimeout(() => router.push(HREF), 520);
  };

  // the title is split into letters, so it is put in the chosen language first
  const t = useT();
  const answer = t(m.hostAnswer);
  const marquee = t(m.hostMarquee);
  const letters = [...answer];
  return (
    <>
      <Link ref={ref} href={HREF} className="mhost-link mh" data-in={state} onClick={go} data-testid="menu-functions">
        <span className="mh-light" aria-hidden="true" />
        <span className="mhost-q">{m.hostQuestion}</span>
        <span className="mh-title">
          <span className="mhost-a cond mh-word" aria-label={answer} data-no-tr="">
            {letters.map((ch, i) => (
              <span key={i} className="mh-ch" style={{ ["--i" as string]: i }} aria-hidden="true">
                {ch === " " ? " " : ch}
              </span>
            ))}
          </span>
          <span className="mh-marquee cond" aria-hidden="true">
            <span className="mh-track">
              <span>{marquee}&nbsp;</span>
              <span>{marquee}&nbsp;</span>
            </span>
          </span>
        </span>
        <span className="mh-arrow" aria-hidden="true">
          <span className="mh-arrow-mag">&rarr;</span>
        </span>
        <span className="mh-crew" aria-hidden="true">
          {(["burgundy", "spritz", "sand"] as const).map((who, i) => (
            <span key={who} className="mh-cup" style={{ ["--c" as string]: i }}>
              <Picture image={crew(who, "cheers")} sizes="80px" alt="" />
            </span>
          ))}
        </span>
      </Link>
      {cover && (
        <span
          className="mh-cover"
          aria-hidden="true"
          style={{ ["--t" as string]: `${cover.t}px`, ["--r" as string]: `${cover.r}px`, ["--b" as string]: `${cover.b}px`, ["--l" as string]: `${cover.l}px` }}
        />
      )}
    </>
  );
}
