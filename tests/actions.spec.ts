import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-test-run": crypto.randomUUID() });
  await page.goto("/");
  await expect(page.getByText("0 of 850 topics")).toBeVisible();
});

test("dashboard actions edit, cancel, delete, persist and restore a task", async ({
  page,
}) => {
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const task = page.locator(".task").filter({ hasText: "CIA triad" });
  await task
    .getByRole("button", { name: "Edit CIA triad", exact: true })
    .click();
  await page.getByLabel("Title", { exact: true }).fill("Review the CIA triad");
  await btn("Save changes").click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await btn("Delete Review the CIA triad").click();
  await btn("Cancel").click();
  await btn("Delete Review the CIA triad").click();
  await btn("Move to trash").click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("0 of 850 topics")).toBeVisible();
  await expect(btn("Delete Review the CIA triad")).toHaveCount(0);
  await page.locator("nav").getByTitle("Data Management").click();
  await btn("Restore Review the CIA triad").click();
  await expect(btn("Restore Review the CIA triad")).toHaveCount(0);
  await page.locator("nav").getByTitle("Overview").click();
  await expect(btn("Edit Review the CIA triad")).toBeVisible();
});

test("tree and mobile list actions use the same editor and confirmation", async ({
  page,
}) => {
  const nav = (name: string) => page.locator("nav").getByTitle(name).click();
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await nav("Knowledge Tree");
  await expect(
    page.getByRole("heading", { name: "Knowledge Tree" }),
  ).toBeVisible();
  await btn("Edit Cybersecurity Fundamentals").click();
  await page.getByLabel("Title", { exact: true }).fill("Security basics");
  await btn("Save changes").click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await btn("Delete Security basics").click();
  await expect(page.getByText("Review affected items")).toBeVisible();
  await btn("Move to trash").click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await expect(btn("Edit Security basics")).toHaveCount(0);
  await nav("Data Management");
  await btn("Restore Security basics").click();
  await expect(btn("Restore Security basics")).toHaveCount(0);
  await nav("Knowledge Tree");
  await expect(btn("Edit Security basics")).toBeVisible();
  await nav("Learning Resources");
  await expect(
    page.getByRole("heading", { name: "Learning Resources" }),
  ).toBeVisible();
  await btn("Table").click();
  await expect(page.locator("table .edit-record").first()).toBeVisible();
  await btn("List").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await btn("Edit TryHackMe").click();
  await page.getByLabel("Title", { exact: true }).fill("Mobile test resource");
  await btn("Save changes").click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await btn("Delete Mobile test resource").click();
  await btn("Move to trash").click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await expect(btn("Edit Mobile test resource")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("record controls across management pages and in the editor", async ({
  page,
}) => {
  const nav = (name: string) => page.locator("nav").getByTitle(name).click();
  for (const name of [
    "Today's Tasks",
    "Study Planner",
    "Practical Labs",
    "Assessments",
    "Projects & Portfolio",
    "Certifications",
    "Interview Preparation",
    "Skills Matrix",
    "Learning Calendar",
  ]) {
    await nav(name);
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await expect(page.locator("main .edit-record").first(), name).toBeVisible();
    await expect(
      page.locator("main .delete-record").first(),
      name,
    ).toBeVisible();
  }
  await nav("Practical Labs");
  await page.locator("main .edit-record").first().click();
  await page
    .locator("dialog")
    .getByRole("button", { name: "Delete", exact: true })
    .click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByLabel("Title", { exact: true })).toBeVisible();
  await page
    .locator("dialog")
    .getByRole("button", { name: "Delete", exact: true })
    .click();
  await page.getByRole("button", { name: "Move to trash" }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await expect(page.locator("main .edit-record")).toHaveCount(3);
});
