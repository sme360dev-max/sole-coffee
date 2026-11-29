import { expect, test } from "@playwright/test";
import { skipIntro } from "./helpers";

const routes = ["/", "/menu/", "/book/", "/book/?type=function", "/book/?type=catering", "/society/", "/about/", "/visit/", "/login/", "/signup/", "/account/"];

for (const route of routes) {
  test(`${route} loads with no console errors, failed requests or sideways scroll`, async ({ page }) => {
    await skipIntro(page);
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(`console: ${message.text()}`);
    });
    page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
    page.on("response", (response) => {
      if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
    });
    page.on("requestfailed", (request) => {
      // a navigation away cancels in-flight prefetches; that is not a failure
      if (request.failure()?.errorText !== "net::ERR_ABORTED") problems.push(`failed: ${request.url()}`);
    });

    for (const width of [1440, 768, 375]) {
      await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
      await page.goto(route, { waitUntil: "networkidle" });
      await expect(page.locator("h1")).toHaveCount(1);
      // walk the page so lazy images are requested too
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 700) {
          window.scrollTo(0, y);
          await new Promise((resolve) => setTimeout(resolve, 60));
        }
      });
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
    }
    expect(problems).toEqual([]);
  });
}

test("phones: the mark on the left, the cart and a Menu button on the right; the sheet is burgundy, full screen, with big condensed links", async ({ page }) => {
  await skipIntro(page);
  await page.setViewportSize({ width: 375, height: 812 });
  for (const route of routes) {
    await page.goto(route);
    const logo = (await page.getByTestId("nav-logo").boundingBox())!;
    const cart = (await page.getByTestId("cart-button").first().boundingBox())!;
    const menu = (await page.getByTestId("menu-button").boundingBox())!;
    expect(logo.x, route).toBeLessThan(60);
    await expect(page.getByTestId("menu-button"), route).toHaveText("Menu");
    for (const box of [cart, menu]) {
      expect(Math.round(box.height), route).toBeGreaterThanOrEqual(44);
      expect(box.x, route).toBeGreaterThan(375 / 2);
    }
    expect(menu.x + menu.width, route).toBeLessThanOrEqual(375);
  }
  await page.goto("/visit/");
  await page.getByTestId("menu-button").click();
  const sheet = page.getByTestId("nav-sheet");
  await expect(sheet).toBeVisible();
  expect(await sheet.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(91, 18, 32)");
  const box = (await sheet.boundingBox())!;
  expect([Math.round(box.width), Math.round(box.height)]).toEqual([375, 812]);
  const links = sheet.locator(".sheet-link");
  await expect(links).toHaveText(["Home", "Menu", "Book", "Society", "About", "Visit"]);
  expect(await links.first().evaluate((el) => [getComputedStyle(el).fontFamily, parseFloat(getComputedStyle(el).fontSize) >= 40])).toEqual([expect.stringMatching(/oswald/i), true]);
  await expect(sheet.locator(".sheet-link[aria-current=page]")).toHaveText("Visit");
  await expect(sheet.locator(".sheet-small").first()).toHaveText("Sign in");
  await sheet.getByRole("link", { name: "Book", exact: true }).click();
  await expect(page).toHaveURL(/\/book\/$/);
  await expect(sheet).toHaveCount(0);
});

test("phones: every button and link that can be tapped is at least 44px tall or wide enough to hit", async ({ page }) => {
  await skipIntro(page);
  await page.setViewportSize({ width: 375, height: 812 });
  for (const route of ["/", "/menu/", "/book/", "/society/", "/visit/", "/login/"]) {
    await page.goto(route, { waitUntil: "networkidle" });
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("main button, main a.btn, header button, header a, .cart-fab, footer nav a")]
        .filter((el) => el.offsetParent !== null && !el.closest('[aria-hidden="true"]') && el.tabIndex !== -1)
        .map((el) => ({ el, box: el.getBoundingClientRect() }))
        .filter(({ box }) => box.width > 0 && Math.max(box.height, 0) < 43.5 && box.height < 43.5 && !(box.width >= 44 && box.height >= 30))
        .map(({ el, box }) => `${el.tagName}.${el.className} ${Math.round(box.width)}x${Math.round(box.height)} "${(el.textContent ?? "").trim().slice(0, 30)}"`),
    );
    expect(small, route).toEqual([]);
  }
});

