import { expect, test } from "@playwright/test";

test.describe("home: the landing", () => {
  test("hero: the official wordmark, the dish, seven floats (no sugar cube), the live status, the badge and both CTAs", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const hero = page.getByTestId("landing-hero");
    // the official outlines, split into Ś O L E (never typed)
    const wordmark = hero.locator("h1 svg");
    await expect(wordmark).toHaveAttribute("aria-label", "ŚOLE");
    await expect(wordmark.locator(":scope > path")).toHaveCount(4);
    await expect(page.getByTestId("hero-dish").locator("img").last()).toBeVisible();
    await expect(hero.locator("[style*='--bob']")).toHaveCount(7);
    await expect(page.locator("img[src*='sugar']")).toHaveCount(0);
    // the display face is really Bricolage Grotesque (the homepage's own @font-face)
    expect(await hero.locator("[class*=heroLines]").evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^"Landing Bricolage"/);
    expect(await page.evaluate(() => document.fonts.check('800 40px "Landing Bricolage"', "ŚOLE"))).toBe(true);
    await expect(page.getByTestId("hero-status")).toHaveText(/^(Open now · until \dPM|Closed · opens .*\dAM)$/i);
    await expect(hero.getByRole("img", { name: /Coffee House & Bar, St Clair/ })).toBeVisible();
    await expect(page.getByTestId("hero-menu")).toHaveAttribute("href", "/menu/");
    await expect(page.getByTestId("hero-book")).toHaveAttribute("href", "/book/");
    // wine, cream lettering; the nav is wine on the homepage only
    expect(await hero.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(107, 20, 36)");
    expect(await page.getByTestId("site-nav").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(107, 20, 36)");
  });

  test("below the hero: tickets with menu prices, the facts, find us and the booking call, then the footer", async ({ page }) => {
    await page.goto("/");
    const tickets = page.getByTestId("menu-tickets").locator("li");
    await expect(tickets).toHaveCount(4);
    await expect(tickets.locator("[class*=ticketName]")).toHaveText(["Espresso Martini", "Aperol Spritz", "Eggs on Toast", "Mortadella Focaccia"]);
    await expect(tickets.locator("[class*=price]")).toHaveText(["$19.00", "$16.00", "$19.00", "$17.00"]);
    await expect(page.getByTestId("full-menu")).toHaveAttribute("href", "/menu/");
    await expect(page.getByRole("region", { name: "At a glance" })).toContainText("Open 7 days");
    await expect(page.getByTestId("directions")).toHaveAttribute("href", /google\.com\/maps/);
    await expect(page.getByTestId("booking-book")).toHaveAttribute("href", "/book/");
    await expect(page.getByTestId("booking-functions")).toHaveAttribute("href", "/book/?type=function");
    await expect(page.getByTestId("footer")).toBeAttached();
  });

  for (const [width, height, floats] of [[390, 844, 5], [768, 1024, 7], [1024, 768, 7]] as const) {
    test(`${width}px: no sideways overflow, ${floats} floats`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/", { waitUntil: "networkidle" });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
      const visible = await page.getByTestId("landing-hero").locator("[style*='--bob']").evaluateAll((els) => els.filter((el) => getComputedStyle(el).display !== "none").length);
      expect(visible).toBe(floats);
    });
  }

  test("tickets flip one at a time (real buttons with aria-pressed) and show a pairing from the menu", async ({ page }) => {
    await page.goto("/");
    const tickets = page.getByTestId("menu-tickets").locator("li");
    const front = (i: number) => tickets.nth(i).locator("button").first();
    await front(0).click();
    await expect(front(0)).toHaveAttribute("aria-pressed", "true");
    await expect(tickets.nth(0).getByTestId("ticket-back")).toContainText("Goes well with");
    await expect(tickets.nth(0).getByTestId("ticket-back")).toContainText("Cannoli");
    await expect(tickets.nth(0).getByRole("link", { name: /View in menu/ })).toHaveAttribute("href", "/menu/");
    // turning another one turns the first back
    await front(2).focus();
    await page.keyboard.press("Enter");
    await expect(tickets.nth(2).locator("[aria-pressed=true]").first()).toBeAttached();
    await expect(front(0)).toHaveAttribute("aria-pressed", "false");
    await expect(tickets.nth(2).getByTestId("ticket-back")).toContainText("Flat White");
    await tickets.nth(2).getByRole("button", { name: /Turn the Eggs on Toast ticket back/ }).click();
    await expect(front(2)).toHaveAttribute("aria-pressed", "false");
  });

  test("the cup travels to the menu title on wide screens; find us shows the map linking to directions", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const root = page.locator("[data-landing]");
    await expect(root).toHaveAttribute("data-cup", "hero");
    await page.locator("#landing-intro").scrollIntoViewIfNeeded();
    await expect(root).toHaveAttribute("data-cup", "travel");
    // on its way down it never covers a word of the intro statement
    const heroH = await page.getByTestId("landing-hero").evaluate((el) => (el as HTMLElement).offsetHeight);
    const slotY = await page.locator("[data-cup-slot]").evaluate((el) => el.getBoundingClientRect().top + scrollY);
    for (let y = heroH * 0.1; y < slotY; y += 60) {
      await page.evaluate((y) => scrollTo(0, y), Math.round(y));
      await page.waitForTimeout(40);
      const covered = await page.evaluate(() => {
        const cup = document.querySelector("[data-cup-travel] img")!.getBoundingClientRect();
        if (!document.querySelector("[data-landing]")!.matches("[data-cup=travel]")) return 0;
        return [...document.querySelectorAll("[data-word]")].filter((w) => {
          const r = w.getBoundingClientRect();
          return r.left < cup.right && cup.left < r.right && r.top < cup.bottom && cup.top < r.bottom;
        }).length;
      });
      expect(covered, `scroll ${Math.round(y)}`).toBe(0);
    }
    await page.locator("#landing-find").scrollIntoViewIfNeeded();
    await expect(root).toHaveAttribute("data-cup", "landed");
    expect(Number(await page.locator("[data-cup-slot]").evaluate((el) => getComputedStyle(el).opacity))).toBe(1);
    // the landed cup sits beside THE MENU, clear of MADE TO ORDER
    const [cupBox, titleBox] = await Promise.all([page.locator("[data-cup-slot] img").boundingBox(), page.locator("#landing-menu [class*=riseLine]").first().boundingBox()]);
    expect(cupBox!.y).toBeGreaterThanOrEqual(titleBox!.y + titleBox!.height);
    await expect(page.getByTestId("find-map")).toHaveAttribute("href", /google\.com\/maps/);
    await expect(page.getByTestId("find-map").locator("path").first()).toBeAttached();
  });

  test("the intro statement fills word by word with the scroll, in reading order, and stays one accessible heading", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const statement = page.getByTestId("intro-statement");
    await expect(statement).toHaveAccessibleName("ŚOLE is a coffee house & bar in St Clair Village. Inspired by European cafés and Mediterranean hospitality. Come hungry, pull up a seat and stay a while.");
    const opacities = () => statement.locator("[data-word]").evaluateAll((els) => els.map((el) => Number(getComputedStyle(el).opacity)));
    const top = await statement.evaluate((el) => el.getBoundingClientRect().top + scrollY);
    // halfway through the fill: the first words are full, the last still faded, never out of order
    await page.evaluate((y) => scrollTo(0, y), Math.round(top - 900 * 0.8 + 900 * 0.45 * 0.5));
    await expect.poll(async () => (await opacities())[0]).toBe(1);
    const half = await opacities();
    expect(half.at(-1)).toBeLessThan(0.3);
    for (let i = 1; i < half.length; i++) expect(half[i]).toBeLessThanOrEqual(half[i - 1]);
    await page.evaluate((y) => scrollTo(0, y), Math.round(top - 900 * 0.3));
    await expect.poll(async () => Math.min(...(await opacities()))).toBe(1);
  });

  test("script labels over the three big titles; the ending scene with its table, CTAs and live status", async ({ page }) => {
    await page.goto("/");
    for (const [title, label] of [["#landing-menu", "Fresh from the counter"], ["#landing-find", "Come by"], ["#landing-booking", "See you soon!"]]) {
      await expect(page.locator(title).locator("xpath=preceding-sibling::p[1]")).toHaveText(label);
    }
    // the ending: the real reserved-table photo (no drawn table, no night sky), framed by the pinboard
    const table = page.getByTestId("ending-table");
    await table.scrollIntoViewIfNeeded();
    await expect(table.locator("[data-reveal]").first()).toHaveAttribute("data-in", "");
    await expect(table.getByRole("img", { name: /Reserved card/ })).toBeVisible();
    await expect.poll(() => table.getByRole("img", { name: /Reserved card/ }).evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(/table-reserved-\d+\.(avif|webp)$/);
    await expect(page.locator("[data-ending] svg circle")).toHaveCount(0);
    const tiles = page.getByTestId("ending-collage").locator("[data-sticker]");
    await expect(tiles).toHaveCount(10);
    await expect(page.getByTestId("ending-collage")).toContainText("Table 08");
    await expect(page.getByTestId("booking-book")).toHaveText("Quick book");
    await expect(page.getByTestId("booking-status")).toHaveText(/^(Open now · until \dpm|Closed · opens .*\dam)$/);
    // no tile covers the title, the buttons or the table
    await page.waitForTimeout(1400);
    const clash = await page.evaluate(() => {
      const box = (el: Element) => el.getBoundingClientRect();
      const hit = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const keep = ["#landing-booking", "[data-testid=booking-book]", "[data-testid=booking-functions]", "[data-testid=booking-status]", "[data-testid=ending-table] img"].map((sel) => box(document.querySelector(sel)!));
      const faces = [...document.querySelectorAll("[data-testid=ending-collage] [data-sticker]")].filter((el) => getComputedStyle(el).display !== "none").map((el) => box(el.firstElementChild!.firstElementChild!));
      return faces.filter((f) => keep.some((k) => hit(f, k))).length;
    });
    expect(clash).toBe(0);
  });

  test("phones: the ending keeps four tiles, clear of the text", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto("/");
    await page.getByTestId("ending-table").scrollIntoViewIfNeeded();
    const visible = await page.getByTestId("ending-collage").locator("[data-sticker]").evaluateAll((els) => els.filter((el) => getComputedStyle(el).display !== "none").length);
    expect(visible).toBe(4);
    await expect.poll(() => page.getByTestId("ending-table").getByRole("img", { name: /Reserved card/ }).evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(/table-reserved-mobile-\d+\.(avif|webp)$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
    await page.waitForTimeout(1400);
    const clash = await page.evaluate(() => {
      const box = (el: Element) => el.getBoundingClientRect();
      const hit = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const keep = ["#landing-booking", "[data-ending] p[class*=script]", "[data-testid=booking-book]", "[data-testid=booking-functions]", "[data-testid=booking-status]"].flatMap((sel) => [...document.querySelectorAll(sel)].map(box));
      const faces = [...document.querySelectorAll("[data-testid=ending-collage] [data-sticker]")].filter((el) => getComputedStyle(el).display !== "none").map((el) => box(el.firstElementChild!.firstElementChild!));
      return faces.filter((f) => keep.some((k) => hit(f, k))).length;
    });
    expect(clash).toBe(0);
    await context.close();
  });

  test("reduced motion: everything in place, nothing floating", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    const bob = page.getByTestId("landing-hero").locator("[class*=floatBob]").first();
    expect(await bob.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await page.getByTestId("menu-tickets").scrollIntoViewIfNeeded();
    expect(Number(await page.getByTestId("menu-tickets").locator("li").first().evaluate((el) => getComputedStyle(el).opacity))).toBe(1);
    // no journey, no custom cursor: the small cup waits in the menu title
    await expect(page.locator("[data-landing]")).not.toHaveAttribute("data-cup", /.*/);
    expect(Number(await page.locator("[data-cup-slot]").evaluate((el) => getComputedStyle(el).opacity))).toBe(1);
    expect(await page.evaluate(() => document.documentElement.hasAttribute("data-landing-cursor"))).toBe(false);
    // the statement in full colour, the table set
    expect(await page.getByTestId("intro-statement").locator("[data-word]").first().evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    await page.getByTestId("ending-table").scrollIntoViewIfNeeded();
    await expect(page.getByTestId("ending-table").getByRole("img", { name: /Reserved card/ })).toBeVisible();
    expect(Number(await page.getByTestId("ending-table").locator("[data-reveal]").first().evaluate((el) => getComputedStyle(el).opacity))).toBe(1);
    // the tiles sit in place, not off past the edges
    expect(await page.getByTestId("ending-collage").locator("[class*=tileFly]").first().evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    // v3: no ripple canvas, no pointer light, the doodles already drawn, the badge still
    await expect(page.locator("[data-dish] canvas")).toHaveCount(0);
    expect(await page.locator("[data-pointer-light]").evaluate((el) => getComputedStyle(el).display)).toBe("none");
    const undrawn = await page.locator("[data-doodle] path").evaluateAll((paths) => paths.filter((p) => parseFloat(getComputedStyle(p).strokeDashoffset) > 0.01).length);
    expect(undrawn).toBe(0);
    expect(await page.locator("[class*=favRing]").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await context.close();
  });

  test("hero depth: the cup between two layers of the wordmark, its shadow on the letters, floats at three depths", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const hero = page.getByTestId("landing-hero");
    // the front layer is the official L outline again (not retyped), over the cup, clipped to a piece
    const backL = await hero.locator("h1 svg > path").nth(2).getAttribute("d");
    const front = hero.locator("[data-word-front]");
    await expect(front.locator("svg > g > path")).toHaveAttribute("d", backL!);
    const z = (loc: ReturnType<typeof page.locator>) => loc.evaluate((el) => Number(getComputedStyle(el).zIndex));
    expect(await z(front)).toBeGreaterThan(await z(page.getByTestId("hero-dish")));
    expect(await z(page.getByTestId("hero-dish"))).toBeGreaterThan(await z(hero.locator("h1")));
    // the cup's shadow falls on the letters, in both layers
    await expect(hero.locator("svg image[href*='hero-cappuccino']")).toHaveCount(2);
    // three depths: two soft ones behind the letters (not throwable), sharp ones throwable
    await expect(hero.locator("[data-layer=back]")).toHaveCount(2);
    await expect(hero.locator("[data-layer=back][data-drag]")).toHaveCount(0);
    await expect(hero.locator("[data-layer=mid][data-drag]")).toHaveCount(3);
    await expect(hero.locator("[data-layer=front][data-drag]")).toHaveCount(2);
    expect(await hero.locator("[data-layer=back] img").first().evaluate((el) => getComputedStyle(el).filter)).toContain("blur");
    // depth of field: big blurred beans at the edges, never over the lines, the buttons or the status
    await expect(hero.locator("[class*=bokeh][data-side]")).toHaveCount(2);
    const clash = await page.evaluate(() => {
      const box = (el: Element) => el.getBoundingClientRect();
      const hit = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const keep = ["[data-testid=hero-status]", "[class*=heroLines]", "[data-testid=hero-menu]", "[data-testid=hero-book]", "[data-hero] h1"].map((sel) => box(document.querySelector(sel)!));
      return [...document.querySelectorAll("[data-hero] [class*=bokeh][data-side] img")].map(box).filter((b) => keep.some((k) => hit(b, k))).length;
    });
    expect(clash).toBe(0);
    // the wall: oversized script lettering in rows, and "soul" in yellow, underlined by hand
    await expect(hero.locator("[class*=wallRow]")).toHaveCount(3);
    await expect(hero.locator("[class*=wallRow]").first()).toContainText("coffee · brunch · spritz · st clair");
    const soul = hero.locator("[class*=heroLines] [class*=accent]").first();
    await expect(soul).toHaveText("soul");
    expect(await soul.evaluate((el) => getComputedStyle(el).color)).toBe("rgb(242, 182, 50)");
    await expect(soul.locator("[data-doodle]")).toHaveCount(1);
    // A DAY AT ŚOLE is gone: the menu runs straight into the info strip
    await expect(page.locator("[data-day]")).toHaveCount(0);
    expect(await page.locator("#landing-menu").evaluate((el) => el.closest("section")!.nextElementSibling!.getAttribute("aria-label"))).toBe("At a glance");
  });

  test("the latte ripple: built ahead of the first hover on fine pointers, a canvas over the cup", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const webgl = await page.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl")));
    test.skip(!webgl, "no WebGL in this browser: the plain image stays (the fallback)");
    await expect(page.locator("[data-dish] canvas[data-ripple]")).toHaveCount(1, { timeout: 8000 });
    await expect(page.locator("[data-ripple-host]")).toHaveAttribute("data-rippling", "");
  });

  test("the favourite ticket: rotating badge, circled price, the note; tickets tilt toward a fine pointer", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const first = page.getByTestId("menu-tickets").locator("li").first();
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator("[class*=favRing] textPath").first()).toHaveText("HOUSE FAVOURITE");
    await expect(first.locator("[class*=circleDoodle]")).toHaveCount(1);
    await expect(first.locator("[class*=tryText]")).toHaveText("try this!");
    expect(await first.locator("[class*=favRing]").evaluate((el) => getComputedStyle(el).animationName)).not.toBe("none");
    // tilt: the ticket leans toward the pointer, then springs back
    await page.waitForTimeout(1600);
    const box = (await first.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.15, { steps: 6 });
    await page.waitForTimeout(500);
    const tilted = await first.evaluate((el) => el.style.transform);
    expect(tilted).toMatch(/rotateY\((?!0deg)/);
    await page.mouse.move(5, 5);
    // it springs back and comes to rest exactly flat (polled: the spring's timing varies under load)
    await expect.poll(() => first.evaluate((el) => el.style.transform), { timeout: 3000 }).toMatch(/^(|none|perspective\(900px\) rotateX\(0deg\) rotateY\(0deg\))$/);
  });

  test("hero items can be thrown and always come home", async ({ page }) => {
    test.setTimeout(30_000);
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    const item = page.locator("[data-float]").nth(1);
    const home = (await item.boundingBox())!;
    await page.mouse.move(home.x + home.width / 2, home.y + home.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(home.x + home.width / 2 - i * 45, home.y + home.height / 2 + i * 25);
    await page.mouse.up();
    await page.mouse.move(5, 400);
    await expect(item).toHaveAttribute("data-thrown", "");
    await expect(item).not.toHaveAttribute("data-thrown", /.*/, { timeout: 15_000 });
    const back = (await item.boundingBox())!;
    expect(Math.abs(back.x - home.x)).toBeLessThan(3);
    expect(Math.abs(back.y - home.y)).toBeLessThan(3);
  });

  test("the nav and footer links work", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    for (const [name, url] of [
      ["Menu", /\/menu\/$/],
      ["Society", /\/society\/$/],
      ["Visit", /\/visit\/$/],
    ] as const) {
      await Promise.all([page.waitForURL(url), page.getByTestId("site-nav").getByRole("link", { name, exact: true }).click()]);
      await expect(page.locator("h1")).toBeVisible();
    }
    await page.getByTestId("nav-logo").click();
    await expect(page).toHaveURL(/\/$/);
    await page.getByTestId("footer").getByRole("link", { name: "About" }).click();
    await expect(page).toHaveURL(/\/about\/$/);
  });
});
