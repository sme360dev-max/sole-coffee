import { type Page, expect, test } from "@playwright/test";

/** the demo controls live in a small toggle in the corner, closed at first */
const tools = async (page: Page) => {
  const toggle = page.getByTestId("demo-tools");
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
};

test.describe("/society: The ŚOLE Society", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/society/");
    await page.getByTestId("demo-tools").waitFor();
  });

  test("the card lies on a marble counter under the spotlight, a cup and the moka pot dim in the shadows", async ({ page }) => {
    await expect(page.locator("h1")).toHaveText("The ŚOLE Society.");
    await expect(page.locator("h1 .ipill img")).toHaveCount(1);
    expect(await page.locator("main.socpage").evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/rgb\(42, 10, 16\)/);
    const scene = page.getByTestId("society-scene");
    await expect(scene.locator(".soc-counter")).toHaveCount(1);
    await expect(scene.locator(".soc-pool")).toHaveCount(1);
    await expect(scene.locator(".soc-contact")).toHaveCount(1);
    await expect(scene.locator(".soc-prop--cup img")).toHaveAttribute("src", /cup-sand/);
    await expect(scene.locator(".soc-prop--moka img")).toHaveAttribute("src", /sticker-moka/);
    for (const prop of await scene.locator(".soc-prop").all()) expect(Number(await prop.evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(0.6);
  });

  test("the card: burgundy, the floral deboss, a gold double rule, gold foil that follows the pointer, eight wax-seal places, the name and number", async ({ page }) => {
    const card = page.getByTestId("stamps");
    expect(await card.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(91, 18, 32)");
    expect(await card.evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/data:image\/svg\+xml/);
    expect(await card.evaluate((el) => [getComputedStyle(el, "::before").borderTopColor, getComputedStyle(el, "::after").borderTopWidth])).toEqual(["rgb(176, 141, 87)", "1px"]);
    await expect(card.locator(".soc-spot")).toHaveCount(8);
    await expect(card.locator(".soc-spot-empty")).toHaveCount(8);
    await expect(card.locator(".soc-spot[data-reward] .soc-spot-empty")).toHaveText("On us");
    await expect(card).toHaveAttribute("data-stamps", "0");
    expect(await page.locator(".soc-name").evaluate((el) => getComputedStyle(el).backgroundClip)).toBe("text");
    await expect(page.getByTestId("society-holder")).toHaveText("Your name");
    await expect(page.getByTestId("society-number")).toHaveText(/^SO-\d{4}-\d{4}$/);
    // the foil and the tilt follow the pointer (6° at most)
    const stage = page.locator(".soc-stage");
    const box = (await stage.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.2);
    await expect.poll(() => stage.evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue("--sx")))).toBeGreaterThan(0.7);
    const ry = await stage.evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue("--ry")));
    expect(Math.abs(ry)).toBeLessThanOrEqual(6);
    await expect(page.getByTestId("society-steps").locator(".sh-title")).toHaveText(["Order", "Get sealed", "Eighth one's on us."]);
    await expect(page.getByTestId("society-status")).toHaveText("8 stamps to go.");
  });

  test("the demo tools are tucked into a toggle at the bottom right, closed at first", async ({ page }) => {
    const toggle = page.getByTestId("demo-tools");
    await expect(toggle).toHaveText("Demo tools");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByTestId("add-stamp")).toBeHidden();
    const box = (await toggle.boundingBox())!;
    const view = page.viewportSize()!;
    expect(box.x + box.width).toBeGreaterThan(view.width - 40);
    expect(box.y + box.height).toBeGreaterThan(view.height - 40);
    await toggle.click();
    await expect(page.getByTestId("add-stamp")).toBeVisible();
    await expect(page.getByTestId("load-seven")).toBeVisible();
  });

  test("one visit presses one burgundy wax Ś seal: the card dips 3px and the wax spreads; nothing double-stamps", async ({ page }) => {
    await tools(page);
    await page.getByTestId("add-stamp").click();
    const seal = page.getByTestId("stamp-1");
    await expect(seal).toHaveText("Ś");
    await expect(seal).toHaveCSS("animation-name", "wax-press");
    await expect(seal.locator("img")).toHaveAttribute("src", /wax-seal/);
    await expect(page.locator(".soc-flip[data-press] .soc-front")).toHaveCSS("animation-name", "soc-dip");
    const turn = parseFloat(await seal.evaluate((el) => getComputedStyle(el).getPropertyValue("--tilt")));
    expect(Math.abs(turn)).toBeLessThanOrEqual(8);
    await expect(page.getByTestId("stamps")).toHaveAttribute("data-stamps", "1");
    await expect(page.getByTestId("society-status")).toHaveText("7 stamps to go.");
    await expect(seal).not.toHaveClass(/wax--press/, { timeout: 3000 });
    await page.getByTestId("add-stamp").dblclick();
    await expect(page.getByTestId("stamps")).toHaveAttribute("data-stamps", "2");
    await page.getByTestId("undo-stamp").click();
    await expect(page.getByTestId("stamps")).toHaveAttribute("data-stamps", "1");
    await page.reload();
    await expect(page.getByTestId("stamps")).toHaveAttribute("data-stamps", "1");
    await expect(page.getByTestId("stamp-1")).toBeVisible();
  });

  test("the eighth seal turns the card over: Your eighth one's on us; redeeming starts a fresh card", async ({ page }) => {
    await tools(page);
    await page.getByTestId("load-seven").click();
    await expect(page.getByTestId("society-status")).toHaveText("1 stamp to go.");
    await expect(page.locator(".soc-spots .wax")).toHaveCount(7);
    await expect(page.getByTestId("ticket")).toHaveCount(0);
    await page.getByTestId("add-stamp").click();
    await expect(page.getByTestId("stamp-8")).toBeVisible();
    const ticket = page.getByTestId("ticket");
    await expect(ticket).toBeVisible({ timeout: 4000 });
    await expect(ticket).toContainText("Your eighth one’s on us.");
    await expect(page.getByTestId("society-status")).toHaveText("Your coffee is on us.");
    await expect(page.locator(".soc-stage")).toHaveAttribute("data-turned", "true");
    await expect(page.getByTestId("add-stamp")).toBeDisabled();
    await page.getByTestId("redeem").click();
    await expect(page.getByTestId("redeem-message")).toHaveText("Enjoy. A fresh card is ready.");
    await expect(page.getByTestId("stamps")).toHaveAttribute("data-stamps", "0");
    await expect(page.getByTestId("redeemed-count")).toHaveText("Coffees redeemed: 1");
    await page.getByTestId("reset-card").click();
    await expect(page.getByTestId("redeemed-count")).toHaveText("Coffees redeemed: 0");
  });

  test("Add to Apple Wallet / Google Wallet open a pass preview: burgundy, the mark, the name, stamps x/8, a QR code, and the note", async ({ page }) => {
    await tools(page);
    await page.getByTestId("load-seven").click();
    await page.getByTestId("demo-tools").click();
    for (const id of ["wallet-apple", "wallet-google"]) {
      await page.getByTestId(id).click();
      const preview = page.getByTestId("pass-preview");
      await expect(preview).toBeVisible();
      expect(await page.getByTestId("pass").evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/rgb\(91, 18, 32\)/);
      await expect(preview.locator(".round-mark")).toHaveCount(1);
      await expect(page.getByTestId("pass-name")).toHaveText("Your name");
      await expect(page.getByTestId("pass-stamps")).toHaveText("7/8");
      expect((await page.getByTestId("pass-qr").locator("path").getAttribute("d"))!.length).toBeGreaterThan(500);
      await expect(page.getByTestId("pass-note")).toHaveText("Demo preview: a real pass needs an Apple Developer certificate and a signing server.");
      await page.keyboard.press("Escape");
      await expect(preview).toBeHidden();
    }
    // no real pass is offered
    await expect(page.locator('a[href$=".pkpass"]')).toHaveCount(0);
  });

  test("tiers from lifetime visits: a progress line and the perks; Load Gold plays the tier-up (a full turn, the material sweeps across, the light lifts) and Welcome to Gold.", async ({ page }) => {
    const front = page.getByTestId("stamps");
    await expect(front).toHaveAttribute("data-tier", "member");
    await expect(page.getByTestId("tier-name")).toHaveText("Member card");
    await expect(page.getByTestId("tier-line")).toHaveText("0 visits · 16 to Gold");
    await expect(page.getByTestId("tier-perk")).toContainText("8 stamps = 1 free");
    await tools(page);
    await page.getByTestId("add-stamp").click();
    await expect(page.getByTestId("tier-line")).toHaveText("1 visit · 15 to Gold");
    await page.getByTestId("load-gold").click();
    await expect(page.locator(".soc-flip")).toHaveAttribute("data-upgrade", "gold");
    await expect(page.locator(".soc-flip")).toHaveCSS("animation-name", "soc-spin");
    await expect(page.getByTestId("tier-sweep")).toHaveCSS("animation-name", "soc-sweep");
    await expect(page.getByTestId("society-scene")).toHaveAttribute("data-flash", "gold");
    await expect(front).toHaveAttribute("data-tier", "gold", { timeout: 4000 });
    await expect(page.getByTestId("tier-welcome")).toHaveText("Welcome to Gold.");
    await expect(page.getByTestId("tier-name")).toHaveText("Gold card");
    await expect(page.getByTestId("tier-line")).toHaveText("16 visits · 24 to Noir");
    await expect(page.getByTestId("tier-perk")).toContainText("free size upgrade");
    // brushed metal, the lettering in burgundy
    expect(await front.evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/repeating-linear-gradient/);
    expect(await page.locator(".soc-name").evaluate((el) => getComputedStyle(el).color)).toBe("rgb(91, 18, 32)");
    // the stamps keep their own count
    await expect(front).toHaveAttribute("data-stamps", "1");
    // no confetti, no glow
    await expect(page.locator("canvas, [class*=confetti], [class*=particle]")).toHaveCount(0);
  });

  test("Noir: black with gold foil and a pressed floral pattern; the wallet pass takes the tier's colours", async ({ page }) => {
    await tools(page);
    await page.getByTestId("load-noir").click();
    const front = page.getByTestId("stamps");
    await expect(front).toHaveAttribute("data-tier", "noir", { timeout: 4000 });
    await expect(page.getByTestId("tier-welcome")).toHaveText("Welcome to Noir.");
    expect(await front.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(20, 16, 18)");
    expect(await front.evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/data:image\/svg\+xml/);
    expect(await page.locator(".soc-name").evaluate((el) => getComputedStyle(el).backgroundClip)).toBe("text");
    await expect(page.getByTestId("tier-line")).toHaveText("40 visits · Noir");
    await expect(page.getByTestId("tier-perk")).toContainText("priority booking");
    await page.getByTestId("demo-tools").click();
    await page.getByTestId("wallet-apple").click();
    await expect(page.getByTestId("pass")).toHaveAttribute("data-tier", "noir");
    await expect(page.getByTestId("pass")).toContainText("Noir");
  });

  test("how it works and the questions; the programme is flagged as a proposal", async ({ page }) => {
    // three steps, outlined 01 / 02 / 03, a line each; eight stamp circles, the eighth a free cup
    await expect(page.getByTestId("society-steps").locator(".sh-n")).toHaveText(["01", "02", "03"]);
    await expect(page.getByTestId("society-steps").locator(".sh-line")).toHaveText(["Order anything at the counter or online.", "Every order earns a wax stamp.", "Your 8th drink is free."]);
    await expect(page.getByTestId("society-stamps").locator("li")).toHaveCount(8);
    await expect(page.getByTestId("society-stamps").locator("li[data-free]")).toHaveCount(1);
    await page.getByTestId("society-how").scrollIntoViewIfNeeded();
    await expect(page.getByTestId("society-how")).toHaveAttribute("data-in", "true");
    // the questions: one open at a time, + into ×, a brass bar on the open one
    await expect(page.getByTestId("faq-item")).toHaveCount(5);
    const item = page.getByTestId("faq-item");
    await item.nth(1).locator("button").click();
    await expect(item.nth(1)).toHaveAttribute("data-open", "true");
    await expect(item.nth(1)).toContainText("8 stamps, a coffee on us.");
    await item.nth(2).locator("button").click();
    await expect(item.nth(1)).not.toHaveAttribute("data-open");
    await expect(item.nth(2).locator("button")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(".sq-side")).toHaveCSS("position", "sticky");
    await expect(page.locator(".soc-terms")).toContainText("Terms to be confirmed with ŚOLE");
  });

  test("reduced motion: the seal is simply there", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/society/");
    await tools(page);
    await page.getByTestId("add-stamp").click();
    await expect(page.getByTestId("stamp-1")).toBeVisible();
    expect(await page.getByTestId("stamp-1").evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1);
    await context.close();
  });
  test("a small Demo row under the card: +1 presses a stamp, +5 adds five and plays the tier-up when it crosses into Gold, Reset clears it; the official Google Wallet button", async ({ page }) => {
    const row = page.getByTestId("demo-row");
    await expect(row).toContainText("Demo");
    await page.getByTestId("demo-plus-one").click();
    await expect(page.getByTestId("stamps")).toHaveAttribute("data-stamps", "1");
    await expect(page.getByTestId("tier-line")).toContainText("1 visit");
    for (let i = 0; i < 3; i++) {
      await page.getByTestId("demo-plus-five").click();
      await page.waitForTimeout(150);
    }
    // 16 visits: Gold
    await expect(page.getByTestId("tier-sweep")).toHaveCount(1);
    await expect(page.getByTestId("tier-welcome")).toHaveText("Welcome to Gold.", { timeout: 5000 });
    await page.getByTestId("demo-reset").click();
    await expect(page.getByTestId("stamps")).toHaveAttribute("data-stamps", "0");
    await expect(page.getByTestId("tier-line")).toContainText("0 visits");
    // saved in this browser
    await page.getByTestId("demo-plus-one").click();
    await page.reload();
    await expect(page.getByTestId("stamps")).toHaveAttribute("data-stamps", "1");
    // the official button, unaltered, 48px tall
    const google = page.getByTestId("wallet-google").locator("img");
    await expect(google).toHaveAttribute("src", "/wallet/add-to-google-wallet.svg");
    expect(Math.round((await google.boundingBox())!.height)).toBe(48);
  });
});
