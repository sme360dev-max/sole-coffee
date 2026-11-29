/**
 * QA captures (v2):  node scripts/qa-capture.mjs [baseUrl] [outDir]
 *
 * Into qa/v2/:
 *   pages/<page>-<w>.png          every page, first screen and full page, at 390×844 and 1440×900
 *                                 (home also at 768×1024 and 1920×1080)
 *   home/intro-<n>-<t>s.png       the intro at 6 moments of the Lounge sequence (bean, tear, halves part,
 *                                 the cup rises between the bean halves, the halves leave, the hero), + a sheet
 *   home/hero-*.png, moment-*.png, signature-*.png, poster-*.png   the sections at desktop and phone
 *   states/*.png                  the menu drawer (FLIP), the book fold + seal, a Society stamp landing,
 *                                 login error and success, the welcome card on sign-up
 *   checks.json                   the automated checks: no text over busy image areas (label contrast boxes),
 *                                 nothing under the phone nav, the cup still framed like the 3D cup,
 *                                 no gaps at the tear seams
 *
 * Serve the static export first:  npx serve out -l 4320
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:4320";
const out = path.resolve(process.argv[3] ?? "qa/v2");
await rm(out, { recursive: true, force: true });
for (const dir of ["pages", "home", "states"]) await mkdir(path.join(out, dir), { recursive: true });

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const checks = {};

async function open(w, h, url, { intro = false, reduced = false } = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 768, hasTouch: w < 768, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await context.newPage();
  if (!intro) await page.addInitScript(() => sessionStorage.setItem("sole.intro", "1"));
  await page.goto(base + url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  return { context, page };
}
const shot = (page, file, opts = {}) => page.screenshot({ path: path.join(out, file), ...opts });
const scrollTo = async (page, y) => {
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await page.waitForTimeout(900);
};

/* ── every page ── */
const pages = [
  ["home", "/"],
  ["menu", "/menu/"],
  ["book", "/book/"],
  ["society", "/society/"],
  ["login", "/login/"],
  ["signup", "/signup/"],
  ["about", "/about/"],
  ["visit", "/visit/"],
  ["account", "/account/"],
];
for (const [name, url] of pages) {
  const sizes = name === "home" ? [[390, 844], [768, 1024], [1440, 900], [1920, 1080]] : [[390, 844], [1440, 900]];
  for (const [w, h] of sizes) {
    const { context, page } = await open(w, h, url);
    await page.waitForTimeout(1200);
    await shot(page, `pages/${name}-${w}.png`);
    // full page with motion settled (reduced motion lays the pinned sections out flat)
    await context.close();
    const flat = await open(w, h, url, { reduced: true });
    await flat.page.waitForTimeout(600);
    await shot(flat.page, `pages/${name}-${w}-full.png`, { fullPage: true });
    await flat.context.close();
  }
}

/* ── home: the intro, six frames ── */
const introFrames = [0.3, 1.0, 1.45, 1.95, 2.55, 3.2];
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const { context, page } = await open(w, h, "/", { intro: true });
  const files = [];
  for (const [i, t] of introFrames.entries()) {
    await page.evaluate(async (time) => {
      document.documentElement.dataset.intro = "play";
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      for (const a of document.getAnimations()) {
        if (!(a.timeline instanceof DocumentTimeline)) continue; // the scroll-driven lift on phones
        a.pause();
        a.currentTime = time * 1000;
      }
    }, t);
    await page.waitForTimeout(250);
    const file = `home/intro-${w}-${i + 1}-${t}s.png`;
    await shot(page, file);
    files.push(path.join(out, file));
  }
  const cols = 3;
  const tw = w >= 1000 ? 720 : 300;
  const th = Math.round((tw / w) * h);
  const tiles = await Promise.all(files.map((f) => sharp(f).resize(tw).toBuffer()));
  await sharp({ create: { width: tw * cols, height: th * 2, channels: 3, background: "#000" } })
    .composite(tiles.map((input, i) => ({ input, left: (i % cols) * tw, top: Math.floor(i / cols) * th })))
    .jpeg({ quality: 82 })
    .toFile(path.join(out, `home/intro-${w}-sheet.jpg`));
  await context.close();
}

