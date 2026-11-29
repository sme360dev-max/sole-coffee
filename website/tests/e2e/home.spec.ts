import { expect, test } from "@playwright/test";
import { skipIntro } from "./helpers";

test.describe("home: the intro", () => {
  test("plays once per session: the bean on warm brown, the tear, the sand cup rising through the gap; ends on the hero", async ({ page }) => {
    // the intro's end is a timer: hold the clock so a slow load can't end it before we look
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(1000);
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-intro", "play");
    const intro = page.getByTestId("intro");
    await expect(intro).toBeVisible();
    // two warm dark brown halves cut along the same torn line, each with its paper lip, and the bean
    await expect(intro.locator(".intro-half")).toHaveCount(2);
    expect(await intro.locator(".intro-half--l").evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/rgb\(58, 26, 18\)/);
    expect(await intro.locator(".intro-half--l").evaluate((el) => getComputedStyle(el).clipPath)).toMatch(/^polygon\(/);
    await expect(intro.locator(".tear-lip img")).toHaveCount(2);
    await expect(intro.locator(".ibean")).toHaveCount(2);
    await expect(page.getByTestId("cup-sand").locator(".cup-in")).toHaveCSS("animation-name", "intro-cup");
    // the sand cup comes up above the dark halves
    expect(Number(await page.getByTestId("cup-sand").evaluate((el) => getComputedStyle(el).zIndex))).toBeGreaterThan(20);
    // it ends by itself within 1.8s, on the resting hero
    await page.clock.runFor(1850);
    await expect(html).toHaveAttribute("data-intro", "done");
    await expect(intro).toBeHidden();
    await expect(page.getByTestId("hero-title")).toBeInViewport();
    await page.reload();
    await expect(html).toHaveAttribute("data-intro", "done");
  });

  test("any input skips it, at once", async ({ page }) => {
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(1000);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-intro", "play");
    await page.mouse.click(400, 400);
    await expect(page.locator("html")).toHaveAttribute("data-intro", "done");
    await expect(page.getByTestId("intro")).toBeHidden();
    await expect(page.getByTestId("shop-now")).toBeVisible();
  });

  test("reduced motion: no intro, the hero straight away", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-intro", "done");
    await expect(page.getByTestId("intro")).toBeHidden();
    await context.close();
  });
});

