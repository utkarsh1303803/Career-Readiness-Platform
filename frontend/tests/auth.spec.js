import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
test.use({
  channel: process.env.CI ? undefined : "msedge",
  baseURL: "http://localhost:5173",
});
test("registration, refresh, role guards, admin lookup and sign out", async ({
  page,
}) => {
  test.setTimeout(160000);
  const sql = (q) =>
    execFileSync(
      "docker",
      [
        "compose",
        "exec",
        "-T",
        "db",
        "psql",
        "-U",
        "career",
        "-d",
        "career",
        "-Atqc",
        q,
      ],
      { encoding: "utf8" },
    ).trim();
  const email = randomUUID() + "@example.invalid",
    password = randomUUID();
  const fixture = "email='" + email + "'";
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto("/admin");
  await expect(page).toHaveURL(/login$/);
  await page.goto("/");
  await page.getByText("Get started").click();
  await page.getByLabel("Full name").fill("Test Student");
  async function credentials() {
    await page.locator("input[name=email]").fill(email);
    await page.locator("input[name=password]").fill(password);
  }
  await credentials();
  let refreshes = 0;
  page.on("response", (r) => {
    if (r.url().endsWith("/auth/refresh") && r.ok()) refreshes++;
  });
  await page.route(
    "**/api/v1/skills*",
    (route) => route.fulfill({ status: 401 }),
    { times: 1 },
  );
  try {
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(
      page.getByRole("heading", { name: "Java", exact: true }),
    ).toBeVisible({
      timeout: 12000,
    });
    expect(refreshes).toBe(1);
    await page.getByPlaceholder("Search this page").fill("Java");
    await expect(
      page.getByRole("heading", { name: "PostgreSQL", exact: true }),
    ).toHaveCount(0);
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.locator("html")).toHaveClass("dark");
    await page.getByLabel("Toggle theme").click();
    await expect(page.locator("html")).not.toHaveClass("dark");
    await page.getByLabel("Toggle theme").click();
    await expect(page.locator("html")).toHaveClass("dark");
    for (const [role, path] of [
      ["STUDENT", "student"],
      ["COLLEGE", "college"],
      ["RECRUITER", "company"],
      ["ADMIN", "admin"],
    ]) {
      if (role !== "STUDENT") {
        sql("update users set role='" + role + "' where " + fixture);
        await credentials();
        await page
          .getByRole("button", { name: "Sign in", exact: true })
          .click();
      }
      await expect(page).toHaveURL(new RegExp("/" + path + "$"));
      await page.evaluate(() => {
        history.pushState(
          {},
          "",
          location.pathname === "/admin" ? "/student" : "/admin",
        );
        window.dispatchEvent(new PopStateEvent("popstate"));
      });
      await expect(page).toHaveURL(new RegExp("/" + path + "$"));
      if (role === "RECRUITER")
        await page.getByText("Hiring skill catalog", { exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "Java", exact: true }),
      ).toBeVisible();
      for (const width of [360, 768, 1366, 1440, 1920, 2560]) {
        await page.setViewportSize({ width, height: 900 });
        const sizes = await page.evaluate(() => {
          const rect = (s) => document.querySelector(s).getBoundingClientRect();
          return {
            overflow: document.documentElement.scrollWidth - innerWidth,
            sidebar: rect(".pw-side").width,
            rail: rect(".pw-insights").width,
            content: rect(".pw-content").width,
            main: rect("main").width,
            shell: rect(".pw-shell").width,
            gap: parseFloat(
              getComputedStyle(document.querySelector(".pw-body")).columnGap,
            ),
          };
        });
        expect(sizes.overflow, role + width).toBe(0);
        expect(sizes.sidebar).toBe(width <= 760 ? 0 : width <= 1120 ? 72 : 264);
        expect(sizes.rail).toBe(width >= 1440 ? 320 : 0);
        expect(sizes.main).toBeCloseTo(sizes.content, 0);
        expect(
          sizes.main +
            sizes.sidebar +
            sizes.rail +
            sizes.gap * (width >= 1440 ? 3 : 2),
        ).toBeCloseTo(sizes.shell, 0);
        if (width === 360)
          await expect(page.locator(".pw-bottom > *")).toHaveCount(5);
        if (width === 1366 || width === 1920 || width === 2560)
          await page.screenshot({
            path: test.info().outputPath(role + width + ".png"),
          });
      }
      await page.getByRole("button", { name: "Collapse sidebar" }).click();
      await expect(page.locator(".pw-side")).toHaveCSS("width", "72px");
      await page.getByRole("button", { name: "Expand sidebar" }).click();
      await page.getByRole("button", { name: "Collapse sidebar" }).focus();
      await page.keyboard.press("Control+k");
      await expect(
        page.getByRole("searchbox", { name: "Find a page" }),
      ).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(
        page.getByRole("button", { name: "Collapse sidebar" }),
      ).toBeFocused();
      await page.getByRole("button", { name: "Notifications" }).click();
      await expect(page.locator(".pw-pop")).toBeVisible();
      await page.keyboard.press("Escape");
      await page.setViewportSize({ width: 375, height: 812 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
      if (role === "ADMIN") {
        await page
          .getByLabel("User ID")
          .fill(sql("select id from users where " + fixture));
        await page.getByText("Find user").click();
        await expect(page.locator("form")).toContainText(email);
      }
      await page.getByRole("button", { name: "Account menu" }).click();
      await page.getByRole("button", { name: "Sign out" }).click();
      await expect(page).toHaveURL(/login$/);
    }
  } finally {
    sql("delete from users where " + fixture);
  }
});
