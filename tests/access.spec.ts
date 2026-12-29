import { expect, test } from "@playwright/test";

test("opens directly with no cookies and keeps the same local progress", async ({
  page,
  context,
}) => {
  await page.setExtraHTTPHeaders({ "x-test-run": crypto.randomUUID() });
  await page.goto("/?auth=reset");
  const done = page.getByText("1 of 850 topics");
  await page
    .getByRole("button", { name: "Complete CIA triad", exact: true })
    .click();
  await expect(done).toBeVisible();
  await expect(page.getByText("Saving…")).toHaveCount(0);
  await context.clearCookies();
  await page.reload();
  await expect(done).toBeVisible();
  await page.getByRole("button", { name: /Personal workspace/ }).click();
  await page
    .locator("dialog")
    .getByRole("button", { name: "Settings" })
    .click();
  await expect(page.getByText("Saved on this computer")).toBeVisible();
  await expect(
    page.getByText(/sign in|sign out|password|register|authenticator/i),
  ).toHaveCount(0);
  for (const route of ["/api/account", "/auth/callback"]) {
    expect((await page.request.get(route)).status()).toBe(404);
  }
});

test("separate hosted browser profiles get separate guest workspaces", async ({
  browser,
}) => {
  const url = process.env.STAGING_ORIGIN;
  test.skip(
    !url?.startsWith("https://"),
    "Requires a disposable HTTPS staging deployment",
  );
  const first = await browser.newContext();
  const second = await browser.newContext();
  try {
    const open = async (context: typeof first) => {
      const page = await context.newPage();
      await page.goto(url!);
      await expect(page.getByText("0 of 850 topics")).toBeVisible();
      return page;
    };
    const a = await open(first);
    await a
      .getByRole("button", { name: "Complete CIA triad", exact: true })
      .click();
    await expect(a.getByText("1 of 850 topics")).toBeVisible();
    await expect(a.getByText("Saving…")).toHaveCount(0);
    await a.reload();
    await expect(a.getByText("1 of 850 topics")).toBeVisible();
    await open(second);
  } finally {
    await first.close();
    await second.close();
  }
});
