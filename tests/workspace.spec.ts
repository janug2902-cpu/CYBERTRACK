import { test, expect } from "@playwright/test";
test("personal learning workflows", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (res) => {
    if (res.status() >= 400) console.log(res.status(), res.url());
  });
  await page.goto("/", { timeout: 90000 });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const nav = (name: string) => page.locator("nav").getByTitle(name).click();
  const save = async () => {
    await button("Save changes").click();
    await expect(page.locator("dialog")).toHaveCount(0);
  };
  await expect(page.getByText("0 of 850 topics")).toBeVisible();
  await button("Complete CIA triad").click();
  await expect(page.getByText("1 of 850 topics")).toBeVisible();
  await expect(page.getByText("Saving…")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("1 of 850 topics")).toBeVisible();
  await nav("Knowledge Tree");
  await button("Expand Cybersecurity Fundamentals").click();
  await button("Expand Security principles").click();
  await button("Confidentiality").click();
  await button("Checkpoints").click();
  await page.getByLabel("Theory understood").check();
  await save();
  await button("Domain").click();
  await page
    .locator("dialog")
    .getByLabel("Title", { exact: true })
    .fill("Custom study");
  await save();
  await button("Add inside Custom study").click();
  await page
    .locator("dialog")
    .getByLabel("Title", { exact: true })
    .fill("Study protocols");
  await save();
  await page.getByPlaceholder("Search the curriculum").fill("Study protocols");
  await button("Add inside Study protocols").click();
  await page
    .locator("dialog")
    .getByLabel("Title", { exact: true })
    .fill("Example protocol");
  await save();
  await nav("Notes & Knowledge Base");
  await button("Add note").click();
  await page
    .locator("dialog")
    .getByLabel("Title", { exact: true })
    .fill("Protocol notes");
  await page.locator(".ProseMirror").fill("A personal observation");
  await expect(
    page.getByRole("status").filter({ hasText: "Saved" }),
  ).toBeVisible();
  await button("Close").click();
  await button("Protocol notes").click();
  await expect(page.locator(".ProseMirror")).toContainText(
    "A personal observation",
  );
  await button("Close").click();
  await nav("Learning Resources");
  await button("Add resource").click();
  await page
    .locator("dialog")
    .getByLabel("Title", { exact: true })
    .fill("Reference material");
  await page.getByLabel("URL", { exact: true }).fill("https://example.org/");
  await save();
  await nav("Study Activity");
  await button("Study timer").click();
  await button("Start timer").click();
  await button("Pause").click();
  await button("Resume").click();
  await button("Stop & save").click();
  await expect(button("Start timer")).toBeVisible();
  await button("Close").click();
  await nav("Revision Centre");
  await button("Review").first().click();
  await button("Begin").click();
  await button("Reveal").click();
  await button("3 · Good").click();
  await button("Finish").click();
  await nav("Practical Labs");
  await button("Complete Classify risks for a fictional company").click();
  await expect(page.getByText("1 of 4 complete")).toBeVisible();
  await nav("Study Planner");
  await button("Preview schedule").click();
  await button("Cancel").click();
  await nav("Data Management");
  const download = page.waitForEvent("download");
  await button("Workspace JSON").click();
  expect((await download).suggestedFilename()).toContain("workspace.json");
  await button("Switch theme").click();
  await expect(page.locator(".shell")).toHaveClass(/Light/);
  await page.setViewportSize({ width: 390, height: 844 });
  await button("Home").click();
  await button("Tree").click();
  await expect(
    page.getByRole("heading", { name: "Knowledge Tree" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
});
