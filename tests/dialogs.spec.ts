import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-test-run": crypto.randomUUID() });
  await page.goto("/");
  await expect(page.getByText("0 of 850 topics")).toBeVisible();
});

test("insert, validate, edit and remove a note link across reloads", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const notes = () =>
    page.locator("nav").getByTitle("Notes & Knowledge Base").click();
  const editor = page.locator(".ProseMirror");
  const card = page.locator("dialog.action-dialog");
  const address = card.getByLabel("Link address");
  await notes();
  await button("Add note").click();
  await button("Link").click();
  await expect(address).toBeFocused();
  await address.fill("http://example.org");
  await address.press("Enter");
  await expect(card.getByRole("alert")).toContainText("https://");
  await address.fill("https://example.org/guide");
  await card.getByLabel(/Display text/).fill("Study guide");
  await button("Insert link").click();
  await expect(editor.locator("a")).toHaveText("Study guide");
  await page.getByLabel("Title", { exact: true }).fill("Link test");
  await button("Save changes").click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.reload();
  await notes();
  await button("Link test").click();
  await expect(editor.locator("a")).toHaveAttribute(
    "href",
    "https://example.org/guide",
  );
  await editor.locator("a").click();
  await button("Link").click();
  await expect(address).toHaveValue("https://example.org/guide");
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(card).toBeInViewport({ ratio: 1 });
  await address.fill("https://example.org/updated");
  await button("Save link").click();
  await expect(editor.locator("a")).toHaveAttribute(
    "href",
    "https://example.org/updated",
  );
  await editor.locator("a").click();
  await button("Link").click();
  await button("Remove link").click();
  await expect(editor.locator("a")).toHaveCount(0);
  await expect(editor).toHaveText("Study guide");
  await editor.press("ControlOrMeta+a");
  await button("Link").click();
  await expect(card.getByLabel(/Display text/)).toHaveValue("Study guide");
  await address.press("Escape");
  await expect(card).toHaveCount(0);
  await expect(editor).toHaveText("Study guide");
});

test("cancel keeps a draft and reset requires the exact confirmation", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page
    .locator(".task")
    .getByRole("button", { name: "Edit CIA triad" })
    .click();
  const title = page.getByLabel("Title", { exact: true });
  await title.fill("A draft");
  await button("Close").click();
  await button("Keep editing").click();
  await expect(title).toHaveValue("A draft");
  await button("Close").click();
  await button("Discard changes").click();
  await page.locator("nav").getByTitle("Data Management").click();
  await button("Reset curriculum progress").click();
  await page.getByLabel("Type RESET to confirm").fill("reset");
  await button("Reset progress").click();
  await expect(page.locator("dialog [role=alert]")).toContainText("Type RESET");
  await button("Cancel").click();
  await expect(page.locator("dialog")).toHaveCount(0);
});

test("rescheduling validates the date and supports cancellation", async ({
  page,
}) => {
  await page.locator("nav").getByTitle("Today's Tasks").click();
  await page.getByTitle("Reschedule", { exact: true }).first().click();
  const card = page.getByRole("dialog", { name: "Reschedule task" });
  const date = card.getByLabel("Due date");
  await expect(date).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
  await date.fill("");
  await card.getByRole("button", { name: "Reschedule" }).click();
  await expect(card.getByRole("alert")).toContainText("Choose a date");
  await date.press("Escape");
  await expect(card).toHaveCount(0);
});
