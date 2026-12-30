import { test, expect } from "@playwright/test";
import type { Row } from "../lib/model";
test("workspace validation, stale edits, attachments and backups", async ({
  request,
  baseURL,
}) => {
  const headers = {
    origin: new URL(baseURL!).origin,
    "x-test-run": crypto.randomUUID(),
  };
  const url = "/api/workspace",
    snapshot = async () => await (await request.get(url, { headers })).json();
  const state = await snapshot();
  expect(state.local).toBe(true);
  const r: Row = state.rows.find((x: Row) => x.kind === "Resource");
  const edit = (changes: Row[], revision = 1, replace = false) =>
    request.post(url, { data: { changes, revision, replace }, headers });
  expect(
    (
      await request.post(url, {
        data: {},
        headers: { ...headers, origin: "https://example.org" },
      })
    ).status(),
  ).toBe(403);
  expect((await edit([{ ...r, url: "javascript:alert(1)" }])).status()).toBe(
    400,
  );
  expect((await edit([{ ...r, title: "New link" }])).ok()).toBe(true);
  expect((await edit([r])).status()).toBe(409);
  expect((await edit(state.rows, 2, true)).ok()).toBe(true);
  expect((await snapshot()).rows.find((x: Row) => x.id === r.id).title).toBe(
    r.title,
  );
  expect(
    (
      await request.post("/api/files", {
        headers: { ...headers, "content-type": "image/png" },
        data: "<svg onload=alert(1)>",
      })
    ).status(),
  ).toBe(400);
});
test("navigation, assessment, flashcard practice and search", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const nav = (name: string) => page.locator("nav").getByTitle(name).click();
  await page.goto("/");
  await nav("Assessments");
  await button("Review").first().click();
  await button("Begin").click();
  await button("Confidentiality").click();
  await button("Check answer").click();
  await expect(page.getByText("Correct", { exact: true })).toBeVisible();
  await button("Next").click();
  await button("Finish").click();
  await expect(page.getByText("Saving…")).toHaveCount(0);
  await nav("Flashcards");
  await button("Add flashcard").click();
  await page
    .getByLabel("Question", { exact: true })
    .fill("What is the first principle?");
  await page.getByLabel("Answer", { exact: true }).fill("Confidentiality");
  await button("Save changes").click();
  await button("Review").first().click();
  await button("Begin").click();
  await button("Reveal").click();
  await button("4 · Easy").click();
  await button("Finish").click();
  await page.keyboard.press("Control+k");
  await page
    .getByPlaceholder("Find topics, notes or commands")
    .fill("CIA triad");
  await page.locator("dialog .line").first().click();
  await expect(page.locator("dialog input").first()).toHaveValue("CIA triad");
  await button("Close").click();
  const links = page.locator("nav button");
  for (let i = 0; i < (await links.count()); i++) {
    await links.nth(i).click();
    await expect(page.locator("main").locator("h1").first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});