test("desktop: a thin nav with no bar at the top; past 120px it folds into a small capsule (the Ś and the cart) that opens the bar again; back at the top it is the full bar", async ({ page }) => {
  await page.goto("/menu/");
  const nav = page.getByTestId("site-nav");
  expect(await nav.evaluate((el) => getComputedStyle(el).position)).toBe("fixed");
  await expect(page.locator(".nav-links .nav-link")).toHaveText(["Home", "Menu", "Book", "Society", "About", "Visit"]);
  await expect(page.locator(".nav-link[aria-current=page]")).toHaveText("Menu");
  const bar = (await nav.boundingBox())!;
  expect(bar.height).toBeLessThanOrEqual(72);
  expect(await nav.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  expect((await page.getByTestId("nav-logo").boundingBox())!.x).toBeLessThan(100);
  // the page starts below the bar: nothing under it
  expect((await page.locator("h1").boundingBox())!.y).toBeGreaterThan(bar.height);
  // the links sit back at 55%; hovering one brings the beam over it, and its polaroid drops a moment later
  const link = page.locator('.nav-link[data-href="/society/"]');
  expect(await link.evaluate((el) => getComputedStyle(el).opacity)).toBe("0.55");
  await link.hover();
  await expect(page.locator(".nav-links")).toHaveAttribute("data-lit", "hover");
  await expect.poll(() => link.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await expect(page.getByTestId("nav-preview")).toHaveAttribute("data-show", "/society/");
  await expect(page.getByTestId("nav-preview")).toHaveAttribute("aria-hidden", "true");
  await page.mouse.move(10, 400);
  await expect(page.getByTestId("nav-preview")).not.toHaveAttribute("data-show");
  // the current page keeps a dim beam
  await expect(page.locator(".nav-links")).toHaveAttribute("data-lit", "current");
  // past 120px: the slim glass bar with every page, EN/ES, the cart, Sign in and a Book pill; no capsule
  await page.goto("/about/");
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect(nav).toHaveAttribute("data-glass", "true");
  await expect(page.getByTestId("nav-capsule")).toHaveCount(0);
  await expect(page.locator(".nav-links .nav-link")).toHaveCount(6);
  await expect(page.getByTestId("nav-book")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(nav).not.toHaveAttribute("data-glass");
});

test("the footer on deep burgundy: the mark, the motto and the place; Explore and Visit; a band of the room; the small print and back to top", async ({ page }) => {
  await skipIntro(page);
  await page.goto("/about/");
  const footer = page.getByTestId("footer");
  // no bar counter; one image: the band of the room, edge to edge, about 3:1, loaded lazily
  await expect(footer.locator(".bar-counter, .bar-board, .bar-cup")).toHaveCount(0);
  const band = footer.locator(".ft-band");
  const bandBox = (await band.boundingBox())!;
  expect(Math.round(bandBox.width)).toBe(1440);
  expect(bandBox.width / bandBox.height).toBeCloseTo(3, 1);
  await expect(band.locator("img")).toHaveAttribute("loading", "lazy");
  await expect(page.getByTestId("footer-directions")).toHaveAttribute("href", /google\.com\/maps/);
  expect(await footer.evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el).borderTopColor])).toEqual(["rgb(58, 11, 20)", "rgb(176, 141, 87)"]);
  await expect(footer).toContainText("A little European charm. A lot of soul.");
  await expect(footer.locator(".ft-h")).toHaveText(["Explore", "Visit"]);
  await expect(footer.locator(".ft-explore a")).toHaveText(["Menu", "Book a table", "The ŚOLE Society", "Functions & Catering", "About", "Visit"]);
  await expect(page.getByTestId("footer-functions")).toHaveAttribute("href", "/book/?type=function");
  await expect(page.getByTestId("footer-status")).toHaveText(/^(Open now · until \d{1,2}:\d{2}[ap]m|Closed now( · opens (\w+ )?\d{1,2}:\d{2}[ap]m)?)$/);
  await expect(page.getByTestId("footer-visit")).toContainText("St Clair Village408 Cheltenham ParadeSt Clair SA 5011");
  // clean: no join block, no arches or drawings, only the grain; brass hairlines at the top and above the band
  await expect(page.getByTestId("footer-join")).toHaveCount(0);
  await expect(footer.locator(".ft-arches, .ft-icon")).toHaveCount(0);
  expect(await footer.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe("rgb(176, 141, 87)");
  expect(await footer.locator(".ft-band").evaluate((el) => getComputedStyle(el).borderTopColor)).toBe("rgb(176, 141, 87)");
  // the hours are real now: no sample marking on them
  await expect(page.getByTestId("footer-visit").locator("[data-demo]")).toHaveCount(0);
  await expect(footer.getByRole("link", { name: /sole\.coffee\.house\.bar/ })).toHaveAttribute("href", "https://www.instagram.com/sole.coffee.house.bar/");
  // the brand on the left half, the two columns beside it
  const brand = (await footer.locator(".ft-brand").boundingBox())!;
  const cols = (await footer.locator(".ft-cols").boundingBox())!;
  expect(cols.x).toBeGreaterThan(brand.x + brand.width - 1);
  expect(Math.abs(cols.y - brand.y)).toBeLessThan(4);
  // links after Lumi Lane's: 15px (0.9375rem), the underline coming in on hover in brass
  const link = footer.locator(".ft-explore a").first();
  expect(await link.evaluate((el) => getComputedStyle(el).fontSize)).toBe("15px");
  await link.hover();
  await expect.poll(() => link.evaluate((el) => getComputedStyle(el).textDecorationColor)).toBe("rgb(201, 165, 107)");
  // a paper grain over the burgundy, about 5%
  expect(await footer.locator(".ft-grain").evaluate((el) => Number(getComputedStyle(el).opacity))).toBeCloseTo(0.05, 2);
  await expect(footer.locator(".ft-small")).toHaveText(/^© 2026 ŚOLE Coffee House & Bar · Terms · Privacy$/);
  await expect(page.getByTestId("footer-demo-note")).toHaveText("Demo: prices & details are placeholders");
  await page.getByTestId("back-to-top").click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test("the footer on phones: the mark on top, Explore and Visit side by side, then the band, the small print stacked; nothing wider than the screen", async ({ page }) => {
  await skipIntro(page);
  for (const w of [390, 360]) {
    await page.setViewportSize({ width: w, height: 800 });
    await page.goto("/visit/");
    const footer = page.getByTestId("footer");
    await footer.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
    const brand = (await footer.locator(".ft-brand").boundingBox())!;
    const explore = (await footer.locator(".ft-explore").boundingBox())!;
    const visit = (await footer.locator(".ft-visit").boundingBox())!;
    const band = (await footer.locator(".ft-band").boundingBox())!;
    expect(explore.y).toBeGreaterThan(brand.y + brand.height - 1);
    expect(Math.abs(explore.y - visit.y)).toBeLessThan(2);
    expect(visit.x).toBeGreaterThan(explore.x + explore.width - 1);
    expect(band.y).toBeGreaterThan(Math.max(explore.y + explore.height, visit.y + visit.height) - 1);
    expect(band.width / band.height).toBeCloseTo(1.5, 1);
  }
});

test("a demo with placeholders: noindex, no structured data, a robots.txt that disallows everything", async ({ page, request }) => {
  await skipIntro(page);
  await page.goto("/");
  await expect(page).toHaveTitle("ŚOLE Coffee House & Bar · St Clair");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /og\.jpg/);
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/User-Agent: \*/i);
  expect(robots).toMatch(/Disallow: \/\s*$/m);
  // the footer says so, in small grey text, on every page
  await expect(page.getByTestId("footer-demo-note")).toHaveText("Demo: prices & details are placeholders");
});
