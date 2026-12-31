import { test, expect } from "@playwright/test";
test.use({
  channel: process.env.CI ? undefined : "msedge",
  baseURL: "http://localhost:5173",
  reducedMotion: "reduce",
});
test("component library layout, themes, charts and keyboard controls", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/design-system");
  const btn = (name) => page.getByRole("button", { name, exact: true });
  await expect(page.getByText("Sample data", { exact: true })).toBeVisible();
  for (const theme of ["dark", "light"]) {
    if (theme === "light") await btn("Toggle theme").click();
    for (const width of [360, 768, 1366, 1920, 2560]) {
      await page.setViewportSize({ width, height: 940 });
      await page.evaluate(() => document.fonts.ready);
      const layout = await page.evaluate(() => {
        const page = document
          .querySelector(".kit-page")
          .getBoundingClientRect();
        const cards = [...document.querySelectorAll(".kit-card")].map((e) =>
          e.getBoundingClientRect(),
        );
        return {
          overflow: document.documentElement.scrollWidth - innerWidth,
          page: page.width,
          margin: innerWidth - Math.max(...cards.map((r) => r.right)),
          left: Math.min(...cards.map((r) => r.left)),
          clipped: cards.some((r) => r.width < 200),
        };
      });
      expect(layout.overflow).toBe(0);
      expect(layout.page).toBe(width);
      expect(layout.margin).toBeCloseTo(layout.left, 0);
      expect(layout.margin).toBeLessThanOrEqual(41);
      expect(layout.clipped).toBe(false);
      if (width === 1366 || width === 360)
        await page.screenshot({
          path: test.info().outputPath(theme + width + ".png"),
        });
    }
  }
  await page.setViewportSize({ width: 390, height: 850 });
  const slider = page.getByRole("slider");
  await slider.focus();
  await page.keyboard.press("Home");
  await expect(
    page.getByRole("img", { name: "Readiness, 0%, Developing" }),
  ).toBeVisible();
  await btn("Find a section").click();
  await page.getByRole("searchbox", { name: "Find a page" }).fill("controls");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(btn("Find a section")).toBeFocused();
  await expect(btn("Controls")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("switch").click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  for (const name of ["Modal", "Drawer", "Bottom sheet"]) {
    await btn(name).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await btn("States").click();
  await btn("Retry").click();
  await expect(page.getByText("Preview restored")).toBeVisible();
  expect(errors).toEqual([]);
});
