import { expect, test } from "@playwright/test";
import { skipIntro } from "./helpers";

test.describe("the hero's words, seal and buttons", () => {
  test("the headline rises in word by word, soul is the serif italic with a drawn underline; the seal turns; Shop now and Book a table as pills; the open line", async ({ page }) => {
    await skipIntro(page);
    await page.goto("/");
    const title = page.getByTestId("hero-title");
    await expect(title).toHaveText(/A little European charm,\s+a lot of soul\./);
    await expect(title.locator(".clip-wi").first()).toHaveCSS("animation-name", "clip-rise");
    const soul = title.locator(".clip-soul");
    await expect(soul).toHaveText("soul");
    expect(await soul.evaluate((el) => [getComputedStyle(el).fontStyle, getComputedStyle(el).color])).toEqual(["italic", "rgb(91, 18, 32)"]);
    await expect(soul.locator("path")).toHaveCSS("animation-name", "soul-line");
    await expect(page.locator(".clip-seal .round-mark-spin")).toHaveCSS("animation-duration", "40s");
    const shop = page.getByTestId("shop-now");
    await expect(shop).toHaveClass(/btn-primary/);
    await expect(shop.locator(".btn-arrow")).toHaveCount(1);
    expect(await shop.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(91, 18, 32)");
    await expect(page.getByTestId("hero-book")).toHaveClass(/btn-ghost/);
    await expect(page.getByTestId("hero-status")).toHaveText(/^(Open now · St Clair, Adelaide|Closed · opens \d{1,2}:\d{2}[ap]m)$/);
    // the croissant floats, fully in view
    const croissant = (await page.getByTestId("sticker-croissant").boundingBox())!;
    expect(croissant.y).toBeGreaterThan(0);
  });

  test("phones: the buttons full width, stacked", async ({ page }) => {
    await skipIntro(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const shop = (await page.getByTestId("shop-now").boundingBox())!;
    const book = (await page.getByTestId("hero-book").boundingBox())!;
    expect(shop.width).toBeGreaterThan(330);
    expect(book.y).toBeGreaterThan(shop.y + shop.height - 1);
  });
});

test("EN / ES: Spanish in the page with no reload, kept for the next visit, html lang updated; back to English exactly", async ({ page }) => {
  await skipIntro(page);
  await page.goto("/menu/");
  await page.getByTestId("lang-switch").getByRole("button").first().click();
  await expect(page.getByTestId("lang-es")).toBeVisible();
  await expect(page.getByTestId("lang-en")).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("lang-es").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.locator('.nav-link[data-href="/menu/"]')).toHaveText("Carta");
  await expect(page.getByTestId("footer")).toContainText("Volver arriba");
  await expect(page.locator('[data-item="coffee--espresso"] .tile-desc')).toHaveText("Un shot corto e intenso, sencillo o doble.");
  // Italian names stay; prices stay in dollars
  await expect(page.locator('[data-item="coffee--cappuccino"] .tile-open')).toHaveText("Cappuccino");
  await expect(page.locator('[data-item="coffee--cappuccino"] .tile-price')).toHaveText("$5.50");
  // kept
  await page.reload();
  await expect(page.locator('.nav-link[data-href="/menu/"]')).toHaveText("Carta");
  // the letter on the login page, in Spanish
  await page.goto("/login/");
  await page.locator("[data-testid=login-form][data-ready]").waitFor();
  await page.getByTestId("login-email").fill("ana@example.com");
  await expect(page.getByTestId("letter-line-0")).toHaveText("Querido/a ana,");
  await expect(page.getByTestId("letter-line-1")).toHaveText("Tu mesa en ŚOLE te espera.");
  await page.getByTestId("login-password").fill("abc");
  await expect(page.getByTestId("letter-line-2")).toHaveText("Firmado: ✱✱✱");
  // and back
  await page.getByTestId("lang-switch").getByRole("button").first().click();
  await page.getByTestId("lang-en").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en-AU");
  await expect(page.locator("h1")).toHaveText("Welcome back.");
});

test("login: the letter never rises over the header", async ({ page }) => {
  for (const w of [1440, 1024, 390, 360]) {
    await page.setViewportSize({ width: w, height: 800 });
    await page.goto("/login/");
    await page.locator("[data-testid=login-form][data-ready]").waitFor();
    await page.getByTestId("login-email").fill("someone@example.com");
    await page.waitForTimeout(1700);
    const header = (await page.getByTestId("site-nav").boundingBox())!;
    const panel = (await page.getByTestId("invitation").boundingBox())!;
    expect(panel.y, `width ${w}`).toBeGreaterThanOrEqual(header.y + header.height + 24 - 1);
    // what shows is clipped to the panel: the letter's top never goes above it
    expect(await page.getByTestId("invitation").evaluate((el) => getComputedStyle(el).clipPath), `width ${w}`).toMatch(/inset/);
  }
});

test("society: the official Apple Wallet badge beside the Google one, both 48px tall", async ({ page }) => {
  await page.goto("/society/");
  const apple = page.getByTestId("wallet-apple").locator("img");
  await expect(apple).toHaveAttribute("src", "/wallet/add-to-apple-wallet.svg");
  expect(Math.round((await apple.boundingBox())!.height)).toBe(48);
  const google = (await page.getByTestId("wallet-google").boundingBox())!;
  const a = (await page.getByTestId("wallet-apple").boundingBox())!;
  expect(Math.abs(a.y + a.height / 2 - (google.y + google.height / 2))).toBeLessThan(2);
});

test("footer: the painted ŚOLE shopfront, whole (3:1, 640px tall at 1920; 3:2 on phones), lazy; the glass capsule steps aside for the footer links", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/about/");
  const art = page.getByTestId("footer-art");
  await art.scrollIntoViewIfNeeded();
  const box = (await art.boundingBox())!;
  expect(Math.round(box.width)).toBe(1920);
  expect(Math.round(box.height)).toBe(640);
  const img = art.locator("img");
  await expect(img).toHaveAttribute("loading", "lazy");
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/\/img\/footer\/sole-footer-3x1-\d+\.(avif|webp)$/);
  // the capsule: 44px of glass, 12px from the top
  await page.evaluate(() => window.scrollTo(0, 600));
  const capsule = page.getByTestId("nav-capsule");
  await expect(page.getByTestId("site-nav")).toHaveAttribute("data-capsule", "true");
  await expect.poll(async () => { const c = (await capsule.boundingBox())!; return [Math.round(c.y), Math.round(c.height)]; }).toEqual([12, 44]);
  expect(await capsule.evaluate((el) => getComputedStyle(el).backdropFilter)).toBe("blur(8px)");
  // at the bottom, it covers no footer link
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.getByTestId("site-nav")).toHaveAttribute("data-aside", "true");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/about/");
  await page.getByTestId("footer-art").scrollIntoViewIfNeeded();
  const phone = (await page.getByTestId("footer-art").boundingBox())!;
  expect(phone.width / phone.height).toBeCloseTo(1.5, 1);
  await expect.poll(() => page.getByTestId("footer-art").locator("img").evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/sole-footer-3x2-\d+\.(avif|webp)$/);
});
