import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

import { createSurvey, emailLink, register } from "./helpers";

test("public pages work without an account; private ones ask for sign-in", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  for (const path of ["/", "/features", "/about", "/privacy", "/terms"]) {
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  expect(errors).toEqual([]);
  await page.goto("/surveys?status=draft");
  await expect(page).toHaveURL(/\/login\?next=%2Fsurveys/);
  await page.goto("/s/0123456789abcdef");
  await expect(page.getByRole("heading", { name: "This survey isn't available" })).toBeVisible();
});

test("sign-up validates, then sign-out, sign-in and password reset work", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
  await expect(page.getByText("Accept the terms to create an account.")).toBeVisible();
  await page.getByRole("button", { name: "Show password" }).first().click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");

  const email = await register(page);
  await page.goto("/login");
  await expect(page).toHaveURL(/dashboard/);
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.waitForURL(/login/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/login/);

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("wrong-password-1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("don't match an account")).toBeVisible();

  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.goto(await emailLink(page, email));
  await page.getByLabel("New password", { exact: true }).fill("another-horse-2");
  await page.getByLabel("Confirm new password").fill("another-horse-2");
  await page.getByRole("button", { name: "Change password" }).click();
  await page.waitForURL(/dashboard/);

  await page.goto("/auth/confirm?token_hash=used&type=email");
  await expect(page.getByRole("heading", { name: "This link no longer works" })).toBeVisible();
});

