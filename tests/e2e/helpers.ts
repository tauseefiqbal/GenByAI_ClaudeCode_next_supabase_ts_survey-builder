import { expect, type Page } from "@playwright/test";

const EMULATOR = "http://localhost:54399";
export const PASSWORD = "correct-horse-1";
const newEmail = () => `user-${crypto.randomUUID().slice(0, 8)}@example.com`;

export async function emailLink(page: Page, email: string) {
  const mail = await (await page.request.get(`${EMULATOR}/test/outbox?email=${email}`)).json();
  return `/auth/confirm?token_hash=${mail.token_hash}&type=${mail.type}`;
}

export async function register(page: Page, email = newEmail()) {
  await page.goto("/signup");
  await page.getByLabel("Full name").fill("Test Person");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password").fill(PASSWORD);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.goto(await emailLink(page, email));
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  return email;
}

export async function createSurvey(page: Page, template: string, title: string) {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Create survey" }).click();
  await page.getByText(template, { exact: true }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByRole("dialog").getByRole("button", { name: "Create survey" }).click();
  await page.waitForURL(/\/surveys\/[\w-]+\/edit/);
  return page.url().match(/surveys\/([\w-]+)/)![1];
}
