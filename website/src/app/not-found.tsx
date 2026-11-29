import { Button } from "@/components/Button";

export default function NotFound() {
  return (
    <main>
      <section className="page-head container notfound">
        <p className="caps caps--gold">404</p>
        <h1 className="page-title">Not on the menu.</h1>
        <p className="page-sub">That page doesn&rsquo;t exist.</p>
        <div className="notfound-ctas">
          <Button href="/">
            Back to home
          </Button>
          <Button variant="secondary" href="/menu/">
            See the menu
          </Button>
        </div>
      </section>
    </main>
  );
}