test("build, publish, answer, analyze and export", async ({ page, browser }) => {
  await register(page);
  const id = await createSurvey(page, "Blank survey", "Coffee habits");

  // Publishing is blocked until the survey is complete.
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Add at least one question.")).toBeVisible();

  const add = async (type: string, title: string) => {
    await page.getByRole("button", { name: "Add question" }).click();
    await page.getByRole("menuitem", { name: type }).click();
    await page.getByLabel("Question", { exact: true }).fill(title);
  };
  await add("Short text", "Your name");
  await page.getByLabel("Required").click();
  await add("Single choice", "Favorite drink");
  await page.getByLabel("Option 1", { exact: true }).fill("Espresso");
  await page.getByLabel("Option 2", { exact: true }).fill("Tea");
  await add("Star rating", "Rate our cafe");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  // Reorder from the keyboard: move the third question up one place.
  await page.getByRole("button", { name: "Move question 3" }).focus();
  await page.keyboard.press("Space");
  await page.waitForTimeout(300);
  await page.keyboard.press("ArrowUp");
  await page.waitForTimeout(300);
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: /^2\. Rate our cafe/ })).toBeVisible();
  // And by mouse, down and back again.
  const drag = async (from: number, to: number) => {
    const start = (await page.getByRole("button", { name: `Move question ${from}` }).boundingBox())!;
    const end = (await page.getByRole("button", { name: `Move question ${to}` }).boundingBox())!;
    await page.mouse.move(start.x + 10, start.y + 10);
    await page.mouse.down();
    await page.mouse.move(end.x + 10, end.y + 10, { steps: 12 });
    await page.mouse.up();
  };
  await drag(1, 2);
  await expect(page.getByRole("button", { name: /^1\. Rate our cafe/ })).toBeVisible();
  await drag(2, 1);
  await expect(page.getByRole("button", { name: /^2\. Rate our cafe/ })).toBeVisible();
  // Leaving straight away must not lose the change.
  await page.getByRole("navigation", { name: "Survey" }).getByRole("link", { name: "Preview" }).click();
  await expect(page.getByRole("group", { name: /^2\.\s*Rate our cafe/ })).toBeVisible();

  await page.goBack();
  await expect(page.getByRole("button", { name: /^2\. Rate our cafe/ })).toBeVisible();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.waitForURL(/share/);
  const link = await page.getByLabel("Survey link").inputValue();

  // Someone with no account answers.
  const guest = await (await browser.newContext()).newPage();
  await guest.goto(link);
  await guest.getByRole("button", { name: "Submit" }).click();
  await expect(guest.getByText("This question needs an answer.")).toBeVisible();
  await guest.getByLabel("Your name").fill("=HYPERLINK(1)");
  await guest.getByText("Espresso").click();
  await guest.getByRole("radio", { name: "4 stars" }).check({ force: true });
  await guest.getByRole("button", { name: "Submit" }).click();
  await expect(guest.getByRole("heading", { name: "Thank you!" })).toBeVisible();

  await page.goto(`/surveys/${id}/responses`);
  await expect(page.getByRole("heading", { name: "1 response" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Espresso" })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Export CSV" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("coffee-habits-responses.csv");
  const csv = await readFile(await file.path(), "utf8");
  expect(csv).toContain("Your name,Rate our cafe,Favorite drink");
  expect(csv).toContain("'=HYPERLINK(1),4,Espresso");

  await page.goto(`/surveys/${id}/analytics`);
  await expect(page.getByRole("row", { name: /Espresso 1 \(100%\)/ })).toBeVisible();

  // Another account can't open it or export it.
  const other = await (await browser.newContext()).newPage();
  await register(other);
  await other.goto(`/surveys/${id}/analytics`);
  await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();
  expect(await (await other.request.get(`/surveys/${id}/export`)).text()).not.toContain("Espresso");

  // A live survey changes only on an explicit save.
  await page.goto(`/surveys/${id}/edit`);
  await page.getByLabel("Survey title").fill("Coffee habits 2");
  await page.waitForTimeout(1800);
  await guest.goto(link);
  await expect(guest.getByRole("heading", { name: "Coffee habits", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await guest.reload();
  await expect(guest.getByRole("heading", { name: "Coffee habits 2" })).toBeVisible();

  await page.goto(`/surveys/${id}/share`);
  await page.getByRole("button", { name: "Unpublish" }).click();
  await expect(page.getByRole("heading", { name: "Publish to get a link" })).toBeVisible();
  await guest.reload();
  await expect(guest.getByRole("heading", { name: "This survey isn't available" })).toBeVisible();
});

test("duplicate, search, filter, delete and conflicting edits", async ({ page, context }) => {
  await register(page);
  const id = await createSurvey(page, "Event feedback", "Summer fair");

  // The same draft open in two tabs: the older one must not overwrite the newer.
  const second = await context.newPage();
  await second.goto(`/surveys/${id}/edit`);
  await page.getByLabel("Survey description").fill("First tab");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await second.getByLabel("Survey description").fill("Second tab");
  await expect(second.getByText("changed in another tab")).toBeVisible();
  await second.close({ runBeforeUnload: false });

  await page.goto("/surveys");
  await page.getByRole("button", { name: "Actions for Summer fair" }).click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await expect(page.getByRole("link", { name: "Summer fair (copy)" })).toBeVisible();
  await page.getByRole("searchbox").fill("copy");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: /^Summer fair/ })).toHaveCount(1);
  await page.getByRole("button", { name: "Actions for Summer fair (copy)" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete survey" }).click();
  await expect(page.getByText("No surveys match")).toBeVisible();
  await page.getByRole("link", { name: "Published" }).click();
  await expect(page.getByText("No surveys match")).toBeVisible();
});

test("nothing scrolls sideways on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await register(page);
  const id = await createSurvey(page, "Customer feedback", "Phone check");
  await expect(page.getByLabel("Survey title")).toBeVisible();
  await page.getByLabel("Survey title").fill("A rather long survey title that has to wrap on a small screen");
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.waitForURL(/share/);
  const guest = await page.context().newPage();
  await guest.goto(await page.getByLabel("Survey link").inputValue());
  await guest.getByRole("radio", { name: "4 stars" }).check({ force: true });
  await guest.getByRole("button", { name: "Submit" }).click();
  await expect(guest.getByRole("heading", { name: "Thank you!" })).toBeVisible();

  const base = `/surveys/${id}`;
  for (const path of ["/", "/features", "/dashboard", "/surveys", "/settings", ...["edit", "preview", "share", "responses", "analytics"].map((tab) => `${base}/${tab}`)]) {
    await page.goto(path);
    // Measure the page itself, not its loading placeholder.
    await expect(page.locator("main").first()).toBeVisible();
    await expect(page.getByRole("status", { name: "Loading" })).toHaveCount(0);
    // Anything past the right edge counts, unless it sits in an area meant to scroll or truncate.
    const cut = await page.evaluate(() => [...document.querySelectorAll("main *")].filter((element) => {
      if (element.getBoundingClientRect().right <= window.innerWidth + 1) return false;
      for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
        if (getComputedStyle(parent).overflowX !== "visible") return false;
      }
      return true;
    }).map((element) => element.outerHTML.slice(0, 120)));
    expect(cut, path).toEqual([]);
  }
});
