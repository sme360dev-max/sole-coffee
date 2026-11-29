import { expect, test } from "@playwright/test";

test.describe("/about", () => {
  test("the condensed A LITTLE EUROPEAN CHARM with the latte pill, A LOT OF SOUL in sand (a deeper sand on cream, for contrast), the intro on the right", async ({ page }) => {
    await page.goto("/about/");
    const hero = page.getByTestId("about-hero");
    const h1 = page.locator("h1");
    await expect(h1).toHaveText("A little European charm a lot of soul");
    expect(await h1.evaluate((el) => [getComputedStyle(el).fontFamily, getComputedStyle(el).textTransform])).toEqual([expect.stringMatching(/oswald/i), "uppercase"]);
    await expect(h1.locator(".ab-line").first().locator(".ipill img")).toHaveAttribute("src", /pill-latte/);
    expect(await h1.locator(".ab-line.tone-sand").evaluate((el) => getComputedStyle(el).color)).toBe("rgb(201, 154, 82)");
    const lead = hero.locator(".ab-lead");
    await expect(lead).toContainText("Inspired by the charm of European cafés");
    const title = (await h1.boundingBox())!;
    const intro = (await lead.boundingBox())!;
    expect(intro.x).toBeGreaterThan(title.x + title.width * 0.5);
  });

  test("the mosaic (the venue large, the pendant tall and offset), the story with a pull quote, the burgundy band, the details, the close", async ({ page }) => {
    await page.goto("/about/");
    const mosaic = page.getByTestId("about-mosaic");
    await expect(mosaic.locator(".ab-mosaic-big img")).toHaveAttribute("src", /about-hero-land/);
    await expect(mosaic.locator(".ab-mosaic-tall img")).toHaveAttribute("src", /about-detail-pendant/);
    const big = (await mosaic.locator(".ab-mosaic-big").boundingBox())!;
    const tall = (await mosaic.locator(".ab-mosaic-tall").boundingBox())!;
    expect(big.width).toBeGreaterThan(tall.width * 1.5);
    expect(tall.height).toBeGreaterThan(tall.width);
    expect(tall.y).toBeGreaterThan(big.y + 30);

    const story = page.getByTestId("about-story");
    await expect(story.locator("blockquote")).toHaveCount(1);
    await expect(story.locator("blockquote p")).toHaveText("The best moments happen around a table.");
    await expect(story).toContainText("We have created a home away from home.");

    const band = page.getByTestId("about-band");
    expect(await band.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(91, 18, 32)");
    await expect(band.locator(".ab-band-title")).toHaveText(["COFFEE", "BRUNCH", "DELI", "BAR"]);
    await expect(band.locator(".ab-band-sticker img")).toHaveCount(4);

    const grid = page.getByTestId("about-grid");
    await expect(grid.locator("figcaption")).toHaveText(["The cups", "The pour", "The counter"]);
    await expect(grid.locator("img").first()).toHaveAttribute("src", /about-detail-cups/);
    await expect(page.locator(".ab-close h2")).toHaveText("Find us in St Clair");
    await expect(page.locator(".ab-close-ctas a")).toHaveText(["Visit", "Book a table"]);
    await expect(page.locator(".ab-close-ctas a").first()).toHaveAttribute("href", "/visit/");
    await expect(page.locator(".ab-close-ctas a").nth(1)).toHaveAttribute("href", "/book/");
  });

  test("phones: the title fits, the mosaic stays two-up, the band two columns", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/about/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    const h1 = (await page.locator("h1").boundingBox())!;
    expect(h1.x + h1.width).toBeLessThanOrEqual(390);
    const big = (await page.locator(".ab-mosaic-big").boundingBox())!;
    const tall = (await page.locator(".ab-mosaic-tall").boundingBox())!;
    expect(tall.x).toBeGreaterThan(big.x + big.width - 1);
    const cols = await page.locator(".ab-band-col").evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().left))).size);
    expect(cols).toBe(2);
  });
});

