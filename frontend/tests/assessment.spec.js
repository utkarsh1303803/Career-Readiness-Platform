import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
test.use({
  channel: process.env.CI ? undefined : "msedge",
  baseURL: "http://localhost:5173",
});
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
test("grade, rotate versions, retake, isolate attempts, expire", async ({
  request,
}) => {
  test.setTimeout(90000);
  const accounts = [];
  const prefix = randomUUID();
  const call = async (method, path, status, headers, data) => {
    const r = await request.fetch("/api/v1/" + path, { method, headers, data });
    expect(r.status(), path).toBe(status);
    if (status === 200) return r.json();
  };
  async function account(admin = false) {
    const email = randomUUID() + "@example.invalid",
      password = randomUUID();
    accounts.push(email);
    await call("POST", "auth/register", 201, undefined, {
      email,
      password,
      name: "Fixture",
    });
    if (admin) sql("update users set role='ADMIN' where email='" + email + "'");
    const pair = await call("POST", "auth/login", 200, undefined, {
      email,
      password,
    });
    return { Authorization: "Bearer " + pair.accessToken };
  }
  try {
    const a = await account(),
      b = await account(),
      admin = await account(true);
    const get = (path, h = a) => call("GET", path, 200, h);
    const manage = "admin/assessments";
    await call("GET", manage, 403, a);
    const [seed] = await get("assessments");
    const skillId = seed.skillId;
    await call("POST", "students/me/skills", 201, a, { skillId, level: 3 });
    const quiz = {
      title: prefix,
      durationMinutes: 1,
      skillId,
      questions: [
        {
          text: "Pick blue",
          options: ["blue", "red"],
          level: 1,
          marks: 2,
          correctIndex: 0,
        },
      ],
    };
    const created = await call("POST", manage, 200, admin, quiz);
    const start = (id) =>
      call("POST", "assessments/" + id + "/attempts", 200, a);
    const player = await start(created.id);
    expect(JSON.stringify(player)).not.toContain("correctIndex");
    const path = "attempts/" + player.attempt.id;
    await call("GET", path, 404, b);
    await call("PUT", path + "/submit", 404, b);
    await call("PUT", path + "/answers", 400, a, { question: 0, choice: 9 });
    await call("PUT", path + "/answers", 204, a, { question: 0, choice: 0 });
    expect((await get(path)).answers).toEqual([0]);
    quiz.questions[0].text = "Pick red";
    quiz.questions[0].correctIndex = 1;
    const updated = await call(
      "PUT",
      manage + "/" + created.id,
      200,
      admin,
      quiz,
    );
    const submit = () => call("PUT", path + "/submit", 200, a);
    expect(
      (await Promise.all([submit(), submit()])).map((r) => r.score),
    ).toEqual([100, 100]);
    const skills = () => get("students/me/skills");
    expect((await skills())[0]).toMatchObject({
      level: 5,
      evidenceType: "ASSESSED",
    });
    await call(
      "DELETE",
      "students/me/skills/" + (await skills())[0].id,
      409,
      a,
    );
    const next = await start(updated.id);
    const retry = "attempts/" + next.attempt.id;
    await call("PUT", retry + "/answers", 204, a, { question: 0, choice: 0 });
    expect((await call("PUT", retry + "/submit", 200, a)).levelAwarded).toBe(1);
    await submit();
    expect((await skills())[0].level).toBe(1);
    expect(await get("students/me/attempts")).toHaveLength(2);
    const final = await start(updated.id);
    const id = final.attempt.id;
    await call("PUT", "attempts/" + id + "/answers", 204, a, {
      question: 0,
      choice: 1,
    });
    sql("update attempt set deadline=now()-interval '1 second' where id=" + id);
    await call("PUT", "attempts/" + id + "/answers", 409, a, {
      question: 0,
      choice: 0,
    });
    await expect
      .poll(async () => (await get("attempts/" + id)).attempt.score, {
        timeout: 25000,
      })
      .toBe(100);
    await call("DELETE", manage + "/" + updated.id, 204, admin);
    expect((await get("assessments")).some((q) => q.title === prefix)).toBe(
      false,
    );
  } finally {
    for (const email of accounts)
      sql("delete from users where email='" + email + "'");
    sql("delete from assessment where title='" + prefix + "'");
  }
});
test("browser autosave, review, profile and admin form", async ({ page }) => {
  test.setTimeout(90000);
  const email = randomUUID() + "@example.invalid",
    password = randomUUID(),
    title = randomUUID();
  const button = (name) => page.getByRole("button", { name, exact: true });
  const fill = async () => {
    await page.locator("[name=email]").fill(email);
    await page.locator("[name=password]").fill(password);
  };
  try {
    await page.goto("/register");
    await page.locator("[name=name]").fill("Quiz student");
    await fill();
    await button("Create account").click();
    await page.getByText("Assessments", { exact: true }).click();
    await page
      .locator(".sheet")
      .filter({ hasText: "Java essentials" })
      .getByText("Start quiz")
      .click();
    await button("HashSet").click();
    await expect(page.getByText("1 of 10 answers saved")).toBeVisible();
    await page.getByText("Dashboard", { exact: true }).click();
    await page.getByText("Assessments", { exact: true }).click();
    await button("Resume").click();
    await expect(button("HashSet")).toHaveAttribute("aria-pressed", "true");
    await button("Review answers").click();
    await button("Submit assessment").click();
    await expect(page.getByText("10%", { exact: true })).toBeVisible();
    await page.getByText("My profile").click();
    await expect(page.getByText("ASSESSED", { exact: true })).toBeVisible();
    await button("Account menu").click();
    await button("Sign out").click();
    sql("update users set role='ADMIN' where email='" + email + "'");
    await fill();
    await button("Sign in").click();
    await page.getByText("Question bank").click();
    await button("New assessment").click();
    await page.getByLabel("Assessment title").fill(title);
    await page.getByLabel("Question 1").fill("Pick B");
    for (const [i, text] of ["A", "B", "C"].entries())
      await page.getByLabel("Option " + (i + 1), { exact: true }).fill(text);
    await page.getByLabel("Correct option").selectOption({ label: "2" });
    await expect(page.getByLabel("Correct option")).toHaveValue("1");
    await button("Publish").click();
    await expect(page.getByText(title)).toBeVisible();
    const row = page.locator(".sheet").filter({ hasText: title });
    await row.getByText("Edit").click();
    await expect(page.getByLabel("Correct option")).toHaveValue("1");
    await button("Cancel").click();
    page.once("dialog", (d) => d.accept());
    await row.getByText("Archive").click();
    await expect(page.getByText(title)).toHaveCount(0);
  } finally {
    sql("delete from users where email='" + email + "'");
    sql("delete from assessment where title='" + title + "'");
  }
});
