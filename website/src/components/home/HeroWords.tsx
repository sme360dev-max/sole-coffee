"use client";

import { type CSSProperties, Fragment } from "react";
import { useT } from "@/lib/i18n";

/** a line of the hero headline, in the chosen language, word by word, each rising in from under its own mask; `soul` gets the serif italic and the drawn underline */
export function HeroWords({ text, from, soul }: { text: string; from: number; soul?: string }) {
  const t = useT();
  const line = t(text);
  const accent = soul ? t(soul) : undefined;
  return (
    <span data-no-tr="">
      {line.split(" ").map((word, i) => {
        const bare = word.replace(/[.,]$/, "");
        const mark = word.slice(bare.length);
        return (
          <Fragment key={i}>
            <span className="clip-w">
              <span className="clip-wi" style={{ ["--w" as string]: from + i } as CSSProperties}>
                {accent && bare === accent ? (
                  <>
                    <em className="clip-soul">
                      {bare}
                      <svg className="clip-soul-line" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                        <path d="M2 8.5C20 4 41 3.5 58 5.5S86 9.5 98 4" pathLength={1} />
                      </svg>
                    </em>
                    {mark}
                  </>
                ) : (
                  word
                )}
              </span>
            </span>{" "}
          </Fragment>
        );
      })}
    </span>
  );
}
