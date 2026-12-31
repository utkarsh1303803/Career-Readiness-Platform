import { test, expect } from "@playwright/test";
test.use({
  channel: process.env.CI ? undefined : "msedge",
  baseURL: process.env.RECOVERY_URL || "http://localhost:5173",
});
test("request and redeem a reset link without exposing it to routing", async ({
  page,
}) => {
  page.setDefaultTimeout(10000);
  const token = "A".repeat(43);
  let count = 0;
  await page.route("**/api/v1/auth/forgot-password", (r) =>
    r.fulfill({ status: 202 }),
  );
  await page.route("**/api/v1/auth/reset-password", (r) => {
    expect(r.request().postDataJSON()).toEqual({
      token,
      password: "sample-fixture-password",
    });
    return r.fulfill({ status: ++count === 1 ? 204 : 400 });
  });
  await page.goto("/login");
  await page.getByText("Forgot password?").click();
  await page.getByLabel("Email address").fill("test@example.invalid");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  for (const [index, confirm] of [
    "mismatch",
    "sample-fixture-password",
    "sample-fixture-password",
  ].entries()) {
    if (confirm === "mismatch" || count)
      await page.goto("/reset-password#token=" + token);
    await page
      .getByLabel("New password", { exact: true })
      .fill("sample-fixture-password");
    expect(page.url()).not.toContain(token);
    await page.getByLabel("Confirm password").fill(confirm);
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(
      page.getByText(
        confirm === "mismatch"
          ? "Passwords do not match."
          : index === 2
            ? "Link unavailable"
            : "Password updated",
      ),
    ).toBeVisible();
  }
  await page.getByText("Request a new link").click();
  await expect(page.getByLabel("Email address")).toBeVisible();
});
test("slow startup retries only the health endpoint", async ({
  page,
  baseURL,
}) => {
  const calls = [];
  const origin = "https://test-pathwise.netlify.app";
  await page.route(origin + "/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/ready") {
      calls.push("health");
      return calls.length === 1
        ? route.fulfill({ status: 504 })
        : route.fulfill({ json: { status: "UP" } });
    }
    if (path === "/api/v1/auth/login") {
      calls.push("login");
      return route.fulfill({ status: 401 });
    }
    const response = await page.request.get(new URL(path, baseURL).href);
    await route.fulfill({ response });
  });
  await page.goto(origin + "/login");
  await page.locator("[name=email]").fill("sample@example.invalid");
  await page.locator("[name=password]").fill("test-fixture-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Waiting for server...")).toBeVisible();
  await expect(page.getByText("Incorrect email or password.")).toBeVisible();
  expect(calls).toEqual(["health", "health", "login"]);
});
