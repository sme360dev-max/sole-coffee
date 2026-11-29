"use client";

import { useEffect, useRef, useState } from "react";
import { LANGS, useLang } from "@/lib/i18n";
import { switchLang } from "@/components/Translator";

/** EN / ES: a small rounded menu with English and Español, the current one marked with a brass dot. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={`lang ${className}`.trim()} data-no-tr="" data-testid="lang-switch">
      <button type="button" className="lang-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} aria-label={lang === "es" ? "Idioma: español" : "Language: English"}>
        <span data-on={lang === "en" || undefined}>EN</span>
        <span aria-hidden="true">/</span>
        <span data-on={lang === "es" || undefined}>ES</span>
      </button>
      {open && (
        <ul className="lang-menu" role="menu">
          {LANGS.map(({ id, label }) => (
            <li key={id} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={lang === id}
                className="lang-item"
                lang={id}
                onClick={() => {
                  setOpen(false);
                  switchLang(id);
                }}
                data-testid={`lang-${id}`}
              >
                <span className="lang-dot" aria-hidden="true" />
                {label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
