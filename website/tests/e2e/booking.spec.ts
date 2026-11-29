import { type Page, expect, test } from "@playwright/test";
import { THURSDAY_1015, signUp } from "./helpers";

const ready = (page: Page, kind: string) => page.locator(`[data-testid=${kind}-form][data-ready]`).waitFor();
const next = (page: Page) => page.getByTestId("book-next").click();
const members = (page: Page) => page.getByTestId("crew").getByTestId("crew-member");

test.describe("/book: one question at a time, the cup crew under the light", () => {
  test("tabs grouped At ŚOLE (Table · Function) and At your place (Catering); deep-linkable with ?type=", async ({ page }) => {
    await page.goto("/book/", { waitUntil: "networkidle" });
    const tabs = page.getByTestId("book-tabs");
    await expect(tabs.locator(".bk-group-label")).toHaveText(["At ŚOLE", "At your place"]);
    await expect(tabs.locator(".bk-group").nth(0).getByRole("tab")).toHaveText(["Table", "Function"]);
    await expect(tabs.locator(".bk-group").nth(1).getByRole("tab")).toHaveText(["Catering"]);
    await expect(page.getByTestId("book-tab-table")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("h1")).toHaveText("Save us a seat.");
    await page.getByTestId("book-tab-function").click();
    await expect(page).toHaveURL(/\?type=function$/);
    await expect(page.locator("h1")).toHaveText("Host it at ŚOLE.");
    await page.getByTestId("book-tab-catering").click();
    await expect(page).toHaveURL(/\?type=catering$/);
    await expect(page.locator("h1")).toHaveText("Focaccia, by the tray.");
    for (const [type, title] of [
      ["function", "Host it at ŚOLE."],
      ["catering", "Focaccia, by the tray."],
      ["table", "Save us a seat."],
    ] as const) {
      await page.goto(`/book/?type=${type}`);
      await expect(page.getByTestId(`book-tab-${type}`)).toHaveAttribute("aria-selected", "true");
      await expect(page.locator("h1")).toHaveText(title);
    }
  });

  test("four thin bars, one question per screen; HOW MANY? is a huge number that flips; no sentence form, no row of cups", async ({ page }) => {
    await page.goto("/book/");
    await ready(page, "booking");
    await expect(page.locator(".bk-sentence, [data-testid=table-sentence], [data-testid=ol-cup]")).toHaveCount(0);
    await expect(page.getByTestId("book-progress").locator("li")).toHaveCount(4);
    await expect(page.getByTestId("book-progress").locator("li[data-now]")).toHaveCount(1);
    await expect(page.locator(".bks-q")).toHaveText("How many?");
    await expect(page.getByTestId("book-step-1")).toBeVisible();
    await expect(page.getByTestId("book-step-2")).toHaveCount(0);
    const digits = page.getByTestId("guests-value").locator(".bks-digits");
    await expect(digits).toHaveText("2");
    // huge, in a fixed two-digit box: the label clear below, the buttons never move
    expect(parseFloat(await digits.evaluate((el) => getComputedStyle(el).fontSize))).toBe(132);
    expect(await digits.evaluate((el) => getComputedStyle(el).fontVariantNumeric)).toContain("tabular-nums");
    const unit = (await page.getByTestId("guests-value").locator(".bks-unit").boundingBox())!;
    const num = (await digits.boundingBox())!;
    expect(unit.y).toBeGreaterThanOrEqual(num.y + num.height + 8);
    const plusAt = (await page.getByTestId("guests-plus").boundingBox())!.x;
    await page.getByTestId("guests-plus").click();
    await expect(digits).toHaveText("3");
    await expect(digits).toHaveCSS("animation-name", "count-flip");
    expect((await page.getByTestId("guests-plus").boundingBox())!.x).toBeCloseTo(plusAt, 1);
    await page.getByTestId("guests-minus").click();
    await expect(digits).toHaveCSS("animation-name", "count-flip-down");
    // the step slides in; Enter goes on; Back comes back
    await page.getByTestId("guests-plus").click();
    await page.keyboard.press("Enter");
    await expect(page.locator(".bks-q")).toHaveText("When?");
    await expect(page.getByTestId("book-step-2")).toHaveCSS("animation-name", "bks-in");
    await page.getByTestId("book-back").click();
    await expect(page.locator(".bks-q")).toHaveText("How many?");
    await expect(page.getByTestId("book-step-1")).toHaveCSS("animation-name", "bks-back");
  });

  test("the cup crew under the spotlight: one mascot per guest round a café table; +1 walks one in, −1 waves one off; the lead holds a sign with the name", async ({ page }) => {
    await page.clock.setFixedTime(THURSDAY_1015);
    await page.goto("/book/");
    await ready(page, "booking");
    const crew = page.getByTestId("crew");
    await expect(crew.locator(".spot-cone")).toHaveCount(1);
    await expect(crew.locator(".crew-table")).toHaveCount(1);
    await expect(members(page)).toHaveCount(2);
    // the four cup colours in turn, as images at display size
    await expect(members(page).nth(0)).toHaveAttribute("data-who", "burgundy");
    await expect(members(page).nth(1)).toHaveAttribute("data-who", "sand");
    await expect(members(page).nth(0).locator("img").first()).toHaveAttribute("src", /crew-burgundy-stand-\d+\.webp/);
    // +1: the next one walks in (two walk frames swapping), then stands
    await page.getByTestId("guests-plus").click();
    await expect(members(page)).toHaveCount(3);
    const third = members(page).nth(2);
    await expect(third).toHaveAttribute("data-who", "charcoal");
    // walking in from its side: both walk frames, stepping
    await expect(third).toHaveAttribute("data-phase", "in");
    await expect(third.locator(".crew-wa img")).toHaveAttribute("src", /crew-charcoal-walk-a/);
    await expect(third.locator(".crew-wb img")).toHaveAttribute("src", /crew-charcoal-walk-b/);
    await expect(third).toHaveAttribute("data-phase", "stand", { timeout: 3000 });
    // −1: the last one waves and walks off
    await page.getByTestId("guests-minus").click();
    await expect(members(page)).toHaveCount(2);
    const leaving = page.getByTestId("crew-leaving");
    await expect(leaving.locator("img")).toHaveAttribute("src", /crew-charcoal-wave/);
    await expect(leaving).toHaveCount(0, { timeout: 3000 });
    // the name on the lead's sign, in marker, from the third question
    await next(page);
    await page.locator('[data-day="2026-11-28"]').click();
    await page.locator('[data-slot="12:30"]').click();
    await next(page);
    await page.getByTestId("token-name").fill("Ada Lovell");
    await expect(page.getByTestId("crew-sign-name")).toHaveText("Ada");
    expect(await page.getByTestId("crew-sign-name").evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/marker/i);
    await page.getByLabel("Phone").fill("0412 345 678");
    await next(page);
    await expect(page.getByTestId("book-summary")).toHaveText("A table for 2 guests on Sat 28 Nov at 12:30pm, under the name Ada Lovell.");
  });

  test("a stage with fixed places: a function fills a front row of six, then two back rows behind a long party table; the cake sits on the table; past 18, +N more; nobody overlaps in a row", async ({ page }) => {
    await page.goto("/book/?type=function");
    await ready(page, "function");
    await expect(members(page)).toHaveCount(9);
    await expect(members(page).nth(2)).toHaveAttribute("data-who", "spritz");
    await expect(page.getByTestId("party-table")).toHaveCount(1);
    await expect(page.getByTestId("crew-cake")).toHaveCount(1);
    // the lead cup holds the sign, before any name is given
    await expect(page.getByTestId("crew-sign")).toHaveCount(1);
    // the front row stands on the floor in front of the table, not inside it
    const front = await members(page).evaluateAll((els) => els.filter((el) => el.getAttribute("data-row") === "0").map((el) => el.getBoundingClientRect().bottom));
    const tableBox = (await page.getByTestId("party-table").boundingBox())!;
    for (const b of front) expect(b).toBeGreaterThan(tableBox.y + tableBox.height);
    // the cake stands on the tabletop
    const table = (await page.getByTestId("party-table").boundingBox())!;
    const cake = (await page.getByTestId("crew-cake").boundingBox())!;
    expect(Math.abs(cake.y + cake.height - (table.y + table.height * 0.12))).toBeLessThan(table.height * 0.2);
    for (let i = 0; i < 9; i++) await page.getByTestId("people-plus").click();
    await expect(members(page)).toHaveCount(18);
    await expect(page.getByTestId("crew-more")).toHaveCount(0);
    await page.getByTestId("people-plus").click();
    await expect(members(page)).toHaveCount(18);
    await expect(page.getByTestId("crew-more")).toHaveText("+1 more");
    // three rows: the back ones smaller, darker, behind
    const rows = await members(page).evaluateAll((els) => els.map((el) => ({ row: el.getAttribute("data-row"), r: el.getBoundingClientRect(), f: getComputedStyle(el).filter, z: Number(getComputedStyle(el).zIndex) })));
    expect(new Set(rows.map((m) => m.row))).toEqual(new Set(["0", "1", "2"]));
    expect(rows.find((m) => m.row === "1")!.f).toMatch(/brightness/);
    expect(rows.find((m) => m.row === "1")!.z).toBeLessThan(rows.find((m) => m.row === "0")!.z);
    // no two in a row overlap, and nobody is cut off by the frame
    const stage = (await page.getByTestId("crew").boundingBox())!;
    for (const a of rows) {
      expect(a.r.x).toBeGreaterThanOrEqual(stage.x - 1);
      expect(a.r.x + a.r.width).toBeLessThanOrEqual(stage.x + stage.width + 1);
      for (const b of rows) if (a !== b && a.row === b.row) expect(a.r.x + a.r.width <= b.r.x + 1 || b.r.x + b.r.width <= a.r.x + 1).toBe(true);
    }
    await page.getByTestId("token-occasion").selectOption("work event");
    await expect(page.getByTestId("crew-cake")).toHaveCount(0);
  });

  test("limits: a table is 1–8; at 9 a calm line and Switch to Function, carrying the nine over", async ({ page }) => {
    await page.goto("/book/");
    await ready(page, "booking");
    await page.getByTestId("guests-minus").click();
    await expect(page.getByTestId("guests-value")).toContainText("1");
    await expect(page.getByTestId("guests-minus")).toBeDisabled();
    for (let i = 0; i < 7; i++) await page.getByTestId("guests-plus").click();
    await expect(page.getByTestId("guests-value").locator(".bks-digits")).toHaveText("8");
    await expect(page.getByTestId("table-suggest")).toHaveCount(0);
    await page.getByTestId("guests-plus").click();
    await expect(page.getByTestId("guests-value").locator(".bks-digits")).toHaveText("9");
    await expect(page.getByTestId("table-suggest")).toHaveText(/^Nine or more\? That’s a function\./);
    await expect(page.getByTestId("book-next")).toBeDisabled();
    await page.getByTestId("switch-function").click();
    await expect(page).toHaveURL(/\?type=function$/);
    await ready(page, "function");
    await expect(page.getByTestId("people-value").locator(".bks-digits")).toHaveText("9");
  });

  test("function: 9–40 guests, past 40 talk to us; the spritz glass under the light; packages priced from the menu", async ({ page }) => {
    await page.goto("/book/?type=function");
    await ready(page, "function");
    await expect(page.getByTestId("crew").locator('[data-who="spritz"]').first()).toBeVisible();
    await expect(page.getByTestId("people-value").locator(".bks-digits")).toHaveText("9");
    await expect(page.getByTestId("people-minus")).toBeDisabled();
    for (let i = 0; i < 31; i++) await page.getByTestId("people-plus").click();
    await expect(page.getByTestId("people-value").locator(".bks-digits")).toHaveText("40");
    await expect(page.getByTestId("talk-to-us")).toHaveCount(0);
    await page.getByTestId("people-plus").click();
    await expect(page.getByTestId("talk-to-us")).toBeVisible();
    await page.getByTestId("people-minus").click();
    await expect(page.getByTestId("talk-to-us")).toHaveCount(0);
    await expect(page.getByTestId("token-occasion").locator("option")).toHaveText(["birthday", "baby shower", "work event", "long lunch", "other"]);
  });

  test("guests, day, time and name carry over between the tabs", async ({ page }) => {
    await page.clock.setFixedTime(THURSDAY_1015);
    await page.goto("/book/?type=function");
    await ready(page, "function");
    for (let i = 0; i < 3; i++) await page.getByTestId("people-plus").click();
    await next(page);
    await page.locator('[data-day="2026-11-29"]').click();
    await page.locator('[data-slot="11:00"]').click();
    await next(page);
    await page.getByTestId("token-name").fill("Ada Lovell");
    await page.getByTestId("book-tab-catering").click();
    await ready(page, "catering");
    await expect(page.getByTestId("people-value").locator(".bks-digits")).toHaveText("12");
    // a full pyramid is ten boxes; the rest are "+N more"
    await expect(members(page)).toHaveCount(10);
    await next(page);
    await expect(page.locator('[data-day="2026-11-29"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-slot="11:00"]')).toHaveAttribute("aria-pressed", "true");
    await next(page);
    await expect(page.getByTestId("token-name")).toHaveValue("Ada Lovell");
  });

  test("table: each question checks its own answers; the request is saved; the lid goes on, the cup turns: See you Saturday, Ada.", async ({ page }) => {
    await page.clock.setFixedTime(THURSDAY_1015);
    await page.goto("/book/");
    await ready(page, "booking");
    await page.getByTestId("guests-plus").click();
    await next(page);
    await next(page);
    await expect(page.getByTestId("error-date")).toBeVisible();
    await expect(page.locator(".bks-q")).toHaveText("When?");
    // today's earlier times are struck out
    await page.locator('[data-day="2026-11-26"]').click();
    await expect(page.locator('[data-slot="09:30"]')).toBeDisabled();
    await expect(page.getByTestId("slots-afternoon")).toBeVisible();
    await page.locator('[data-day="2026-11-28"]').click();
    await page.locator('[data-slot="12:30"]').click();
    await next(page);
    await next(page);
    for (const field of ["name", "phone"]) await expect(page.getByTestId(`error-${field}`)).toBeVisible();
    await expect(page.getByTestId("token-name")).toBeFocused();
    await page.getByTestId("token-name").fill("Ada Lovell");
    await page.getByLabel("Phone").fill("0412 345 678");
    await next(page);
    await page.getByTestId("booking-submit").click();

    const done = page.getByTestId("booking-confirmation");
    await expect(page.getByTestId("ticket-card")).toBeVisible();
    await expect(page.getByTestId("sealed-message")).toHaveText("Requested. We'll confirm by email.");
    await expect(done).toContainText("A table for 3 guests on Sat 28 Nov at 12:30pm, under the name Ada Lovell.");
    await expect(done).toContainText("was not sent to the café");
    await expect(page.getByTestId("booking-ics")).toHaveAttribute("download", "sole-table.ics");
    // the cup: the lid presses on, then the half turn, and the line
    // everyone jumps together once
    await expect(page.getByTestId("crew")).toHaveAttribute("data-jump", "true");
    await expect(members(page).first().locator(".crew-fig img")).toHaveAttribute("src", /crew-burgundy-jump/);
    await expect(page.getByTestId("see-you")).toHaveText("See you Saturday, Ada.");
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("sole.bookings.v1") ?? "[]"));
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ name: "Ada Lovell", phone: "0412345678", date: "2026-11-28", time: "12:30", guests: 3 });
    expect(saved[0].reference).toMatch(/^SO-/);
    await page.getByTestId("booking-change").click();
    await expect(page.getByTestId("booking-form")).toBeVisible();
  });

  test("a function quote request: the package on the last question, a Quote requested ticket, stored, in My bookings", async ({ page }) => {
    await page.clock.setFixedTime(THURSDAY_1015);
    await page.goto("/book/?type=function");
    await ready(page, "function");
    for (let i = 0; i < 11; i++) await page.getByTestId("people-plus").click();
    await page.getByTestId("token-occasion").selectOption("baby shower");
    await next(page);
    await page.locator('[data-day="2026-11-29"]').click();
    await page.locator('[data-slot="11:00"]').click();
    await next(page);
    await page.getByTestId("token-name").fill("Ada Lovell");
    await page.getByLabel("Phone").fill("0412 345 678");
    await page.getByLabel(/Notes/).fill("Two vegetarian, budget around $600");
    await next(page);
    await page.getByTestId("token-package").selectOption("long-lunch");
    await expect(page.getByTestId("package-detail")).toContainText("from $26.50 pp");
    await expect(page.getByTestId("package-detail")).toContainText("Mortadella Focaccia");
    await page.getByTestId("token-package").selectOption("brunch-table");
    await expect(page.getByTestId("function-form")).toContainText("Demo pricing");
    await page.getByTestId("enquiry-submit").click();

    const sent = page.getByTestId("enquiry-sent");
    await expect(page.getByTestId("sealed-message")).toHaveText("Quote requested");
    await expect(sent).toContainText("Baby shower for 20 guests, Brunch Table package");
    await expect(page.getByTestId("see-you")).toContainText("Thanks, Ada.");
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("sole.enquiries.v1") ?? "[]"));
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ kind: "function", people: 20, date: "2026-11-29", time: "11:00", phone: "0412 345 678", details: { name: "Ada Lovell", occasion: "baby shower", package: "Brunch Table" } });

    await signUp(page);
    await page.goto("/account/#bookings");
    await expect(page.getByTestId("my-booking")).toHaveCount(1);
    await expect(page.getByTestId("my-booking")).toContainText("Baby shower for 20 guests");
  });

  test("catering: 10 and up, pick-up or delivery, pastry boxes stacked in a pyramid, platters on the last question", async ({ page }) => {
    await page.clock.setFixedTime(THURSDAY_1015);
    await page.goto("/book/?type=catering");
    await ready(page, "catering");
    await expect(page.getByTestId("people-value").locator(".bks-digits")).toHaveText("10");
    await expect(page.getByTestId("people-minus")).toBeDisabled();
    // catering: a pastry box per person, in a line, walking towards the door
    await expect(members(page)).toHaveCount(10);
    await expect(members(page).first()).toHaveAttribute("data-who", "box");
    // stacked: the lower boxes cut to the box, the one on top on its legs
    await expect(page.getByTestId("crew")).toHaveClass(/crew--catering/);
    await expect(page.getByTestId("crew").locator(".crew-door")).toHaveCount(0);
    // a neat pyramid, 4 / 3 / 2 / 1
    const levels = await members(page).evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().bottom)));
    expect([...new Set(levels)].map((y) => levels.filter((l) => l === y).length).sort((a, b) => b - a)).toEqual([4, 3, 2, 1]);
    for (let i = 0; i < 20; i++) await page.getByTestId("people-plus").click();
    await expect(members(page)).toHaveCount(10);
    await expect(page.getByTestId("crew-more")).toHaveText("+20 more");
    await expect(page.getByTestId("crew").locator('[data-testid="crew-member"]:not([data-clip])')).toHaveCount(1);
    await page.getByTestId("token-method").getByRole("radio", { name: "Delivery" }).click();
    await expect(page.getByTestId("order-line")).toContainText("Delivered to you");
    await next(page);
    await page.locator('[data-day="2026-11-30"]').click();
    await page.locator('[data-slot="12:00"]').click();
    await next(page);
    await page.getByTestId("token-name").fill("Ada Lovell");
    await page.getByLabel("Phone").fill("0412345678");
    await next(page);
    await expect(page.getByTestId("platter-list")).toContainText("Focaccia Tray");
    await expect(page.getByTestId("platter-qty-focaccia")).toHaveText("2");
    await page.getByTestId("platter-plus-treats").click();
    await expect(page.getByTestId("platter-note")).toContainText("3 platters chosen");
    await page.getByTestId("platter-minus-treats").click();
    await page.getByTestId("enquiry-submit").click();
    await expect(page.getByTestId("enquiry-sent")).toContainText("Platters for 30 people, delivery");
    await expect(page.getByTestId("sealed-message")).toHaveText("Quote requested");
  });

  test("phones: the crew small on top (six at most), the question below; 44px controls; nothing wider than the screen", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.clock.setFixedTime(THURSDAY_1015);
    await page.goto("/book/");
    await ready(page, "booking");
    const object = (await page.getByTestId("order-line").boundingBox())!;
    const question = (await page.getByTestId("booking-form").boundingBox())!;
    expect(object.y + object.height).toBeLessThanOrEqual(question.y + 1);
    // small, at most six
    expect((await members(page).first().boundingBox())!.width).toBeLessThan(80);
    for (let i = 0; i < 6; i++) await page.getByTestId("guests-plus").click();
    await page.getByTestId("guests-minus").click();
    await expect(members(page)).toHaveCount(6);
    await expect(page.getByTestId("crew-more")).toHaveText("+1 more");
    for (let i = 0; i < 5; i++) await page.getByTestId("guests-minus").click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    for (const id of ["guests-plus", "guests-minus"]) {
      const box = (await page.getByTestId(id).boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    }
    await next(page);
    const days = page.getByTestId("day-chips").locator("button");
    await expect(days).toHaveCount(7);
    for (const day of await days.all()) {
      const box = (await day.boundingBox())!;
      expect(box.height).toBeGreaterThan(box.width);
      expect(box.x + box.width).toBeLessThanOrEqual(375);
    }
  });
});
