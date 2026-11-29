import { type Page, expect, test } from "@playwright/test";

const ready = (page: Page) => page.locator('[data-testid="menu-explorer"][data-ready]').waitFor();

test.describe("/menu", () => {
  test("kicker, the condensed COFFEE TO COCKTAILS with the beans and focaccia pills, and the sample-menu note, word for word", async ({ page }) => {
    await page.goto("/menu/");
    const h1 = page.locator("h1");
    await expect(h1).toHaveText("COFFEE to COCKTAILS");
    expect(await h1.evaluate((el) => [getComputedStyle(el).fontFamily, getComputedStyle(el).textTransform])).toEqual([expect.stringMatching(/oswald/i), "uppercase"]);
    await expect(h1.locator(".ipill img")).toHaveCount(2);
    await expect(h1.locator(".ipill img").nth(0)).toHaveAttribute("src", /pill-beans/);
    await expect(h1.locator(".ipill img").nth(1)).toHaveAttribute("src", /pill-focaccia/);
    await expect(page.locator(".split-head .label")).toHaveText("THE MENU");
    await expect(page.getByTestId("menu-demo-note")).toHaveText("Sample menu — our full menu is coming soon.");
    // there is no delivery link yet, so no "Order online" button
    await expect(page.getByTestId("order-link")).toHaveCount(0);
  });

  test("a sticky category list with counts (All · Coffee · Brunch · Deli · Açaí · Bar); the current one burgundy with a brass bar; a row scrolls to its group", async ({ page }) => {
    await page.goto("/menu/");
    await ready(page);
    await expect(page.getByTestId("menu-tabs").locator(".mtab .mtab-name")).toHaveText(["All", "Coffee", "Brunch", "Deli", "Açaí", "Bar"]);
    await expect(page.getByTestId("tab-coffee").locator(".mtab-n")).toHaveText("7");
    expect(await page.getByTestId("menu-tabs").evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
    // the search row no longer follows the scroll
    expect(await page.getByTestId("menu-toolbar").evaluate((el) => getComputedStyle(el).position)).toBe("static");
    expect(await page.getByTestId("menu-explorer").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(243, 232, 220)");
    await expect(page.locator(".mgroup")).toHaveCount(5);
    await page.getByTestId("tab-bar").click();
    await expect(page.locator("#bar")).toBeInViewport();
    await expect(page.getByTestId("tab-bar")).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("menu-tabs")).toBeInViewport();
    // the current row: burgundy, semi-bold, the brass bar beside it
    await page.mouse.move(700, 600);
    await expect.poll(() => page.getByTestId("tab-bar").evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el).fontWeight])).toEqual(["rgb(91, 18, 32)", "600"]);
    await expect.poll(async () => { const bar = (await page.locator(".mtab-bar").boundingBox())!; const tab = (await page.getByTestId("tab-bar").boundingBox())!; return Math.abs(bar.y - tab.y) < 2; }).toBe(true);
    // Little Treats sit under Deli, with their own small heading
    await expect(page.locator("#deli .tile")).toHaveCount(10);
    await expect(page.locator("#deli .tiles-sub")).toHaveText("Little Treats");
    await expect(page.getByTestId("menu-count")).toHaveText("30 items");
  });

  test("the hero's links land on their group: /menu/#deli", async ({ page }) => {
    await page.goto("/menu/#deli");
    await ready(page);
    await expect(page.locator("#deli-title")).toBeInViewport();
    await expect(page.getByTestId("tab-deli")).toHaveAttribute("aria-current", "true");
  });

  test("compact cards: a square photo (or a burgundy name tile), name and price on one line, one line of description, a round + over the photo; five to a row; hover: the photo comes closer and a warm glow", async ({ page }) => {
    await page.goto("/menu/");
    await ready(page);
    const tiles = page.locator(".mlist .tile");
    await expect(tiles).toHaveCount(30);
    await expect(page.locator('.mlist .tile[data-photo="true"]')).toHaveCount(12);
    // the page is the dark stage
    expect(await page.locator("main.mpage").evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/radial-gradient\(.*rgb\(42, 10, 16\).*rgb\(26, 6, 9\)/);
    // no arches, no beams, no stickers on the cards
    await expect(page.locator(".mlist .nt-arch, .mlist .spot-cone, .mlist .tile-sticker")).toHaveCount(0);
    // four to a row beside the category list, 20px apart
    const tops = await page.locator("#coffee .tile").evaluateAll((els) => els.slice(0, 5).map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(new Set(tops.slice(0, 4)).size).toBe(1);
    expect(tops[4]).toBeGreaterThan(tops[0]);
    expect(await page.locator("#coffee .tiles").evaluate((el) => getComputedStyle(el).columnGap)).toBe("20px");
    // the picture: square, rounded 14px, about 200px
    const img = page.locator('[data-item="coffee--cappuccino"] .tile-img');
    const box = (await img.boundingBox())!;
    expect(Math.abs(box.width - box.height)).toBeLessThan(1);
    expect(box.width).toBeGreaterThan(180);
    expect(await img.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe("14px");
    await expect(img.locator("img")).toHaveAttribute("src", /niche-cappuccino/);
    // every card: name and price on one line, one line of description, a 40px round +
    for (const tile of await tiles.all()) {
      await expect(tile.locator(".tile-open")).not.toBeEmpty();
      await expect(tile.locator(".tile-price")).toHaveText(/^\$\d+\.\d{2}$/);
      await expect(tile.locator(".tile-desc")).not.toBeEmpty();
    }
    const first = tiles.first();
    const [name, price] = [(await first.locator(".tile-open").boundingBox())!, (await first.locator(".tile-price").boundingBox())!];
    expect(Math.abs(name.y + name.height / 2 - (price.y + price.height / 2))).toBeLessThan(6);
    expect(await first.locator(".tile-desc").evaluate((el) => [getComputedStyle(el).whiteSpace, getComputedStyle(el).textOverflow])).toEqual(["nowrap", "ellipsis"]);
    const add = first.locator(".tile-add");
    // a 40px circle inside a 44px touch target
    expect(await add.evaluate((el) => [el.getBoundingClientRect().width, getComputedStyle(el, "::before").inset, getComputedStyle(el, "::before").borderTopLeftRadius])).toEqual([44, "2px", "50%"]);
    await expect(add).toHaveAttribute("aria-label", /^Add .+ to your order$/);
    // no photo: the name in the display font on burgundy, a small category label
    const flat = page.locator('[data-item="coffee--flat-white"] .tile-type');
    // a light card, the name in burgundy (no dark-on-dark)
    expect(await page.locator('[data-item="coffee--flat-white"] .tile-img').evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/linear-gradient/);
    expect(await flat.locator(".tile-type-name").evaluate((el) => getComputedStyle(el).color)).toBe("rgb(91, 18, 32)");
    expect(await page.locator('[data-item="coffee--flat-white"]').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(255, 253, 249)");
    // the spotlight on every card: a soft cone over the dish (or the name), brighter on hover
    await expect(page.locator(".mlist .tile-cone")).toHaveCount(30);
    await expect(flat.locator(".tile-type-name")).toHaveText("Flat White");
    expect(await flat.locator(".tile-type-name").evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/cormorant/i);
    await expect(flat.locator(".tile-type-cat")).toHaveText(/coffee/i);
    // hover: the photo scales by 4% and the warm glow comes up
    const scale = () => img.locator("img").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
    const rest = await scale();
    const glow = () => img.evaluate((el) => Number(getComputedStyle(el, "::after").opacity));
    expect(await glow()).toBe(0);
    await img.hover();
    await expect.poll(async () => (await scale()) / rest).toBeCloseTo(1.04, 2);
    await expect.poll(glow).toBe(1);
    // nothing says "photo coming soon", and no auto badges
    await expect(page.locator(".mapp")).not.toContainText(/coming soon|new|popular/i);
  });

  test("a click zooms the photo into the drawer (FLIP)", async ({ page }) => {
    await page.goto("/menu/");
    await ready(page);
    const tile = page.locator('[data-item="coffee--cappuccino"] .tile-img');
    await tile.scrollIntoViewIfNeeded();
    const from = (await tile.boundingBox())!;
    await page.getByTestId("open-coffee--cappuccino").click();
    const arch = page.getByTestId("item-sheet").locator(".isheet-photo");
    // it starts where the tile was, scaled to it, then settles
    const start = await arch.evaluate((el) => el.style.transform);
    expect(start === "none" || start.startsWith("translate")).toBe(true);
    await expect.poll(() => arch.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    const to = (await arch.boundingBox())!;
    expect(to.width).toBeGreaterThan(from.width * 0.9);
  });

  test("search and sort, mirrored in the URL", async ({ page }) => {
    await page.goto("/menu/");
    await ready(page);
    await page.getByTestId("menu-search").fill("focaccia");
    await expect(page.getByTestId("menu-flat").locator(".tile")).toHaveCount(2);
    await expect(page.getByTestId("menu-count")).toHaveText("2 results");
    await expect(page).toHaveURL(/q=focaccia/);
    await expect(page.locator(".tile-hit").first()).toHaveText(/focaccia/i);
    await page.getByTestId("menu-search").fill("zzz");
    await expect(page.getByTestId("menu-empty")).toContainText("Nothing on the menu matches");
    await page.getByTestId("clear-search").click();
    await expect(page.locator(".mgroup")).toHaveCount(5);

    await page.getByTestId("menu-sort").click();
    await page.getByTestId("sort-price-asc").click();
    await expect(page.getByTestId("menu-sort")).toContainText("Price ↑");
    const prices = await page.getByTestId("menu-flat").locator(".tile").evaluateAll((els) => els.map((el) => Number((el as HTMLElement).dataset.price)));
    expect(prices).toHaveLength(30);
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
    await expect(page).toHaveURL(/sort=price-asc/);
    // with a flat list a tab filters instead of scrolling
    await page.getByTestId("tab-acai").click();
    await expect(page.getByTestId("menu-flat").locator(".tile")).toHaveCount(3);
    await page.goto("/menu/?q=spritz&sort=price-desc");
    await ready(page);
    await expect(page.getByTestId("menu-flat").locator(".tile-open")).toHaveText(["Aperol Spritz", "Limoncello Spritz"]);
  });

  test("the item drawer: quantity, Add to order, Esc, and a deep link", async ({ page }) => {
    await page.goto("/menu/");
    await ready(page);
    await page.getByTestId("open-brunch--eggs-on-toast").click();
    const sheet = page.getByTestId("item-sheet");
    await expect(sheet).toBeVisible();
    await expect(page).toHaveURL(/item=brunch--eggs-on-toast/);
    await expect(sheet.locator("h2")).toHaveText("Eggs on Toast");
    await expect(sheet.locator(".isheet-photo img")).toHaveAttribute("src", /niche-eggs-on-toast-tile/);
    await page.getByTestId("item-qty-plus").click();
    await expect(page.getByTestId("item-add")).toHaveText("Add to order · $38.00");
    await page.getByTestId("item-add").click();
    await expect(sheet).toBeHidden();
    await expect(page.getByTestId("cart-count")).toHaveText("2");
    // an item without a photo shows its typographic niche in the drawer
    await page.getByTestId("open-deli--cannoli").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.getByTestId("open-deli--cannoli").click();
    await expect(sheet.locator(".nt-type-name")).toHaveText("Cannoli");
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await page.goto("/menu/?item=bar--aperol-spritz");
    await expect(page.getByTestId("item-sheet").locator("h2")).toHaveText("Aperol Spritz");
  });

  test("Hosting something? goes to functions; the page ends on the demo note", async ({ page }) => {
    await page.goto("/menu/");
    const host = page.getByTestId("menu-functions");
    await expect(host).toContainText("Hosting something?");
    await expect(host).toContainText("Functions & catering");
    await expect(host).toHaveAttribute("href", "/book/?type=function");
    await expect(page.locator(".mnote")).toContainText("Sample menu — our full menu is coming soon.");
    // it opens from a line as it scrolls in, the title letters rise, then the arrow
    await expect(host).toHaveAttribute("data-in", "wait");
    await host.scrollIntoViewIfNeeded();
    await expect(host).toHaveAttribute("data-in", "go");
    await expect(host).toHaveCSS("animation-name", "mh-open");
    await expect(host.locator(".mh-ch").first()).toHaveCSS("animation-name", "mh-rise");
    // hover: the marquee runs, three of the crew peek up (one a spritz)
    await page.waitForTimeout(1300);
    await host.hover();
    await expect(host.locator(".mh-track")).toHaveCSS("animation-name", "mh-marquee");
    await expect.poll(() => host.locator(".mh-marquee").evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    await expect(host.locator(".mh-cup")).toHaveCount(3);
    await expect(host.locator(".mh-cup img").nth(1)).toHaveAttribute("src", /crew-spritz/);
    // click: the panel grows over the screen, then on to the booking
    await host.click();
    await expect(page.locator(".mh-cover")).toHaveCount(1);
    await expect(page).toHaveURL(/\/book\/\?type=function$/);
  });

  test("phones: two cards a row, 12px apart, no spotlight; the drawer is a bottom sheet", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto("/menu/");
    await ready(page);
    const latte = page.locator('[data-item="coffee--iced-latte"]');
    await latte.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await expect(latte).not.toHaveAttribute("data-spot", "");
    expect(await page.locator("#coffee .tiles").evaluate((el) => getComputedStyle(el).columnGap)).toBe("12px");
    await page.evaluate(() => window.scrollTo(0, 0));
    const boxes = await page.locator("#coffee .tile").evaluateAll((els) => els.slice(0, 3).map((el) => el.getBoundingClientRect().toJSON()));
    expect(boxes[0].top).toBe(boxes[1].top);
    expect(boxes[2].top).toBeGreaterThan(boxes[0].top);
    await page.getByTestId("open-coffee--espresso").click();
    // once it has slid up it sits against the bottom edge, full width
    await expect.poll(async () => Math.round(((await page.locator(".isheet-panel").boundingBox())!.y + (await page.locator(".isheet-panel").boundingBox())!.height))).toBe(812);
    expect(Math.round((await page.locator(".isheet-panel").boundingBox())!.width)).toBe(375);
    await context.close();
  });
});

test.describe("cart", () => {
  test("add, change quantities, total in whole cents, remove; the cart says no payment is taken", async ({ page }) => {
    await page.goto("/menu/");
    await ready(page);
    await page.locator('[data-add="coffee--cappuccino"]').click();
    await page.locator('[data-add="coffee--cappuccino"]').click();
    await page.locator('[data-add="deli--mortadella-focaccia"]').click();
    await expect(page.getByTestId("cart-count")).toHaveText("3");
    await expect(page.getByTestId("cart-fab")).toContainText("3 items");
    // the top bar slid away while scrolling down; it is back at the top
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByTestId("cart-button").click();
    const drawer = page.getByTestId("cart-drawer");
    await expect(drawer).toBeVisible();
    await expect(page.getByTestId("cart-demo-note")).toHaveText("Demo — no payment is taken");
    await expect(page.getByTestId("cart-total")).toHaveText("$28.00");
    await page.getByTestId("qty-plus-deli--mortadella-focaccia").click();
    await expect(page.getByTestId("cart-total")).toHaveText("$45.00");
    await page.getByTestId("qty-minus-coffee--cappuccino").click();
    await expect(page.getByTestId("qty-coffee--cappuccino")).toHaveText("1");
    await page.getByTestId("remove-coffee--cappuccino").click();
    await expect(page.getByTestId("cart-line-coffee--cappuccino")).toHaveCount(0);
    await expect(page.getByTestId("cart-total")).toHaveText("$34.00");
    // an ivory slide-over with a gold hairline
    expect(await page.locator(".drawer-panel").evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el).borderLeftColor])).toEqual(["rgb(246, 240, 230)", "rgb(176, 141, 87)"]);
    // it survives a reload (this browser only)
    await page.reload();
    await expect(page.getByTestId("cart-count")).toHaveText("2");
    await page.getByTestId("cart-button").click();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
  });

  test("a demo order clears the cart and adds one stamp to the Society card", async ({ page }) => {
    await page.goto("/menu/");
    await ready(page);
    await page.locator('[data-add="coffee--flat-white"]').click();
    await page.getByTestId("cart-fab").click();
    await page.getByTestId("place-order").click();
    await expect(page.getByTestId("order-placed")).toContainText("your Society card now has 1 of 8");
    await expect(page.getByTestId("order-placed")).toContainText("nothing was charged");
    await page.getByTestId("order-placed").getByRole("link", { name: "See your card" }).click();
    await expect(page).toHaveURL(/\/society\/$/);
    await expect(page.getByTestId("stamps")).toHaveAttribute("data-stamps", "1");
    await expect(page.getByTestId("stamp-1")).toBeVisible();
  });
});
