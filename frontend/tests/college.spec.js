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
test("college access, analytics, training, CSV and admin management", async ({
  page,
  request,
}) => {
  test.setTimeout(100000);
  page.setDefaultTimeout(9000);
  const emails = [],
    password = randomUUID();
  async function call(headers, method, path, status = 200, data) {
    const r = await request.fetch("/api/v1/" + path, { headers, method, data });
    expect(r.status(), path).toBe(status);
    if (
      status === 200 &&
      r.headers()["content-type"]?.includes("application/json")
    )
      return r.json();
    if (status === 200) return r.text();
  }
  async function account(name, role) {
    const email = randomUUID() + "@example.invalid";
    emails.push(email);
    const reg = await request.post("/api/v1/auth/register", {
      data: { email, password, name },
    });
    expect(reg.status()).toBe(201);
    const { id } = await reg.json();
    sql("update users set role='" + role + "' where email='" + email + "'");
    const token = await call({}, "POST", "auth/login", 200, {
      email,
      password,
    });
    return { id, email, h: { Authorization: "Bearer " + token.accessToken } };
  }
  const btn = (name) => page.getByRole("button", { name, exact: true });
  async function login(user) {
    await page.goto("/login");
    await page.locator("[name=email]").fill(user.email);
    await page.locator("[name=password]").fill(password);
    await btn("Sign in").click();
  }
  const key = randomUUID().slice(0, 9);
  try {
    const admin = await account("Test Manager", "ADMIN"),
      c = await account("Test College", "COLLEGE"),
      outside = await account("Other College", "COLLEGE"),
      student = await account("Practice Student", "STUDENT");
    const a = admin.h,
      h = c.h,
      s = student.h;
    await call(s, "GET", "admin/users", 403);
    await call(h, "GET", "admin/skills", 403);
    await call(a, "GET", "college/students", 403);
    const dep = await call(a, "POST", "admin/departments", 200, {
      name: "Computer Science",
      programme: "BTech",
      collegeId: c.id,
    });
    const member = await call(a, "POST", "admin/roster", 200, {
      studentId: student.id,
      departmentId: dep.id,
    });
    const prefix = "college/";
    expect(await call(outside.h, "GET", prefix + "students")).toEqual([]);
    await call(outside.h, "GET", prefix + "students/" + student.id, 404);
    expect(
      Object.keys(
        await call(h, "GET", prefix + "students/" + student.id),
      ).sort(),
    ).toEqual(["departmentId", "student", "studentId"]);
    const [role] = await call(s, "GET", "roles");
    const [quiz] = await call(s, "GET", "assessments");
    const start = await call(s, "POST", "assessments/" + quiz.id + "/attempts");
    await call(s, "PUT", "attempts/" + start.attempt.id + "/submit");
    const gaps =
      "college/analytics/skill-gaps?roleId=" +
      role.id +
      "&departmentId=" +
      dep.id;
    await call(outside.h, "GET", gaps, 404);
    expect(
      (await call(h, "GET", gaps)).find((g) => g.skill === "Java"),
    ).toMatchObject({ students: 1, assessed: 1, belowTarget: 1 });
    await login(c);
    await page.getByText("College analytics", { exact: true }).click();
    await expect(page.getByText("Department insights")).toBeVisible();
    await expect(page.getByText("Skill gaps", { exact: true })).toBeVisible();
    await btn("Training").click();
    await btn("New program").click();
    await page.getByLabel("Program title").fill("Practice class");
    await page
      .locator('select[name="skillId"]')
      .selectOption({ label: "Java" });
    await page.getByLabel("Start date").fill("2027-01-04");
    await page.getByLabel("End date").fill("2027-01-05");
    await btn("Save program").click();
    const selector = page.getByLabel(/Practice Student/);
    await selector.selectOption("ENROLLED");
    await expect(selector).toHaveValue("ENROLLED");
    await expect(selector).toBeEnabled();
    await selector.selectOption("COMPLETED");
    await expect(selector).toHaveValue("COMPLETED");
    const [program] = await call(h, "GET", prefix + "training-programs");
    await call(
      outside.h,
      "DELETE",
      prefix + "training-programs/" + program.id,
      404,
    );
    await call(
      outside.h,
      "POST",
      prefix + "training-programs/" + program.id + "/enroll",
      404,
      { studentId: student.id, status: "DROPPED" },
    );
    for (const type of ["training", "skill-gaps", "internships", "readiness"]) {
      const csv = await call(
        h,
        "GET",
        "college/reports/export?type=" + type + "&roleId=" + role.id,
      );
      expect(csv).toContain("Department,");
      expect(csv).not.toContain(student.email);
      if (type === "training") expect(csv).toContain("1,1");
    }
    await btn("Overview").click();
    await page.setViewportSize({ width: 360, height: 820 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await page.setViewportSize({ width: 1200, height: 850 });
    await login(admin);
    await page.getByText("Management", { exact: true }).click();
    await btn("skills").click();
    await btn("Add skill").click();
    await page.getByLabel("Name", { exact: true }).fill(key);
    await page.getByLabel("Category").fill("Testing");
    await btn("Save skill").click();
    await expect(page.getByText(key, { exact: true })).toBeVisible();
    const skill = (await call(a, "GET", "admin/skills")).find(
      (k) => k.name === key,
    );
    const req = {
      name: key,
      requirements: [
        { skillId: skill.id, minLevel: 2, requirementType: "PREFERRED" },
      ],
    };
    const target = await call(a, "POST", "admin/roles", 200, req);
    const resource = await call(a, "POST", "admin/resources", 200, {
      title: key,
      level: 2,
      instructions: "Test a form",
      skillId: skill.id,
      durationMinutes: 10,
    });
    await call(a, "PUT", "admin/roles/" + target.id, 200, {
      ...req,
      name: key + " edit",
    });
    await call(a, "PUT", "admin/resources/" + resource.id, 200, {
      ...resource,
      durationMinutes: 15,
    });
    await call(a, "DELETE", "admin/skills/" + skill.id, 409);
    await call(a, "DELETE", "admin/resources/" + resource.id);
    await call(a, "DELETE", "admin/roles/" + target.id);
    await call(a, "DELETE", "admin/skills/" + skill.id);
    await call(a, "DELETE", "admin/roster/" + member.id);
    expect(await call(h, "GET", prefix + "students")).toEqual([]);
  } finally {
    for (const email of emails)
      sql("delete from users where email='" + email + "'");
    sql(
      "delete from learning_resource where title='" +
        key +
        "'; delete from role_skill where role_id in(select id from role_profile where name in ('" +
        key +
        "','" +
        key +
        " edit'));delete from role_profile where name in ('" +
        key +
        "','" +
        key +
        " edit');delete from skills where name='" +
        key +
        "'",
    );
  }
});
