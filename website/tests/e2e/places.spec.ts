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
  test("after Lumi Lane's Visit: the title with an italic accent, the real address, Mon–Sun hours with the live line, Instagram, Get directions and Book a table, the shop in an arch", async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 26, 10, 15));
    await page.goto("/visit/");
    await expect(page.locator("h1")).toHaveText("Visit ŚOLE.");
    await expect(page.locator("h1 em")).toHaveText("ŚOLE.");
    await expect(page.getByTestId("visit-address")).toHaveText("St Clair Village, 408 Cheltenham Parade, St Clair SA 5011");
    await expect(page.getByTestId("visit-facts")).toContainText("Monday – Sunday");
    await expect(page.getByTestId("visit-facts")).toContainText("7:00am – 5:00pm");
    await expect(page.getByTestId("visit-status")).toHaveText("Open now · until 5:00pm");
    await expect(page.getByTestId("visit-facts").getByRole("link", { name: /sole\.coffee\.house\.bar/ })).toHaveAttribute("href", "https://www.instagram.com/sole.coffee.house.bar/");
    const directions = page.getByTestId("visit-directions");
    await expect(directions).toHaveAttribute("href", /google\.com\/maps\/search\/.*408.*Cheltenham/);
    await expect(directions).toHaveAttribute("target", "_blank");
    await expect(page.locator(".vsl-arch img")).toHaveAttribute("src", /sole-footer-real-3x2/);
    // no tel: or mailto: from placeholder contacts
    await expect(page.locator('a[href^="tel:"], a[href^="mailto:"]')).toHaveCount(0);
  });

  test("the illustrated St Clair map with the ŚOLE pin on 408 Cheltenham Parade; how to find us, for the real place", async ({ page }) => {
    await page.goto("/visit/");
    await expect(page.getByTestId("map-pin")).toHaveCount(1);
    await expect(page.getByTestId("map-area")).toHaveCount(0);
    await expect(page.getByTestId("map-link")).toHaveAttribute("href", /408.*Cheltenham/);
    await expect(page.getByTestId("visit-find").locator("li")).toHaveText([
      /Inside St Clair Village, 408 Cheltenham Parade\./,
      /Look for the burgundy ŚOLE sign under the timber awning\./,
      /Parking right outside in the village car park\./,
    ]);
  });

  test("closed hours: the live line says when it opens", async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 26, 18, 0));
    await page.goto("/visit/");
    await expect(page.getByTestId("visit-status")).toHaveText("Closed now · opens tomorrow 7:00am");
    await expect(page.getByTestId("visit-status")).not.toHaveAttribute("data-open", "true");
  });

  test("phones: the arch on top, the facts stacked, nothing wider than the screen", async ({ page }) => {
    for (const w of [390, 360]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto("/visit/");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
      const arch = (await page.locator(".vsl-arch").boundingBox())!;
      const title = (await page.locator("h1").boundingBox())!;
      expect(arch.y).toBeLessThan(title.y);
    }
  });
});

test("404: a plain page with the way back", async ({ page }) => {
  await page.goto("/nope/");
  await expect(page.locator("h1")).toHaveText("Not on the menu.");
  await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
});
