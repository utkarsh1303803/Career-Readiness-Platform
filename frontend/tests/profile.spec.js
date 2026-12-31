import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
test.use({
  channel: process.env.CI ? undefined : "msedge",
  baseURL: "http://localhost:5173",
});
test("profile persistence, editing and owner isolation", async ({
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
  const first = randomUUID() + "@example.invalid",
    second = randomUUID() + "@example.invalid",
    password = randomUUID();
  const root = "/api/v1/students/me/";
  const button = (name) => page.getByRole("button", { name, exact: true });
  const fill = (name, value) =>
    page.locator('[name="' + name + '"]').fill(value);
  const login = async (email) => {
    const res = await request.post("/api/v1/auth/login", {
      data: { email, password },
    });
    return { Authorization: "Bearer " + (await res.json()).accessToken };
  };
  try {
    await page.goto("/register");
    await fill("name", "Student Test");
    await fill("email", first);
    await fill("password", password);
    await button("Create account").click();
    await page.getByText("My profile").click();
    await button("Edit Education Details").click();
    await fill("institution", "Example University");
    await fill("degree", "BTech");
    await fill("rollNo", "PRIVATE-21");
    await fill("graduationYear", "2028");
    await fill("department", "Computer Science");
    await fill("year", "3");
    await fill("cgpa", "8.25");
    await fill("tenthPercent", "78.5");
    await fill("twelfthPercent", "80");
    await fill("backlogs", "0");
    await button("Save").click();
    await button("Edit Career Preferences").click();
    await page
      .locator("[name=targetRoleId]")
      .selectOption({ label: "Frontend Developer" });
    await page.locator("[name=workMode]").selectOption("REMOTE");
    await button("Save").click();
    await button("Edit Personal Information").click();
    await fill("headline", "Backend developer");
    await button("Save").click();
    await expect(
      page.locator("#personal").getByText("Backend developer", { exact: true }),
    ).toBeVisible();
    await expect(page.locator("#education")).toContainText(
      "CGPA 8.25/10 / Class 10 78.5% / Class 12 80% / Active backlogs 0",
    );
    const entries = [
      ["skills", "Java"],
      ["projects", "Career app"],
      ["certifications", "Spring certificate"],
    ];
    for (const [key, title] of entries) {
      const section = page.locator("#" + key);
      await section.getByText("Add", { exact: true }).click();
      if (key === "skills") {
        await page.locator("[name=skillId]").selectOption({ label: title });
        await page.locator("[name=level]").selectOption("3");
      } else await fill("title", title);
      if (key === "certifications") {
        await fill("issuer", "Test college");
        await fill("issuedOn", "2024-01-02");
      }
      await button("Save").click();
      await expect(section.getByText(title, { exact: true })).toBeVisible();
    }
    await expect(
      page.locator("#skills").getByText("Self-declared", { exact: true }),
    ).toBeVisible();
    await button("Edit Java").click();
    await page.locator("[name=level]").selectOption("4");
    await button("Save").click();
    await expect(page.getByText("4 / 5")).toBeVisible();
    await button("Preview resume").click();
    const paper = page.locator(".cvPaper");
    await expect(paper).toContainText("Example University");
    await expect(paper).toContainText("Frontend Developer");
    await expect(paper).toContainText("Spring certificate");
    await expect(paper).toContainText("Career app");
    await expect(paper).not.toContainText("PRIVATE-21");
    await page.getByLabel(/Add roll number/).check();
    await expect(paper).toContainText("PRIVATE-21");
    await page.emulateMedia({ media: "print" });
    await expect(paper).toBeVisible();
    await expect(page.locator("header")).toBeHidden();
    await page.emulateMedia({ media: "screen" });
    await button("Account menu").click();
    await button("Sign out").click();
    await fill("email", first);
    await fill("password", password);
    await button("Sign in").click();
    await page.getByText("My profile").click();
    await expect(
      page.locator("#personal").getByText("Backend developer", { exact: true }),
    ).toBeVisible();
    await expect(page.locator("#education")).toContainText(
      "CGPA 8.25/10 / Class 10 78.5% / Class 12 80% / Active backlogs 0",
    );
    await expect(page.getByText("4 / 5")).toBeVisible();
    expect(
      (
        await request.post("/api/v1/auth/register", {
          data: { name: "Second", email: second, password },
        })
      ).status(),
    ).toBe(201);
    await page.getByText("Learning plan", { exact: true }).click();
    await expect(
      page.getByLabel("Target role").locator("option:checked"),
    ).toHaveText("Frontend Developer");
    await page.getByText("Dashboard", { exact: true }).click();
    await expect(
      page.getByText("Frontend Developer", { exact: true }),
    ).toBeVisible();
    await page.getByText("Internships", { exact: true }).click();
    await expect(page.getByLabel("Work mode")).toHaveValue("REMOTE");
    await page.getByText("Dashboard", { exact: true }).click();
    await page.getByText("Assessments", { exact: true }).click();
    await expect(
      page.getByText("Suggested for Frontend Developer").first(),
    ).toBeVisible();
    await page.getByText("Dashboard", { exact: true }).click();
    await page.getByText("My profile").click();
    const owner = await login(first),
      headers = await login(second);
    expect(
      (await (await request.get(root + "profile", { headers })).json())
        .headline,
    ).toBeNull();
    for (const [key, title] of entries) {
      const path = root + key;
      const [row] = await (await request.get(path, { headers: owner })).json();
      expect(await (await request.get(path, { headers })).json()).toEqual([]);
      expect(
        (
          await request.put(path + "/" + row.id, { headers, data: row })
        ).status(),
      ).toBe(404);
      expect(
        (await request.delete(path + "/" + row.id, { headers })).status(),
      ).toBe(404);
      if (key === "skills") {
        expect(
          (await request.post(path, { headers: owner, data: row })).status(),
        ).toBe(409);
        expect(
          (
            await request.post(path, { headers, data: { ...row, level: 6 } })
          ).status(),
        ).toBe(400);
        const added = await request.post(path, {
          headers,
          data: { ...row, evidenceType: "ASSESSED" },
        });
        expect((await added.json()).evidenceType).toBe("SELF_DECLARED");
      } else {
        await button("Edit " + title).click();
        await fill("title", title + " updated");
        await button("Save").click();
        await expect(button("Remove " + title + " updated")).toBeVisible();
      }
      page.once("dialog", (dialog) => dialog.accept());
      await button(
        "Remove " + title + (key === "skills" ? "" : " updated"),
      ).click();
      await expect(page.getByText("No " + key + " added yet.")).toBeVisible();
      expect(
        await (await request.get(path, { headers: owner })).json(),
      ).toEqual([]);
    }
    sql("update users set role='COLLEGE' where email='" + second + "'");
    expect(
      (
        await request.get(root + "profile", { headers: await login(second) })
      ).status(),
    ).toBe(403);
  } finally {
    sql("delete from users where email in ('" + first + "','" + second + "')");
  }
});
