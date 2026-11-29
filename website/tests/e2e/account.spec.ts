import { expect, test } from "@playwright/test";
import { signUp } from "./helpers";

test.describe("header + account", () => {
  test("signed out: a Sign in button next to the cart", async ({ page }) => {
    await page.goto("/menu/");
    const signin = page.getByTestId("account-signin");
    await expect(signin).toHaveText("Sign in");
    await expect(signin).toHaveAttribute("href", /\/login\/?$/);
    await expect(page.locator(".nav .nav-link")).toHaveText(["Home", "Menu", "Book", "Society", "About", "Visit"]);
    const a = (await signin.boundingBox())!;
    const cart = (await page.getByTestId("cart-button").boundingBox())!;
    expect(cart.x - (a.x + a.width)).toBeLessThan(16);
    expect(Math.abs(a.y + a.height / 2 - (cart.y + cart.height / 2))).toBeLessThan(2);
  });

  test("the account dropdown: initials, first name, keyboard, outside click, Esc, sign out", async ({ page }) => {
    await signUp(page);
    const button = page.getByTestId("account-button");
    await expect(button).toContainText("AL");
    await expect(button).toContainText("Ada");
    await expect(page.getByTestId("account-signin")).toHaveCount(0);

    await button.focus();
    await page.keyboard.press("Enter");
    const menu = page.getByTestId("account-menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem")).toHaveText(["Profile", "The ŚOLE Society", "My bookings", "Sign out"]);
    await expect(page.getByTestId("account-profile")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByTestId("account-society")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();

    await button.click();
    await expect(menu).toBeVisible();
    await page.mouse.click(5, 500);
    await expect(menu).toBeHidden();

    await button.click();
    await page.getByTestId("account-profile").click();
    await expect(page).toHaveURL(/\/account\/?$/);
    await expect(page.locator("h1")).toHaveText("Hello, Ada.");

    await page.getByTestId("account-button").click();
    await page.getByTestId("account-signout").click();
    await expect(page.getByTestId("account-signin")).toBeVisible();
    await expect(page.getByTestId("account-button")).toHaveCount(0);
  });

  test("/account edits the profile and keeps it; signed out it asks to sign in", async ({ page }) => {
    await page.goto("/account/");
    await expect(page.getByTestId("account-signed-out")).toContainText("Sign in to edit your profile");
    await signUp(page, "Mina Test", "mina@example.com");
    await page.goto("/account/");
    const form = page.getByTestId("profile-form");
    await form.getByLabel("Name").fill("Mina Rossi");
    await form.getByLabel("Phone").fill("0412 345 678");
    await form.getByLabel("Birthday").fill("1990-03-14");
    await page.getByTestId("profile-save").click();
    await expect(page.getByTestId("profile-saved")).toHaveText("Saved.");
    await expect(page.getByTestId("account-button")).toContainText("MR");
    await page.reload();
    await expect(form.getByLabel("Name")).toHaveValue("Mina Rossi");
    await expect(form.getByLabel("Phone")).toHaveValue("0412 345 678");
    await expect(form.getByLabel("Birthday")).toHaveValue("1990-03-14");
    // accounts live in this browser only, with the password stored as a digest
    const users = await page.evaluate(() => JSON.parse(localStorage.getItem("sole.users.v1") ?? "[]"));
    expect(users).toHaveLength(1);
    expect(users[0].passwordHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(users)).not.toContain("demo-pass-123");
  });
});
