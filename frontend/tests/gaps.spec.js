import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
test.use({
  channel: process.env.CI ? undefined : "msedge",
  baseURL: "http://localhost:5173",
});
test("role gaps, evidence, weighted priority, progress isolation and reassessment", async ({
  page,
  request,
}) => {
  test.setTimeout(90000);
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
  const emails = [
    randomUUID() + "@example.invalid",
    randomUUID() + "@example.invalid",
  ];
  const password = randomUUID();
  async function send(method, path, headers, data, status = 200) {
    const r = await request.fetch("/api/v1/" + path, { method, headers, data });
    expect(r.status(), path).toBe(status);
    if (status === 200 || status === 201) return r.json();
  }
  async function login(email) {
    const pair = await send("POST", "auth/login", undefined, {
      email,
      password,
    });
    return { Authorization: "Bearer " + pair.accessToken };
  }
  try {
    for (const email of emails)
      await send(
        "POST",
        "auth/register",
        undefined,
        { email, password, name: "Gap Test" },
        201,
      );
    const first = await login(emails[0]),
      second = await login(emails[1]);
    const get = (path, h = first) => send("GET", path, h);
    const roles = await get("roles");
    const roleId = roles.find((r) => r.name === "Java Backend Developer").id;
    const alt = roles.find((r) => r.name === "Java Application Developer").id;
    const report = (id = roleId) => get("students/me/gap-report?roleId=" + id);
    const tasks = (id = roleId, h = first) =>
      get("students/me/recommendations?roleId=" + id, h);
    const quizzes = await get("assessments");
    const quiz = quizzes.find((q) => q.title === "Java essentials");
    const pg = quizzes.find((q) => q.title === "PostgreSQL essentials");
    await send(
      "POST",
      "students/me/skills",
      first,
      { skillId: quiz.skillId, level: 5 },
      201,
    );
    expect(
      (await report()).items.find((i) => i.skill === "Java"),
    ).toMatchObject({
      status: "NO_EVIDENCE",
      gap: null,
      priority: null,
      assessedLevel: null,
      evidenceType: "SELF_DECLARED",
    });
    expect(await tasks()).toEqual([]);
    await page.goto("/login");
    await page.locator("[name=email]").fill(emails[0]);
    await page.locator("[name=password]").fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.getByText("Skill gaps", { exact: true }).click();
    await expect(
      page.getByText("Self-declared only", { exact: false }),
    ).toBeVisible();
    await page
      .locator(".gap-row")
      .filter({ hasText: "Java" })
      .getByText("Take assessment")
      .click();
    await expect(
      page.getByText("Java essentials", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("PostgreSQL essentials", { exact: true }),
    ).toHaveCount(0);
    await page.getByText("Start quiz").click();
    await page.getByText("Review answers").click();
    await page.getByText("Submit assessment").click();
    await page.getByText("View skill gaps").click();
    await expect(page.getByText("Practice Java")).toBeVisible();
    const start = async (q, h) =>
      (await send("POST", "assessments/" + q.id + "/attempts", h)).attempt.id;
    const submit = (id, h) => send("PUT", "attempts/" + id + "/submit", h);
    await submit(await start(pg, first), first);
    expect((await report()).items.map((i) => i.priority)).toEqual([9, 6, null]);
    expect(
      (await report(alt)).items.find((i) => i.skill === "PostgreSQL").priority,
    ).toBe(1);
    await page.getByText("Practice Java").click();
    await expect(page.getByText("Collections and equality")).toBeVisible();
    const progress = page.getByLabel("Progress for Collections and equality");
    await progress.selectOption("IN_PROGRESS");
    await expect(progress).toBeEnabled();
    await progress.selectOption("DONE");
    await expect(page.getByText("1 of 3 exercises done")).toBeVisible();
    expect((await tasks())[0].status).toBe("DONE");
    expect((await tasks(alt))[0].status).toBe("TODO");
    await submit(await start(quiz, second), second);
    expect((await tasks(roleId, second))[0].status).toBe("TODO");
    await page
      .getByLabel("Target role")
      .selectOption({ label: "Java Application Developer" });
    await expect(page.getByText("0 of 5 exercises done")).toBeVisible();
    await page
      .getByLabel("Target role")
      .selectOption({ label: "Java Backend Developer" });
    await expect(page.getByText("1 of 5 exercises done")).toBeVisible();
    const id = await start(quiz, first);
    const answers = [1, 0, 2, 0, 2, 1, 0, 1, 2, 1];
    for (const [question, choice] of answers.entries())
      await send(
        "PUT",
        "attempts/" + id + "/answers",
        first,
        { question, choice },
        204,
      );
    expect((await submit(id, first)).levelAwarded).toBe(5);
    expect(
      (await report()).items.find((i) => i.skill === "Java"),
    ).toMatchObject({ status: "MET", priority: 0, gap: 0 });
    expect((await tasks()).some((t) => t.skill === "Java")).toBe(false);
    await page.getByText("Dashboard", { exact: true }).click();
    await page.getByText("Skill gaps", { exact: true }).click();
    await expect(page.getByText("1 of 3 targets met")).toBeVisible();
    await page.setViewportSize({ width: 375, height: 812 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    sql("update users set role='RECRUITER' where email='" + emails[1] + "'");
    await send(
      "GET",
      "students/me/gap-report?roleId=" + roleId,
      await login(emails[1]),
      undefined,
      403,
    );
  } finally {
    for (const email of emails)
      sql("delete from users where email='" + email + "'");
  }
});
