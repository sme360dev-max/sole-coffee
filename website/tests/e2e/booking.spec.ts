import { type Page, expect, test } from "@playwright/test";

/** Book, after Le Bon's: the request as one sentence, and a painted ŚOLE room filling with guests. */
const frame = async (page: Page, scene: string) => Number(await page.getByTestId(scene).getAttribute("data-frame"));
const ready = (page: Page) => page.locator("[data-testid=booking-form], [data-testid=enquiry-form], form.bk-form").first().waitFor();

test.describe("/book: Le Bon's booking, in ŚOLE style", () => {
  test("the tabs: At ŚOLE (Table · Function) and At your place (Catering); the old stage is gone", async ({ page }) => {
    await page.goto("/book/");
    await ready(page);
    await expect(page.getByTestId("book-tabs").locator("[role=tab]")).toHaveText(["Table", "Function", "Catering"]);
    await expect(page.getByTestId("book-tab-table")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("h1")).toHaveText("Save us a seat.");
    await expect(page.locator("[data-testid=crew], .crew")).toHaveCount(0);
    await page.getByTestId("book-tab-function").click();
    await expect(page).toHaveURL(/\?type=function$/);
    await expect(page.locator("h1")).toHaveText("Host it at ŚOLE.");
    await page.getByTestId("book-tab-catering").click();
    await expect(page.locator("h1")).toHaveText("Focaccia, by the tray.");
  });

  test("table: one pre-rendered picture per guest count; +1 moves to the next, −1 back; 8 at most, then a function is offered", async ({ page }) => {
    await page.goto("/book/");
    await ready(page);
    await expect(page.getByTestId("guests-value")).toHaveText("2 guests");
    await expect(page.getByTestId("table-scene")).toHaveAttribute("data-frame", "2");
    await expect(page.getByTestId("table-scene").locator("img").last()).toHaveAttribute("src", /\/book\/frames\/table-2-/);
    await page.getByTestId("guests-plus").click();
    await expect(page.getByTestId("table-scene")).toHaveAttribute("data-frame", "3");
    await page.getByTestId("guests-minus").click();
    await expect(page.getByTestId("table-scene")).toHaveAttribute("data-frame", "2");
    for (let i = 0; i < 8; i++) await page.getByTestId("guests-plus").click();
    await expect(page.getByTestId("guests-value")).toHaveText("8 guests");
    await expect(page.getByTestId("table-scene")).toHaveAttribute("data-frame", "8");
    await expect(page.getByTestId("suggest-function")).toBeVisible();
  });

  test("table: errors sit on the tokens; a complete request is saved, with a calendar file", async ({ page }) => {
    await page.goto("/book/");
    await ready(page);
    await page.getByTestId("booking-submit").click();
    await expect(page.getByTestId("token-date")).toBeFocused();
    await expect(page.getByTestId("booking-confirmation")).toHaveCount(0);
    await page.getByTestId("token-date").click();
    await page.getByTestId("day-chips").locator("button:not([disabled])").nth(2).click();
    await page.locator("[data-testid^=slots-] button:not([disabled])").first().click();
    await page.getByTestId("token-name").fill("Ada Lovell");
    await page.getByLabel("Phone").fill("0412 345 678");
    await page.getByTestId("booking-submit").click();
    await expect(page.getByTestId("booking-confirmation")).toContainText("Ada");
    await expect(page.getByTestId("booking-ics")).toHaveAttribute("download", "sole-table.ics");
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("sole.bookings.v1") ?? "[]"));
    expect(saved.length).toBe(1);
  });

  test("function: a picture for every count to 18, then +N more", async ({ page }) => {
    await page.goto("/book/?type=function");
    await ready(page);
    const n = parseInt(await page.getByTestId("people-value").innerText());
    expect(await frame(page, "function-scene")).toBe(Math.min(n, 18));
    await page.getByTestId("people-plus").click();
    expect(await frame(page, "function-scene")).toBe(Math.min(n + 1, 18));
    if (n + 1 > 18) await expect(page.getByTestId("scene-more")).toHaveText(`+${n + 1 - 18} more`);
  });

  test("catering: the queue to 12 and a box on the counter every 5 people, so every click changes the picture; +N more counts the people not shown", async ({ page }) => {
    await page.goto("/book/?type=catering");
    await ready(page);
    const n = parseInt(await page.getByTestId("people-value").innerText());
    expect(await frame(page, "platter-scene")).toBe(n);
    await page.getByTestId("people-plus").click();
    expect(await frame(page, "platter-scene")).toBe(n + 1);
    await expect(page.getByTestId("platter-scene")).toHaveAttribute("data-shown", String(Math.min(n + 1, 12)));
    if (n + 1 > 12) await expect(page.getByTestId("scene-more")).toHaveText(`+${n + 1 - 12} more`);
  });

  test("what's typed carries over between the tabs", async ({ page }) => {
    await page.goto("/book/");
    await ready(page);
    await page.getByTestId("token-name").fill("Ada Lovell");
    await page.getByTestId("book-tab-function").click();
    await page.getByTestId("book-tab-table").click();
    await expect(page.getByTestId("token-name")).toHaveValue("Ada Lovell");
  });

  test("phones: the painted room above the form, nothing wider than the screen", async ({ page }) => {
    for (const w of [390, 360]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto("/book/?type=function");
      await ready(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
      const scene = (await page.getByTestId("function-scene").boundingBox())!;
      expect(scene.width).toBeGreaterThan(w * 0.85);
    }
  });
});
