import { type Page, expect } from "@playwright/test";

/** Most tests are not about the intro: mark it as already seen this session. */
export const skipIntro = (page: Page) => page.addInitScript(() => sessionStorage.setItem("sole.intro", "1"));

export const signUp = async (page: Page, name = "Ada Lovell", email = "ada@example.com") => {
  await page.goto("/signup/");
  await page.locator("[data-testid=signup-form][data-ready]").waitFor();
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("demo-pass-123");
  await page.getByTestId("signup-submit").click();
  await expect(page).toHaveURL(/\/society\/?$/, { timeout: 8000 });
};

/** Thursday 26 November 2026, 10:15am: a fixed "now" for the day and time pickers. */
export const THURSDAY_1015 = new Date(2026, 10, 26, 10, 15);
