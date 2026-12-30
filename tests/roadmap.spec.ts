import { expect, test } from "@playwright/test";
test("visual roadmap shares progress, imports safely and persists preferences", async ({
  page,
}) => {
  await page.setExtraHTTPHeaders({ "x-test-run": crypto.randomUUID() });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const nav = (name: string) => page.locator("nav").getByTitle(name).click();
  const atlas = page.locator(".ra"),
    tree = atlas.locator(".ra-directory");
  async function load() {
    await page.goto("/");
    await nav("Cybersecurity Roadmap");
    const tabs = page.locator(".tabs button");
    await expect(tabs.last()).toHaveText("ChatGPT Roadmap");
    await expect(tabs.nth(6)).toHaveText("Focus");
    await tabs.last().click();
    await expect(atlas.locator(".ra-section")).toHaveCount(11);
  }
  await load();
  await expect(tree.locator(".ra-branch")).toHaveCount(9);
  await btn("Expand Core Foundations").click();
  await btn("Expand Cybersecurity Fundamentals").click();
  await btn("Expand Security principles").click();
  await tree
    .getByRole("button", { name: "Complete CIA triad", exact: true })
    .click();
  await expect(atlas.locator(".ra-numbers")).toContainText("1 / 850");
  await expect(page.getByText("Saving…")).toHaveCount(0);
  await nav("Overview");
  await expect(page.getByText("1 of 850 topics")).toBeVisible();
  await load();
  const search = page.getByLabel("Search roadmap");
  await search.fill("CIA triad");
  await expect(
    tree.getByRole("button", { name: "Reopen CIA triad" }),
  ).toBeVisible();
  await atlas.getByRole("button", { name: "Filters", exact: true }).click();
  await page.getByLabel("Hide completed").check();
  await expect(atlas.getByText(/No matching topics/)).toBeVisible();
  await atlas.getByRole("button", { name: "Clear", exact: true }).click();
  await atlas.getByRole("button", { name: "Knowledge Graph" }).click();
  await atlas.getByRole("button", { name: "Explore Core Foundations" }).click();
  await expect(btn("Collapse branch")).toBeVisible();
  await atlas.getByRole("button", { name: "Mind Map" }).click();
  await expect(atlas.locator(".ra-box")).toHaveCount(9);
  await atlas.locator(".ra-box button").first().click();
  await expect(page.locator("dialog")).toBeVisible();
  await btn("Close details").click();
  await btn("Personalize").click();
  await page.getByLabel("Specialization 1").selectOption("3.8");
  await expect(atlas.locator(".ra-deep")).toContainText("Incident Response");
  await expect(page.getByText("Saving…")).toHaveCount(0);
  await btn("Import to planner").click();
  await page.locator("dialog").getByRole("button", { name: "Cancel" }).click();
  await btn("Import to planner").click();
  await btn("Create plan").click();
  await expect(btn("View imported plan")).toBeVisible();
  await expect(page.getByText("Saving…")).toHaveCount(0);
  await load();
  await expect(btn("View imported plan")).toBeVisible();
  await expect(atlas.locator(".ra-deep")).toContainText("Incident Response");
  await expect(atlas.locator(".ra-day")).toHaveCount(30);
  await btn("Switch theme").click();
  await expect(page.locator(".shell.Light")).toBeVisible();
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(atlas.locator(".ra-wide")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  expect(errors).toEqual([]);
});

test("adding a missing topic is opt-in, shared and independent of layout reset", async ({
  page,
}) => {
  await page.setExtraHTTPHeaders({ "x-test-run": crypto.randomUUID() });
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await page.locator("nav").getByTitle("Cybersecurity Roadmap").click();
  await btn("ChatGPT Roadmap").click();
  const tree = page.locator(".ra-directory");
  const search = page.getByLabel("Search roadmap");
  await search.fill("Administrative controls");
  await tree
    .getByRole("button", { name: "Add Administrative controls" })
    .click();
  await btn("Add to curriculum").click();
  await expect(
    tree.getByRole("button", { name: "Complete Administrative controls" }),
  ).toBeVisible();
  await expect(page.getByText("Saving…")).toHaveCount(0);
  await btn("Customize").click();
  await page.getByLabel("Display name").fill("Foundation studies");
  await btn("Save layout").click();
  await expect(tree.getByText("Foundation studies")).toBeVisible();
  await btn("Customize").click();
  await btn("Reset roadmap layout").click();
  await btn("Reset layout").click();
  await expect(tree.getByText("Core Foundations")).toBeVisible();
  await expect(page.locator(".ra-numbers")).toContainText("0 / 851");
  await expect(
    tree.getByRole("button", { name: "Complete Administrative controls" }),
  ).toBeVisible();
  await search.fill("");
  await page
    .locator(".ra")
    .getByRole("button", { name: "Knowledge Graph" })
    .click();
  const graph = page.locator("#atlas-2");
  await graph.getByTitle("Fullscreen").click();
  await expect(graph.locator(".ra-full")).toBeVisible();
  await graph.getByTitle("Fit to screen").click();
  await graph.getByTitle("Exit fullscreen").click();
  await graph.getByTitle("Reset view").click();
  await page.getByLabel("Select relationship").selectOption("1");
  await expect(
    page.getByText("Detection gaps and defensive telemetry"),
  ).toBeVisible();
  await page
    .locator("#atlas-10")
    .getByPlaceholder("Search tools")
    .fill("Wireshark");
  await expect(page.locator("#atlas-10 .ra-card")).toHaveCount(1);
  await page
    .locator("#atlas-11")
    .getByPlaceholder("Search resources")
    .fill("OWASP ASVS");
  await expect(page.locator("#atlas-11 a")).toHaveAttribute(
    "href",
    /owasp.org/,
  );
});