/* ── home: hero, moments, signatures, poster ── */
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const { context, page } = await open(w, h, "/");
  if (w > 1000) await page.mouse.move(720, 450);
  await page.waitForTimeout(w > 1000 ? 4000 : 1200);
  await shot(page, `home/hero-${w}.png`);
  const journey = await page.getByTestId("journey").evaluate((el) => ({ top: el.getBoundingClientRect().top + window.scrollY, span: el.offsetHeight - window.innerHeight, h: el.offsetHeight }));
  if (w > 1000) {
    for (const [i, at] of [0, 0.5, 1, 1.5, 2, 2.5, 3].entries()) {
      await scrollTo(page, journey.top + (journey.span / 3) * at);
      await shot(page, `home/moment-${w}-${i}-${at}.png`);
    }
  } else {
    for (const [i, key] of ["coffee", "brunch", "deli", "bar"].entries()) {
      await page.getByTestId(`moment-${key}`).scrollIntoViewIfNeeded();
      await page.waitForTimeout(2200);
      await shot(page, `home/moment-${w}-${i}-${key}.png`);
    }
  }
  const sigs = await page.getByTestId("signatures").evaluate((el) => ({ top: el.getBoundingClientRect().top + window.scrollY, span: el.offsetHeight - window.innerHeight }));
  if (w > 1000) {
    for (const [i, at] of [0.1, 0.5, 0.9].entries()) {
      await scrollTo(page, sigs.top + sigs.span * at);
      await page.waitForTimeout(600);
      await shot(page, `home/signature-${w}-${i + 1}.png`);
    }
  } else {
    await page.locator(".sigs-row").scrollIntoViewIfNeeded();
    for (let i = 0; i < 3; i++) {
      await page.locator(".sigs-row").evaluate((el, n) => el.scrollTo({ left: n * el.clientWidth * 0.9, behavior: "instant" }), i);
      await page.waitForTimeout(500);
      await shot(page, `home/signature-${w}-${i + 1}.png`);
    }
  }
  await page.getByTestId("home-niches").scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await shot(page, `home/niches-${w}.png`);
  await page.locator(".poster").scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await shot(page, `home/poster-${w}.png`);

  /* checks */
  const c = (checks[`home-${w}`] = {});
  // nothing under the phone nav: the hero's first content starts below it
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(900);
  c.navClear = await page.evaluate(() => {
    const nav = document.querySelector(".nav").getBoundingClientRect().bottom;
    // the cup's own pixels start below the box top (transparent margin): compare the lid, ~8% down the box
    const box = document.querySelector(".hero-stage").getBoundingClientRect();
    const lid = innerWidth < 1024 ? box.top : document.querySelector(".nav").getBoundingClientRect().bottom;
    const kicker = document.querySelector(".hero-kicker").getBoundingClientRect().top;
    return { navBottom: nav, lidTop: Math.round(lid), kickerTop: Math.round(kicker), ok: lid >= nav && kicker >= nav };
  });
  // the moment labels sit on the shaded corner, not on busy image areas: measure the photo behind each label
  c.labels = [];
  await context.close();
}

