import "../book.css";
import type { Metadata } from "next";
import { business, opening } from "@/lib/content";
import { BookStepper } from "@/components/BookStepper";
import { BookTabs } from "@/components/BookTabs";
import { Spotlight } from "@/components/graphic/Spotlight";
import { OpeningList } from "@/components/OpeningList";

export const metadata: Metadata = {
  title: "Book",
  description: `Request a table, a function or catering at ${business.fullName}, ${business.suburb.value}. We will call you to confirm or with a quote.`,
  alternates: { canonical: "/book/" },
};

/** Book, on the dark stage: the grouped tabs, one question at a time, and one object under the spotlight (or, before the doors open, the opening list). */
export default function BookPage() {
  return (
    <Spotlight as="main" className="bkpage" pool={false}>
      <section aria-label={opening.book === "list" ? "The opening list" : "Book a table, a function or catering"}>
        {opening.book === "list" ? (
          <div className="bk container">
            <div className="bk-main">
              <div className="bk-panel" data-testid="book-card">
                <OpeningList />
              </div>
            </div>
          </div>
        ) : (
          <BookTabs table={<BookStepper kind="table" />} fn={<BookStepper kind="function" />} catering={<BookStepper kind="catering" />} />
        )}
      </section>
    </Spotlight>
  );
}