test.describe("home: the hero, as in the clip", () => {
  test.beforeEach(async ({ page }) => skipIntro(page));

  test("four cups placed like the clip, stickers, three stats, and the compact title with Shop now bottom left", async ({ page }) => {
    await skipIntro(page);
    await page.goto("/", { waitUntil: "networkidle" });
    // the resting composition: the turn held at its start
    await page.evaluate(() => document.querySelectorAll(".cup").forEach((c) => c.getAnimations().forEach((a) => { a.pause(); a.currentTime = 0; })));
    const box = async (id: string) => (await page.getByTestId(id).locator(".cup-fly").boundingBox())!;
    const burgundy = await box("cup-burgundy");
    const sand = await box("cup-sand");
    const charcoal = await box("cup-charcoal");
    const terracotta = await box("cup-terracotta");
    // burgundy cut by the top edge at the left; sand the largest; charcoal right of it and lower; terracotta off the right edge
    expect(burgundy.y).toBeLessThan(0);
    expect(burgundy.x + burgundy.width / 2).toBeLessThan(sand.x + sand.width / 2);
    expect(sand.height).toBeGreaterThan(charcoal.height * 0.95);
    expect(sand.height / 900).toBeGreaterThan(0.7);
    expect(charcoal.x).toBeGreaterThan(sand.x);
    expect(charcoal.y).toBeGreaterThan(sand.y);
    expect(terracotta.x + terracotta.width).toBeGreaterThan(1440);
    await expect(page.locator(".clip-stickers .sticker")).toHaveCount(3);
    await expect(page.getByTestId("hero-stats").locator("dt")).toHaveText(["30+", "4", "1"]);
    await expect(page.getByTestId("hero-stats").locator("dd")).toHaveText(["Dishes", "Moments", "St Clair"]);
    const title = page.getByTestId("hero-title");
    await expect(title.locator(".clip-line")).toHaveText(["A little European charm,", "a lot of soul."]);
    expect(await title.evaluate((el) => getComputedStyle(el).fontWeight)).toBe("700");
    const shop = page.getByTestId("shop-now");
    await expect(shop).toHaveText("Shop now");
    await expect(shop).toHaveAttribute("href", "/menu/");
    const t = (await title.boundingBox())!;
    expect(t.x).toBeLessThan(200);
    expect(t.y).toBeGreaterThan(600);
    // a thin bar with no background at the top, the six pages in small caps
    const nav = page.getByTestId("site-nav");
    await expect(nav.locator(".nav-link")).toHaveText(["Home", "Menu", "Book", "Society", "About", "Visit"]);
    expect(await nav.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
    // cream with window light; no three.js anywhere
    expect(await page.locator(".clip-pin").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(243, 233, 221)");
    await expect(page.locator("canvas")).toHaveCount(0);
  });

  test("scrolling: the charcoal cup comes to the middle, straightens and grows; the others leave; Secret Sauce builds round it", async ({ page }) => {
    await page.goto("/");
    const charcoal = page.getByTestId("cup-charcoal");
    const before = (await charcoal.locator(".cup-fly").boundingBox())!;
    await page.evaluate(() => window.scrollTo(0, window.innerHeight));
    await expect.poll(() => page.locator(".clip-pin").evaluate((el) => Number(el.style.getPropertyValue("--p")))).toBeGreaterThan(0.995);
    const after = (await charcoal.locator(".cup-fly").boundingBox())!;
    expect(Math.abs(after.x + after.width / 2 - 720)).toBeLessThan(20);
    expect(after.height).toBeGreaterThan(before.height * 1.25);
    expect(await charcoal.locator(".cup-tilt").evaluate((el) => getComputedStyle(el).transform)).toMatch(/^matrix\(1, 0, 0, 1|^none/);
    expect(Number(await page.getByTestId("cup-sand").locator(".cup-fly").evaluate((el) => getComputedStyle(el).opacity))).toBe(0);
    const sauce = page.getByTestId("sauce");
    expect(Number(await sauce.evaluate((el) => getComputedStyle(el).opacity))).toBe(1);
    await expect(sauce.locator(".sauce-label")).toHaveText("Secret Sauce");
    await expect(sauce.locator(".sauce-question")).toHaveText("What's our secret?");
    await expect(sauce.locator(".sauce-line")).toHaveText(["SLOW-POURED", "FRESH BEANS", "FRESHLY", "BAKED DAILY"]);
    await expect(sauce.locator(".pill img")).toHaveCount(3);
    // the stage still holds Secret Sauce on screen
    expect((await page.locator(".clip-pin").boundingBox())!.y).toBe(0);
  });

  test("phones (390×844): the cups in the top part, the title and Shop now at the bottom, all on the first screen; stats hidden", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const sand = (await page.getByTestId("cup-sand").boundingBox())!;
    expect(sand.y + sand.height).toBeLessThan(844 * 0.62);
    await expect(page.getByTestId("hero-stats")).toBeHidden();
    const shop = (await page.getByTestId("shop-now").boundingBox())!;
    expect(shop.y + shop.height).toBeLessThanOrEqual(844);
    const t = (await page.getByTestId("hero-title").boundingBox())!;
    expect(t.y).toBeGreaterThan(sand.y + sand.height - 40);
  });
});

test.describe("home: the cups turn", () => {
  test.beforeEach(async ({ page }) => skipIntro(page));

  test("the cups glide through the four slots (B→A, A→D, D→C, C→B) and come back round seamlessly", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    // drive the turn by hand: each cup's slot animation at a given time
    const at = async (t: number) => {
      await page.evaluate((t) => document.querySelectorAll(".cup").forEach((c) => c.getAnimations().forEach((a) => { a.pause(); a.currentTime = t; })), t);
      return page.evaluate(() => Object.fromEntries([...document.querySelectorAll<HTMLElement>(".cup")].map((c) => {
        const r = c.getBoundingClientRect();
        const m = new DOMMatrix(getComputedStyle(c).transform);
        // where it sits, how big (the scale of its transform: the photos differ in shape) and how it stacks
        return [c.dataset.testid, { x: Math.round(r.x + r.width / 2), s: Math.round(Math.hypot(m.a, m.b) * 100), z: getComputedStyle(c).zIndex }];
      })));
    };
    const start = await at(0);
    const half = await at(2800);
    // after one glide the sand cup has the burgundy cup's place, the burgundy the terracotta's, and so on
    for (const [from, to] of [["cup-sand", "cup-burgundy"], ["cup-burgundy", "cup-terracotta"], ["cup-terracotta", "cup-charcoal"], ["cup-charcoal", "cup-sand"]]) {
      expect(Math.abs(half[from].x - start[to].x), from).toBeLessThan(3);
      expect(half[from].s, from).toBe(start[to].s);
      expect(half[from].z, from).toBe(start[to].z);
    }
    // the biggest slot is on top
    expect(start["cup-sand"].z).toBe("4");
    // a full turn ends where it began
    expect(await at(11200)).toEqual(start);
  });

  test("reduced motion: the cups stay where they are", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    expect(await page.getByTestId("cup-sand").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await context.close();
  });
});

test.describe("home: below the hero", () => {
  test.beforeEach(async ({ page }) => skipIntro(page));

  test("no opening poster: Secret Sauce runs straight into the footer", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("grand-opening")).toHaveCount(0);
    await expect(page.locator(".poster, .poster-wall")).toHaveCount(0);
    // the stage is the last thing in main; the footer follows with no gap
    const stage = (await page.getByTestId("hero").boundingBox())!;
    const footer = (await page.getByTestId("footer").boundingBox())!;
    expect(Math.abs(footer.y - (stage.y + stage.height))).toBeLessThan(2);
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
