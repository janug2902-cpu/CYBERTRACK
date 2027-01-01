import { expect, test } from "@playwright/test";

test("PWA manifest, simplified notifications, opt-in alerts and device controls", async ({
  page,
  context,
}) => {
  await page.setExtraHTTPHeaders({ "x-test-run": crypto.randomUUID() });
  const manifest = await (
    await page.request.get("/manifest.webmanifest")
  ).json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(
    expect.arrayContaining(["192x192", "512x512"]),
  );
  for (const icon of manifest.icons)
    expect(
      (await page.request.get(icon.src)).headers()["content-type"],
    ).toContain("image/png");
  await context.grantPermissions(["notifications"]);
  // Headless Chrome can discard notifications immediately. Record successful
  // calls through to the real service worker, independent of the OS tray.
  await page.addInitScript(() => {
    const show = ServiceWorkerRegistration.prototype.showNotification;
    ServiceWorkerRegistration.prototype.showNotification = async function (
      title,
      options,
    ) {
      await show.call(this, title, options);
      if (options?.tag) sessionStorage.setItem(options.tag, title);
    };
  });
  await page.goto("/#notifications");
  const panel = page.locator(".ct-center");
  await expect(panel).toBeVisible();
  await expect(panel.locator(".ct-reminder").first()).toBeVisible();
  await expect(
    panel.getByRole("button", { name: /edit |delete |archive /i }),
  ).toHaveCount(0);
  await expect(panel.getByText("Install app")).toBeVisible();
  await panel.getByRole("button", { name: "Enable" }).click();
  await panel.getByRole("button", { name: "Send test" }).click();
  await expect(panel.getByRole("status")).toContainText(
    "Test notification sent",
  );
  expect(await page.evaluate(() => sessionStorage.getItem("ct-test"))).toBe(
    "CyberTrack",
  );
  await panel.getByRole("button", { name: "Turn off" }).click();
  await expect(panel.getByRole("button", { name: "Enable" })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 760 });
  expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await panel.locator(".ct-reminder").first().click();
  await expect(panel).toHaveCount(0);
  await expect(page.locator("dialog")).toBeVisible();
});
