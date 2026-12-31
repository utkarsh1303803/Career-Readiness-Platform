import { test, expect } from "@playwright/test";
test.use({
  channel: process.env.CI ? undefined : "msedge",
  baseURL: "http://localhost:5173",
  reducedMotion: "reduce",
});
test("landing defers private screens and auth errors are keyboard accessible", async ({
  page,
}) => {
  const resources = [];
  page.on("request", (r) => resources.push(r.url()));
  await page.goto("/");
  await expect(page.locator("main h1")).toBeVisible();
  expect(
    resources.some((u) =>
      /\/(Recruiting|CompanyDashboard|Summary|Auth|applicantWorkbook|pdfmake)-[^/]+\.js/.test(
        u,
      ),
    ),
  ).toBe(false);
  await page
    .getByRole("link", { name: "Sign in", exact: true })
    .first()
    .click();
  await expect(page).toHaveTitle("Sign in | Pathwise");
  const password = page.locator("[name=password]");
  const email = page.locator("[name=email]");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription("Enter a valid email");
  await expect(password).toHaveAccessibleDescription(
    "Use at least 8 characters",
  );
  await page.keyboard.press("Tab");
  await expect(password).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(password).toHaveAttribute("type", "text");
  for (const width of [360, 1366, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    expect((await password.boundingBox()).width).toBeCloseTo(
      (await email.boundingBox()).width,
      0,
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
    ).toBe(0);
  }
});