/* labels over images: render each label's box with the label hidden and measure the variance behind it */
{
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const { context, page } = await open(w, h, "/", { reduced: true });
    const results = [];
    for (const key of ["coffee", "brunch", "deli", "bar"]) {
      const article = page.getByTestId(`moment-${key}`);
      await article.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      const label = article.locator(".moment-label");
      const box = await label.boundingBox();
      await label.evaluate((el) => (el.style.visibility = "hidden"));
      const buf = await page.screenshot({ clip: box });
      await label.evaluate((el) => (el.style.visibility = ""));
      const { channels } = await sharp(buf).stats();
      const mean = channels.slice(0, 3).reduce((a, ch) => a + ch.mean, 0) / 3;
      const sd = channels.slice(0, 3).reduce((a, ch) => a + ch.stdev, 0) / 3;
      // ivory text needs a darkish, calm background
      results.push({ key, mean: Math.round(mean), stdev: Math.round(sd), ok: mean < 120 && sd < 45 });
    }
    checks[`labels-${w}`] = results;
    await context.close();
  }
}

/* the cup still and the 3D cup: the same framing */
{
  const { context, page } = await open(1440, 900, "/");
  const box = page.getByTestId("hero-cups");
  await page.addStyleTag({ content: ".bean, .shard, .hero-copy, .nav { visibility: hidden !important; }" });
  await page.waitForTimeout(200);
  const still = await box.screenshot({ path: path.join(out, "home/cup-still.png") });
  // the 3D cup loads on the first move; the pointer in the middle leaves it untilted
  await page.mouse.move(720, 450);
  await page.waitForSelector(".hero-stage[data-live]", { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(800);
  // pause the idle turn at its start pose: compare the silhouettes (alpha of the cup against the ivory)
  const live = await box.screenshot({ path: path.join(out, "home/cup-live.png") });
  const mask = async (b) => {
    const { data, info } = await sharp(b).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let minX = info.width, maxX = 0, minY = info.height, maxY = 0;
    for (let y = 0; y < info.height; y++)
      for (let x = 0; x < info.width; x++) {
        const i = (y * info.width + x) * 3;
        if (data[i] < 200 || data[i + 1] < 190) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    return { minX, maxX, minY, maxY };
  };
  const a = await mask(still);
  const b = await mask(live);
  checks.cupFraming = { still: a, live: b, ok: Math.abs(a.minX - b.minX) <= 24 && Math.abs(a.maxY - b.maxY) <= 24 };
  await context.close();
}

/* tear seams: in the middle of a tear, nothing white shows between a photo's half and its lip */
{
  const { context, page } = await open(1440, 900, "/");
  const j = await page.getByTestId("journey").evaluate((el) => ({ top: el.getBoundingClientRect().top + window.scrollY, span: el.offsetHeight - window.innerHeight }));
  await scrollTo(page, j.top + (j.span / 3) * 0.12);
  const file = path.join(out, "home/seam-closed.png");
  await page.screenshot({ path: file });
  // at the very start of the tear the two halves still meet: compare the seam band with the whole, untorn photo
  await page.addStyleTag({ content: "[data-testid=moment-coffee] .moment-half, [data-testid=moment-coffee] .moment-lip { display: none !important; } [data-testid=moment-coffee] .moment-full { display: block !important; clip-path: none !important; }" });
  await page.waitForTimeout(300);
  const whole = path.join(out, "home/seam-whole.png");
  await page.screenshot({ path: whole });
  const a = await sharp(file).removeAlpha().extract({ left: 560, top: 0, width: 320, height: 900 }).raw().toBuffer();
  const b = await sharp(whole).removeAlpha().extract({ left: 560, top: 0, width: 320, height: 900 }).raw().toBuffer();
  let bright = 0;
  for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) bright++;
  checks.seamClosed = { differingPixels: bright, ok: bright < 300 };
  await context.close();
}

/* ── key states on the other pages ── */
{
  // the menu drawer, mid-FLIP and settled
  const { context, page } = await open(1440, 900, "/menu/");
  await page.locator('[data-testid="menu-explorer"][data-ready]').waitFor();
  await page.getByTestId("open-coffee--cappuccino").scrollIntoViewIfNeeded();
  await page.getByTestId("open-coffee--cappuccino").click();
  await page.waitForTimeout(160);
  await shot(page, "states/menu-drawer-flip.png");
  await page.waitForTimeout(800);
  await shot(page, "states/menu-drawer.png");
  await page.keyboard.press("Escape");
  await page.locator('[data-item="coffee--flat-white"] .tile-open').hover();
  await page.waitForTimeout(350);
  await shot(page, "states/menu-niche-hover.png");
  await context.close();
}
for (const w of [1440, 390]) {
  // book: fill, fold, seal
  const { context, page } = await open(w, w > 1000 ? 900 : 844, "/book/");
  await page.getByTestId("token-name").fill("Ada Lovell");
  await page.getByTestId("token-date").click();
  await page.getByTestId("day-chips").locator("button:not([disabled])").nth(1).click();
  // choosing a day opens the times
  await page.locator("[data-slot]:not([disabled])").first().click();
  await page.getByLabel("Phone").fill("0400 000 000");
  await shot(page, `states/book-filled-${w}.png`);
  await page.getByTestId("booking-submit").click();
  await page.waitForTimeout(300);
  await shot(page, `states/book-fold-${w}.png`);
  await page.waitForTimeout(500);
  await shot(page, `states/book-seal-${w}.png`);
  await page.waitForTimeout(900);
  await shot(page, `states/book-sealed-${w}.png`);
  await context.close();
}
{
  const { context, page } = await open(1440, 900, "/society/");
  await page.getByTestId("add-stamp").click();
  await page.waitForTimeout(180);
  await shot(page, "states/society-stamp-press.png");
  await page.waitForTimeout(700);
  await page.getByTestId("add-stamp").click();
  await page.waitForTimeout(900);
  await page.mouse.move(560, 420);
  await page.waitForTimeout(700);
  await shot(page, "states/society-stamps-tilt.png");
  await page.getByTestId("load-seven").click();
  await page.getByTestId("add-stamp").click();
  await page.waitForTimeout(1900);
  await shot(page, "states/society-ticket.png");
  await context.close();
}
for (const w of [1440, 390]) {
  const h = w > 1000 ? 900 : 844;
  const { context, page } = await open(w, h, "/login/");
  await page.locator("[data-testid=login-form][data-ready]").waitFor();
  await shot(page, `states/login-rest-${w}.png`);
  checks[`loginFits-${w}`] = await page.evaluate((vh) => {
    const arch = document.querySelector("[data-testid=login-arch]").getBoundingClientRect();
    const button = document.querySelector("[data-testid=login-submit]").getBoundingClientRect();
    return { archBottom: Math.round(arch.bottom), buttonBottom: Math.round(button.bottom), ok: button.bottom <= vh && arch.top >= 0 };
  }, h);
  await page.getByLabel("Email").fill("ada@exam");
  await page.waitForTimeout(300);
  await shot(page, `states/login-typing-${w}.png`);
  await page.getByTestId("login-submit").click();
  await page.waitForTimeout(150);
  await shot(page, `states/login-error-${w}.png`);
  await context.close();
}
{
  const { context, page } = await open(1440, 900, "/signup/");
  await page.locator("[data-testid=signup-form][data-ready]").waitFor();
  await page.getByLabel("Your name").fill("Ada Lovell");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Password").fill("demo-pass-123");
  await page.getByTestId("signup-submit").click();
  await page.locator("[data-testid=login-arch][data-state=welcome]").waitFor();
  await page.waitForTimeout(700);
  await shot(page, "states/signup-welcome-card.png");
  await page.locator("[data-testid=login-arch][data-state=success]").waitFor();
  await page.waitForTimeout(250);
  // the light running round, then (best-effort, the page is about to navigate) the walk through the arch
  await shot(page, "states/signup-led-run.png", { timeout: 8000 }).catch(() => console.log("(led-run frame skipped)"));
  await context.close();
}

await writeFile(path.join(out, "checks.json"), JSON.stringify(checks, null, 2) + "\n");
await browser.close();
console.log(JSON.stringify(checks, null, 2));
