import { type Page, expect, test } from "@playwright/test";
import { signUp } from "./helpers";

const ready = (page: Page, mode: "login" | "signup") => page.locator(`[data-testid=${mode}-form][data-ready]`).waitFor();
const initials = (page: Page) => page.getByTestId("seal-initials");

test.describe("/login and /signup: the wax-sealed Society invitation", () => {
  test("a big envelope beside the form; the seal shows only two initials from the email, never the email or the password", async ({ page }) => {
    await page.goto("/login/");
    await ready(page, "login");
    await expect(page.locator("h1")).toHaveText("Welcome back.");
    // the cup is gone
    await expect(page.locator(".lcup, .olabel, [data-testid=order-label]")).toHaveCount(0);
    // big: about 620 × 420 at 1440, beside the form
    const env = (await page.getByTestId("envelope").boundingBox())!;
    expect(env.width).toBeGreaterThan(560);
    expect(env.width / env.height).toBeCloseTo(620 / 420, 1);
    const form = (await page.getByTestId("login-form").boundingBox())!;
    expect(form.x).toBeGreaterThan(env.x + env.width);
    await expect(page.getByTestId("invite-line")).toHaveText("The ŚOLE Society · St Clair");
    // empty: the Ś
    await expect(initials(page)).toHaveText("Ś");
    await page.getByLabel("Email").fill("luong.nguyen46@example.com");
    await expect(initials(page)).toHaveText("LN");
    expect(await initials(page).evaluate((el) => getComputedStyle(el).animationName)).toBe("inv-press");
    // one word: its first two letters
    await page.getByLabel("Email").fill("johnthinh@example.com");
    await expect(initials(page)).toHaveText("JO");
    await page.getByLabel("Email").fill("ada@example.com");
    await expect(initials(page)).toHaveText("AD");
    // the letter is out: the seal split, the flap open, "Dear ada," and the line, written as typed
    await expect(page.getByTestId("invitation")).toHaveAttribute("data-letter", "true");
    await expect(page.locator(".inv-piece")).toHaveCount(3);
    await expect(page.locator(".inv-piece--a")).toHaveCSS("animation-name", "inv-split-a");
    await expect(page.locator(".inv-flap")).toHaveCSS("animation-name", "inv-open");
    await expect(page.getByTestId("letter")).toHaveCSS("animation-name", "inv-letter-up");
    await expect(page.getByTestId("letter-line-0")).toHaveText("Dear ada,");
    await expect(page.getByTestId("letter-line-1")).toHaveText("Your table at ŚOLE is waiting.");
    expect(await page.getByTestId("letter-line-0").locator(".hand-g").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("hand-write");
    await page.getByLabel("Password").fill("secret-words-99");
    // the password: one ink star a letter
    await expect(page.getByTestId("letter-line-2")).toHaveText("Signed: ✱✱✱✱✱✱✱✱✱✱✱✱✱✱✱");
    // nothing of the email beyond those letters, nothing of the password, anywhere on the visual
    const visual = await page.getByTestId("invitation").innerText();
    expect(visual).not.toMatch(/ada@|example|secret/i);
    // the password in focus: the state is warm (the seal's glow stays off while the letter is out)
    await expect(page.getByTestId("invitation")).toHaveAttribute("data-state", "warm");
    await page.getByLabel("Email").focus();
    await expect(page.getByTestId("invitation")).toHaveAttribute("data-state", "rest");
  });

  test("Create account: You're invited, a + on the seal until there are initials; success cracks the seal, opens the flap and slides out the member card", async ({ page }) => {
    await page.goto("/signup/");
    await ready(page, "signup");
    await expect(page.locator("h1")).toHaveText("Your first stamp is on us.");
    await expect(page.getByTestId("invite-line")).toHaveText("You’re invited");
    await expect(initials(page)).toHaveText("+");
    await page.getByLabel("Your name").fill("Luong Nguyen");
    await expect(page.getByTestId("letter-line-0")).toHaveText("You’re invited, Luong.");
    await page.getByLabel("Email").fill("luong.nguyen46@example.com");
    await expect(initials(page)).toHaveText("LN");
    await page.getByLabel("Password").fill("demo-pass-123");
    await page.getByTestId("signup-submit").click();
    await expect(page.getByTestId("invitation")).toHaveAttribute("data-state", "open");
    await expect(page.locator(".inv-piece")).toHaveCount(3);
    await expect(page.locator(".inv-piece--a")).toHaveCSS("animation-name", "inv-fall-a");
    // the letter folds back in before the card comes out
    await expect(page.getByTestId("letter")).toHaveCSS("animation-name", "inv-letter-back");
    await expect(page.locator(".inv-flap")).toHaveCSS("animation-name", "inv-open");
    const card = page.getByTestId("member-card");
    await expect(card).toHaveCSS("animation-name", "inv-card");
    await expect(card).toHaveAttribute("data-tier", "member");
    await expect(card).toContainText("Welcome back, Luong");
    await expect(card).toContainText("Member");
    await expect(page).toHaveURL(/\/society\/$/, { timeout: 8000 });
    await expect(page.getByTestId("stamps")).toHaveAttribute("data-stamps", "1");
    await expect(page.getByTestId("society-holder")).toHaveText("Luong Nguyen");
  });

  test("the card follows the tier: a Gold member's card is brushed gold", async ({ page }) => {
    await signUp(page, "Nora Test", "nora.test@example.com");
    await page.evaluate(() => {
      const card = JSON.parse(localStorage.getItem("sole.society.v1") ?? "{}");
      localStorage.setItem("sole.society.v1", JSON.stringify({ ...card, visits: 20 }));
    });
    await page.getByTestId("account-button").click();
    await page.getByTestId("account-signout").click();
    await page.goto("/login/");
    await ready(page, "login");
    await page.getByLabel("Email").fill("nora.test@example.com");
    await page.getByLabel("Password").fill("demo-pass-123");
    await page.getByTestId("login-submit").click();
    const card = page.getByTestId("member-card");
    await expect(card).toHaveAttribute("data-tier", "gold");
    await expect(card).toContainText("Welcome back, Nora");
    await expect(card).toContainText("Gold");
    expect(await card.evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/repeating-linear-gradient/);
    await expect(page).toHaveURL(/\/society\/?$/, { timeout: 8000 });
  });

  test("a mistake: the envelope shakes once, with the plain message under the field", async ({ page }) => {
    await signUp(page, "Nora Test", "nora@example.com");
    await page.getByTestId("account-button").click();
    await page.getByTestId("account-signout").click();
    await page.goto("/login/");
    await ready(page, "login");
    await page.getByLabel("Email").fill("nora@example.com");
    await page.getByLabel("Password").fill("wrong-password");
    await page.getByTestId("login-submit").click();
    await expect(page.getByTestId("invitation")).toHaveAttribute("data-state", "error");
    // the envelope (and the letter in it) shakes once; the ink smudges a little
    await expect.poll(() => page.getByTestId("envelope").evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);
    expect(await page.getByTestId("letter-line-0").evaluate((el) => getComputedStyle(el).textShadow)).not.toBe("none");
    const error = page.getByTestId("error-form");
    await expect(error).toBeVisible();
    expect(await error.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
    await page.getByLabel("Password").fill("demo-pass-123");
    await page.getByTestId("login-submit").click();
    await expect(page).toHaveURL(/\/society\/?$/, { timeout: 8000 });
    await expect(page.getByTestId("account-button")).toContainText("Nora");
  });

  test("the form validates before it asks anything of the account store", async ({ page }) => {
    await page.goto("/signup/");
    await ready(page, "signup");
    await page.getByLabel("Your name").fill("Ada");
    await page.getByTestId("signup-submit").click();
    for (const field of ["email", "password"]) await expect(page.getByTestId(`error-${field}`)).toBeVisible();
    await expect(page.getByTestId("error-email")).toHaveText("Enter a valid email address.");
    await expect(page.getByTestId("invitation")).toHaveAttribute("data-state", "error");
    await expect(page.locator(".gate-fields .note")).toContainText("saved in this browser only");
    const users = await page.evaluate(() => localStorage.getItem("sole.users.v1"));
    expect(users === null || JSON.parse(users).length === 0).toBe(true);
  });

  test("larger fields: 18px text, 56px inputs, a 60px button; nothing wider than the screen at 360 and 390", async ({ page }) => {
    await page.goto("/login/");
    await ready(page, "login");
    const input = page.getByLabel("Email");
    expect(await input.evaluate((el) => [getComputedStyle(el).fontSize, getComputedStyle(el).height])).toEqual(["18px", "56px"]);
    expect(Math.round((await page.getByTestId("login-submit").boundingBox())!.height)).toBe(60);
    for (const w of [390, 360]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto("/login/");
      await ready(page, "login");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
      const env = (await page.getByTestId("envelope").boundingBox())!;
      expect(env.width).toBeGreaterThan(w * 0.88);
      expect((await page.getByTestId("login-form").boundingBox())!.y).toBeGreaterThan(env.y + env.height);
    }
  });

  test("reduced motion: no crack or slide, the card is simply out", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/signup/");
    await ready(page, "signup");
    await page.getByLabel("Your name").fill("Ada Lovell");
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByLabel("Password").fill("demo-pass-123");
    await page.getByTestId("signup-submit").click();
    await expect(page.getByTestId("member-card")).toHaveCSS("opacity", "1");
    expect(await page.getByTestId("member-card").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await expect(page.locator(".inv-piece")).toHaveCount(3);
    expect(await page.locator(".inv-piece").first().evaluate((el) => getComputedStyle(el).display)).toBe("none");
    await expect(page).toHaveURL(/\/society\/$/, { timeout: 8000 });
    await context.close();
  });

  test("?next= takes you back where you were going", async ({ page }) => {
    await page.goto("/signup/?next=/book/");
    await ready(page, "signup");
    await page.getByLabel("Your name").fill("Ada Lovell");
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByLabel("Password").fill("demo-pass-123");
    await page.getByTestId("signup-submit").click();
    await expect(page).toHaveURL(/\/book\/$/, { timeout: 8000 });
  });

  test("nothing on Book or Login looks like the sister venue: no table scene, no passport", async ({ page }) => {
    for (const route of ["/book/", "/login/", "/signup/"]) {
      await page.goto(route);
      await expect(page.locator(".tscene, .rcard, [class*=passport], .lcard")).toHaveCount(0);
      expect(await page.locator("body").innerText()).not.toMatch(/passport/i);
    }
  });
});
