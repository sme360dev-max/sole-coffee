import "./account.css";
import type { Metadata } from "next";
import { AccountPage } from "@/components/AccountPage";

export const metadata: Metadata = { title: "Your account", alternates: { canonical: "/account/" } };

export default function Account() {
  return (
    <main>
      <section className="acct container" aria-label="Your account">
        <AccountPage />
      </section>
    </main>
  );
}
