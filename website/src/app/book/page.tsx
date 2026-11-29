import "../book.css";
import type { Metadata } from "next";
import { business, opening } from "@/lib/content";
import { BookingTable } from "@/components/BookingTable";
import { BookTabs } from "@/components/BookTabs";
import { EnquiryForm } from "@/components/EnquiryForm";
import { OpeningList } from "@/components/OpeningList";

export const metadata: Metadata = {
  title: "Book",
  description: `Request a table, a function or catering at ${business.fullName}, ${business.suburb.value}. We will call you to confirm or with a quote.`,
  alternates: { canonical: "/book/" },
};

/** Book, after Le Bon's: the grouped tabs, the request as one sentence, and the painted ŚOLE room filling with guests (or, before the doors open, the opening list). */
export default function BookPage() {
  return (
    <main className="bkpage">
      {opening.book === "list" ? (
        <section className="bk container" aria-label="The opening list">
          <div className="bk-main">
            <div className="bk-panel" data-testid="book-card">
              <OpeningList />
            </div>
          </div>
        </section>
      ) : (
        <section className="bk container" aria-label="Book a table, a function or catering">
          <BookTabs table={<BookingTable />} fn={<EnquiryForm kind="function" />} catering={<EnquiryForm kind="catering" />} />
        </section>
      )}
    </main>
  );
}
