"use client";

import { useId, useRef, useState } from "react";
import { site } from "@/lib/content";
import { useTilt } from "@/lib/useTilt";

/**
 * The Society's questions, in two columns. Left, sticky: the title, a small line, and a little
 * member card that tilts towards the pointer (8° at most). Right: the accordion, one open at a
 * time; an answer slides open, its + turns into ×, and the open one has a brass bar at its left.
 * Phones: the left column on top.
 */
export function SocietyFaq() {
  const s = site.society;
  const [open, setOpen] = useState<number | null>(null);
  const uid = useId();
  const card = useRef<HTMLDivElement>(null);
  useTilt(card, 8);
  return (
    <div className="sq">
      <div className="sq-side">
        <h2 className="h2">{s.questionsTitle}</h2>
        <p className="sq-sub">{s.questionsSub}</p>
        <div ref={card} className="sq-card" aria-hidden="true">
          <span className="sq-card-t">{site.society.title.replace(/\.$/, "")}</span>
          <span className="sq-card-dots">
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} data-on={i < 3 || undefined} />
            ))}
          </span>
        </div>
      </div>
      <ul className="sq-list">
        {s.faq.map(({ q, a }, i) => {
          const on = open === i;
          return (
            <li key={q} className="sq-item" data-open={on || undefined} data-testid="faq-item">
              <h3>
                <button type="button" className="sq-q" aria-expanded={on} aria-controls={`${uid}-${i}`} onClick={() => setOpen(on ? null : i)}>
                  <span>{q}</span>
                  <span className="sq-plus" aria-hidden="true" />
                </button>
              </h3>
              <div id={`${uid}-${i}`} className="sq-a" role="region" aria-hidden={!on} inert={!on}>
                <div>
                  <p>{a}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