test.describe("/visit", () => {
  test("the condensed FIND US IN ST CLAIR with a pill; the demo address, hours and contact on an ivory ticket; no tel: or mailto: while they are placeholders", async ({ page }) => {
    await page.goto("/visit/");
    const h1 = page.locator("h1");
    await expect(h1).toHaveText("Find us in St Clair");
    expect(await h1.evaluate((el) => getComputedStyle(el).textTransform)).toBe("uppercase");
    await expect(h1.locator(".ipill img")).toHaveCount(1);
    await expect(page.getByTestId("visit-opening")).toContainText("Grand opening — details on Instagram");
    await expect(page.getByTestId("visit-opening").getByRole("link")).toHaveAttribute("href", "https://www.instagram.com/sole.coffee.house.bar/");
    const ticket = page.getByTestId("visit-card");
    expect(await ticket.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(246, 240, 230)");
    await expect(ticket).toContainText("St Clair, Adelaide");
    await expect(page.getByTestId("visit-address")).toHaveText("Shop 0, St Clair, SA 5011");
    await expect(page.getByTestId("visit-hours")).toContainText("Monday – Friday");
    await expect(page.getByTestId("visit-hours")).toContainText("7:00am – 5:00pm");
    for (const id of ["visit-address", "visit-hours", "visit-phone", "visit-email"]) {
      await expect(page.getByTestId(id).locator("[data-demo]").first()).toHaveAttribute("aria-describedby", "demo-note");
    }
    await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    await expect(page.getByTestId("visit-directions")).toHaveAttribute("href", /google\.com\/maps\/search\/\?api=1&query=St%20Clair%20SA%205011/);
    // how to find us: three lines
    await expect(page.getByTestId("visit-find").locator("h2")).toHaveText("How to find us");
    await expect(page.getByTestId("visit-find").locator("li")).toHaveCount(3);
    // a walk in: three steps, the picture beside them changing as you go
    const steps = page.getByTestId("find-steps");
    await expect(steps.locator(".fu-num")).toHaveText(["01", "02", "03"]);
    for (const n of [0, 1, 2]) {
      await steps.locator(`[data-step="${n}"]`).evaluate((el) => el.scrollIntoView({ block: "center" }));
      await expect(steps.locator(`[data-step="${n}"]`)).toHaveAttribute("data-active", "true");
      await expect(steps.locator(`.fu-frame [data-scene="${n}"]`)).toHaveAttribute("data-active", "true");
      // the shopfront draws in while it is the one in view
      if (n === 1) await expect(steps.locator('.fu-frame [data-scene="1"] .fu-lines path').first()).toHaveCSS("animation-name", "fu-draw");
    }
    // the pin, and the barista behind the counter
    await expect(steps.locator(".fu-frame .fu-pin")).toHaveCount(1);
    await expect(steps.locator(".fu-frame .fu-barista img")).toHaveAttribute("src", /crew-sand-wave/);
  });

  test("an illustrated postcard map of St Clair from OpenStreetMap in the arch window: nothing from Google inside, real labels, a circle where the spot will be; it draws in and opens Google Maps", async ({ page }) => {
    await page.goto("/visit/");
    const map = page.getByTestId("visit-map");
    await expect(map.locator("iframe")).toHaveCount(0);
    await expect(page.locator('iframe[src*="google"]')).toHaveCount(0);
    const svg = page.getByTestId("map-svg");
    // ivory paper, burgundy streets, the main roads heavier, the rail dashed gold, the parks sage
    expect(await svg.locator(".pmap-paper").evaluate((el) => getComputedStyle(el).fill)).toBe("rgb(243, 237, 226)");
    expect((await svg.locator(".pmap-minor").getAttribute("d"))!.length).toBeGreaterThan(10000);
    expect(await svg.locator(".pmap-major path").count()).toBeGreaterThan(20);
    expect(await svg.locator(".pmap-rail").evaluate((el) => getComputedStyle(el).strokeDasharray)).not.toBe("none");
    expect(await svg.locator(".pmap-parks").evaluate((el) => getComputedStyle(el).fill)).toBe("rgb(205, 214, 191)");
    for (const name of ["St Clair Station", "Woodville Rd", "Torrens Rd", "Coles St Clair", "St Clair Recreation Centre"]) await expect(svg.getByText(name, { exact: true })).toHaveCount(1);
    await expect(map).toContainText("© OpenStreetMap contributors");
    // the address isn't confirmed: a dashed circle and a handwritten note, no made-up pin
    await expect(page.getByTestId("map-area").locator("circle")).toHaveCount(1);
    await expect(page.getByTestId("map-area")).toContainText("somewhere around here");
    await expect(page.getByTestId("map-pin")).toHaveCount(0);
    // in view: the roads draw in, the rest spreads out, the circle drops in
    await map.scrollIntoViewIfNeeded();
    await expect(page.getByTestId("map-motion")).toHaveAttribute("data-drawn", "");
    expect(await svg.locator(".pmap-draw").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("pmap-draw");
    expect(await svg.locator(".pmap-reveal").evaluate((el) => getComputedStyle(el).animationName)).toBe("pmap-spread");
    expect(await page.getByTestId("map-area").evaluate((el) => getComputedStyle(el).animationName)).toBe("pmap-drop");
    // the arch window in its burgundy panel, the warm LED line round it
    const arch = map.locator(".map-arch");
    expect(await arch.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(91, 18, 32)");
    expect(await map.locator(".map-led").evaluate((el) => getComputedStyle(el).stroke)).toMatch(/^rgba?\(232, 185, 135/);
    // a click opens Google Maps for the address, in a new tab
    await expect(page.getByTestId("map-link")).toHaveAttribute("href", /google\.com\/maps\/search\/\?api=1&query=St%20Clair%20SA%205011/);
    await expect(page.getByTestId("map-link")).toHaveAttribute("target", "_blank");
    expect(await page.locator(".vs-stage").evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/rgb\(42, 10, 16\)/);
  });

  test("the ticket: a perforated top, a live open/closed line with a lamp, today's row picked out, plain demo contacts, and the stub is Get directions", async ({ page }) => {
    // Thursday 26 November 2026, 10:15am: open
    await page.clock.setFixedTime(new Date(2026, 10, 26, 10, 15));
    await page.goto("/visit/");
    const ticket = page.getByTestId("visit-card");
    expect(await ticket.evaluate((el) => getComputedStyle(el, "::before").backgroundImage)).toMatch(/radial-gradient/);
    const status = page.getByTestId("visit-status");
    await expect(status).toHaveText("Open now · until 5:00pm");
    // shown in caps
    expect(await status.evaluate((el) => getComputedStyle(el).textTransform)).toBe("uppercase");
    await expect(status).toHaveAttribute("data-open", "true");
    expect(await status.locator(".vt-lamp").evaluate((el) => getComputedStyle(el).fill)).toBe("rgb(232, 185, 135)");
    await expect(page.locator('.vt-row[data-today="true"]')).toHaveText(/Monday – Friday/);
    await expect(page.getByTestId("visit-phone").locator(".vt-demo")).toHaveText("demo");
    // plain text: no underline, no link
    expect(await page.getByTestId("visit-phone").locator(".demo-value").evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe("none");
    expect(await page.getByTestId("visit-email").locator(".demo-value").evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe("none");
    await expect(page.getByTestId("visit-email").locator(".vt-demo")).toHaveText("demo");
    const stub = page.getByTestId("visit-directions");
    await expect(stub).toContainText("Get directions");
    expect(await stub.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe("dashed");
    const stubBox = (await stub.boundingBox())!;
    const ticketBox = (await ticket.boundingBox())!;
    expect(Math.round(stubBox.y + stubBox.height)).toBe(Math.round(ticketBox.y + ticketBox.height));
  });

  test("closed hours turn the lamp off", async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 26, 18, 0));
    await page.goto("/visit/");
    await expect(page.getByTestId("visit-status")).toHaveText("Closed now · opens tomorrow 7:00am");
    await expect(page.getByTestId("visit-status")).not.toHaveAttribute("data-open", "true");
  });
});

test("404: a plain page with the way back", async ({ page }) => {
  await page.goto("/nope/");
  await expect(page.locator("h1")).toHaveText("Not on the menu.");
  await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
});
