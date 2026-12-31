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
test("posting, matching, application snapshots, hiring decisions and access control", async ({
  page,
  context,
  request,
}) => {
  test.setTimeout(150000);
  async function checkWorkspace(selector) {
    const original = page.viewportSize();
    for (const width of [375, 1366, 1920, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.locator(selector)).toBeVisible();
      const layout = await page.locator(selector).evaluate((el) => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        unused: el.parentElement.clientWidth - el.getBoundingClientRect().width,
      }));
      expect(layout.overflow).toBeLessThanOrEqual(0);
      expect(layout.unused).toBeLessThan(120);
    }
    await page.setViewportSize(original);
  }
  const exportScope = page.getByRole("combobox", { name: "Excel export" });
  const exportButton = page.getByRole("button", { name: "Export Excel" });
  async function checkExport(scope, expected) {
    await exportScope.selectOption(scope);
    const pending = page.waitForEvent("download", { timeout: 18000 });
    await exportButton.click();
    const file = await pending;
    expect(file.suggestedFilename()).toMatch(
      new RegExp("-" + scope + "[.]xlsx$"),
    );
    const ExcelJS = (await import("exceljs")).default;
    const book = new ExcelJS.Workbook();
    await book.xlsx.readFile(await file.path());
    expect(book.worksheets.map((w) => w.name)).toEqual([
      "Applicants",
      "Skill evidence",
    ]);
    const [applicants, skills] = book.worksheets;
    expect(applicants.rowCount).toBe(4 + expected.length);
    expect(skills.rowCount).toBe(4 + 2 * expected.length);
    expect(applicants.views[0].state).toBe("frozen");
    expect(applicants.getCell("F5").value).toBeInstanceOf(Date);
    expect(applicants.getCell("D5").numFmt).toBe("0.0%");
    for (const [index, name] of expected.entries()) {
      expect(applicants.getCell("B" + (5 + index)).value).toBe(name);
      expect(skills.getCell("B" + (5 + index * 2)).value).toBe(name);
    }
    return applicants;
  }
  page.setDefaultTimeout(9000);
  const emails = [],
    password = randomUUID();
  const title = "Backend " + randomUUID().slice(0, 8);
  async function call(headers, method, url, status = 200, data) {
    const r = await request.fetch("/api/v1/" + url, { method, headers, data });
    if (r.status() !== status)
      throw Error(
        method + " " + url + " expected " + status + " got " + r.status(),
      );
    if ([200, 201].includes(status)) return r.json();
  }
  async function account(name, recruiter = false) {
    const email = randomUUID() + "@example.invalid";
    emails.push(email);
    const user = await call({}, "POST", "auth/register", 201, {
      name,
      email,
      password,
    });
    if (recruiter)
      sql("update users set role='RECRUITER' where email='" + email + "'");
    const pair = await call({}, "POST", "auth/login", 200, { email, password });
    return {
      email,
      id: user.id,
      headers: { Authorization: "Bearer " + pair.accessToken },
    };
  }
  const button = (p, name) => p.getByRole("button", { name, exact: true });
  async function login(p, user) {
    await p.goto("/login");
    await p.locator("[name=email]").fill(user.email);
    await p.locator("[name=password]").fill(password);
    await button(p, "Sign in").click();
  }
  try {
    const rec = await account("Hiring lead", true),
      other = await account("Other team", true),
      student = await account("Java student"),
      second = await account("Second student");
    const r = rec.headers,
      s = student.headers,
      b = second.headers;
    const skill = (await call(s, "GET", "skills?size=100")).items.find(
      (x) => x.name === "Java",
    );
    const entry = await call(s, "POST", "students/me/skills", 201, {
      skillId: skill.id,
      level: 4,
    });
    await call(s, "POST", "students/me/projects", 201, {
      title: "Compiler project",
      description: "Implemented a Java parser with unit tests.",
      link: "",
    });
    await call(s, "POST", "students/me/certifications", 201, {
      title: "Java foundations",
      issuer: "Demo",
      issuedOn: "2023-01-01",
      link: "",
    });
    const jobs = "company/internships";
    await call(s, "GET", jobs, 403);
    await login(page, rec);
    await page.getByRole("link", { name: "Company profile" }).click();
    await page.getByLabel("Company name").fill("Test company");
    await page.getByLabel("Industry").fill("Software");
    await page.getByLabel("About the company").fill("Practice employer");
    await page.getByLabel("Headquarters").fill("Indore, India");
    await page.getByLabel("Company size").selectOption("51-200");
    await page.getByLabel("Careers page").fill("https://example.org/careers");
    await page.getByLabel("Public hiring email").fill("jobs@example.org");
    await expect(page.locator("aside.companyPreview")).toContainText(
      "51-200 employees",
    );
    await checkWorkspace(".companyLayout");
    await button(page, "Save company").click();
    await expect(button(page, "New internship")).toBeVisible();
    await button(page, "Company profile").click();
    await expect(page.getByLabel("Headquarters")).toHaveValue("Indore, India");
    await button(page, "Cancel").click();
    await button(page, "New internship").click();
    await page.getByLabel("Position title").fill(title);
    await page.getByLabel("Job description").fill("Build APIs");
    await page.getByLabel("Location").fill("Indore");
    await page.getByLabel("Monthly stipend").fill("15000");
    await page.getByLabel("Duration (months)").fill("6");
    await page.getByLabel("Vacancies").fill("10");
    await page.getByLabel("Minimum CGPA").fill("7.5");
    await page.getByLabel("Minimum Class 10").fill("65");
    await page.getByLabel("Minimum Class 12").fill("65");
    await page.getByLabel("Maximum active backlogs").fill("0");
    await page.getByLabel("Graduation year").fill("2027");
    await page.getByLabel("Eligible branches").fill("CSE, IT");
    await page.getByLabel("Deadline (IST)").fill("2099-12-01");
    await page
      .locator('select[name="requirements.0.skillId"]')
      .selectOption({ label: "Java" });
    await page.getByLabel("Minimum level").fill("4");
    await button(page, "Add skill").click();
    await button(page, "Review draft").click();
    await button(page, "Save draft").click();
    await expect(button(page, "Publish")).toBeVisible();
    const [job] = await call(r, "GET", jobs);
    const url = jobs + "/" + job.id;
    await call(s, "GET", "internships/" + job.id + "/match", 404);
    await call(other.headers, "GET", url, 404);
    await call(other.headers, "PATCH", url + "/status", 404, {
      status: "OPEN",
    });
    await call(r, "PUT", url, 200, job);
    await button(page, "Publish").click();
    await expect(button(page, "View candidates")).toBeVisible();
    const matchUrl = "internships/" + job.id;
    const live = await call(s, "GET", matchUrl + "/match");
    const gap = await call(
      s,
      "GET",
      "students/me/gap-report?internshipId=" + job.id,
    );
    expect(gap.items.find((i) => i.skill === "Java").status).toBe(
      "NO_EVIDENCE",
    );
    await call(
      s,
      "GET",
      "students/me/gap-report?internshipId=" + job.id + "&roleId=1",
      400,
    );
    expect(live.match.score).toBe(30);
    expect(live.eligibilityIssues).toHaveLength(6);
    await call(s, "POST", matchUrl + "/applications", 422);
    const education = {
      cgpa: 7.5,
      tenthPercent: 65,
      twelfthPercent: 65,
      backlogs: 0,
      graduationYear: 2027,
      department: "it",
    };
    await call(b, "PUT", "students/me/profile", 200, {
      ...education,
      cgpa: 7.49,
      backlogs: 1,
      department: "ME",
    });
    expect(
      (await call(b, "GET", matchUrl + "/match")).eligibilityIssues,
    ).toHaveLength(3);
    await call(b, "POST", matchUrl + "/applications", 422);
    await call(b, "PUT", "students/me/profile", 200, education);
    expect(live.match.items.map((i) => i.status)).toEqual([
      "UNVERIFIED",
      "MISSING",
    ]);
    await call(s, "PUT", "students/me/profile", 200, {
      ...education,
      institution: "Old college",
      rollNo: "PRIVATE-4321",
    });
    const p = await context.newPage();
    p.setDefaultTimeout(9000);
    await login(p, student);
    await p.getByText("Internships", { exact: true }).click();
    const card = p.locator(".sheet").filter({ hasText: title });
    await expect(card.getByText("Build APIs")).not.toBeVisible();
    await expect(card).toContainText("INR 15,000 / month");
    await expect(card).toContainText("Academically eligible");
    await button(card, "View Details").click();
    await card.getByText("About Test company").click();
    await expect(card.locator(".companyInfo")).toContainText(
      "HQ in Indore, India",
    );
    await expect(
      card.getByRole("link", { name: "Careers page" }),
    ).toHaveAttribute("href", "https://example.org/careers");
    await expect(card.getByText("jobs@example.org")).toHaveAttribute(
      "href",
      "mailto:jobs@example.org",
    );
    await button(card, "Open Job Description").click();
    const dialog = p.getByRole("dialog", { name: "Job description" });
    await expect(dialog.locator("iframe")).toHaveAttribute("src", /^blob:/);
    for (const [label, ext, magic] of [
      ["Download PDF", "pdf", "%PDF"],
      ["Download Word", "docx", "PK"],
    ]) {
      const pending = p.waitForEvent("download");
      await dialog.getByText(label, { exact: true }).click();
      const download = await pending;
      expect(download.suggestedFilename()).toContain(
        title + " - Job Description." + ext,
      );
      const bytes = (await import("node:fs")).readFileSync(
        await download.path(),
      );
      expect(bytes.subarray(0, magic.length).toString()).toBe(magic);
    }
    await button(dialog, "Close job description").click();
    await expect(
      card.getByRole("link", { name: "Take Java assessment" }),
    ).toHaveAttribute("href", "/student/assessments?skillId=" + skill.id);
    await card.getByText("Why this match?").click();
    await expect(card).toContainText("30%");
    await button(card, "Save for later").click();
    await button(p, "Saved").first().click();
    await expect(card).toBeVisible();
    p.once("dialog", (d) => d.accept());
    await card.getByLabel(/Attach profile resume/).check();
    await button(card, "Apply").click();
    await expect(p.getByText("APPLIED", { exact: true })).toBeVisible();
    const [a] = await call(s, "GET", "students/me/applications");
    expect(a.resumeAttached).toBe(true);
    await call(s, "PUT", "students/me/profile", 200, {
      institution: "New college",
    });
    const snapshot = await call(r, "GET", "company/applications/" + a.id);
    expect(snapshot.resume.institution).toBe("Old college");
    expect(snapshot.resume.email).toBe(student.email);
    expect(snapshot.resume).not.toHaveProperty("rollNo");
    await call(s, "POST", matchUrl + "/applications", 409);
    await call(b, "DELETE", "applications/" + a.id, 404);
    await call(other.headers, "GET", url + "/candidates", 404);
    await call(other.headers, "GET", "company/applications/" + a.id, 404);
    await call(
      other.headers,
      "PATCH",
      "company/applications/" + a.id + "/status",
      404,
      { status: "REJECTED" },
    );
    await call(s, "PUT", "students/me/skills/" + entry.id, 200, {
      skillId: skill.id,
      level: 1,
    });
    expect((await call(s, "GET", matchUrl + "/match")).match.score).toBe(7.5);
    const a2 = await call(b, "POST", matchUrl + "/applications", 201);
    expect(
      (await call(r, "GET", "company/applications/" + a2.id)).resume,
    ).toBeNull();
    const ranked = await call(r, "GET", url + "/candidates");
    expect(ranked[0].resume).toBeNull();
    expect(ranked.map((c) => c.match.score)).toEqual([30, 0]);
    expect(ranked[0].match).toEqual(live.match);
    expect(ranked[0].evidence).toEqual(snapshot.evidence);
    expect(ranked[0].evidence.factors.map((f) => f.max)).toEqual([
      25, 30, 25, 10, 10,
    ]);
    expect(ranked[0].evidence.factors[0].points).toBe(0);
    expect(ranked[0].evidence.factors[1].points).toBeGreaterThan(0);
    expect(ranked[0].evidence.factors[3].points).toBeGreaterThan(0);
    expect(ranked[1].evidence.total).toBe(0);
    await call(s, "GET", "company/dashboard", 403);
    expect(
      (await call(other.headers, "GET", "company/dashboard")).postings,
    ).toEqual([]);
    const summary = await call(r, "GET", "company/dashboard");
    expect(summary.postings[0].pending).toBe(2);
    await page
      .getByRole("link", { name: "Dashboard", exact: true })
      .first()
      .click();
    await expect(page.getByText("Upcoming deadlines")).toBeVisible();
    await checkWorkspace(".companyDash");
    await page.locator(".talentRow").first().click();
    await expect(
      page.getByRole("dialog").getByText("Skill evidence at submission"),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.setViewportSize({ width: 375, height: 812 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await page.setViewportSize({ width: 1280, height: 850 });
    await page.getByLabel("Posting filter").selectOption("Needs review");
    await page.getByRole("link", { name: "Review pending (2)" }).click();
    await expect(page.getByLabel("Application status")).toHaveValue("APPLIED");
    await page.getByLabel("Application status").selectOption("");
    const names = page.locator(".hire .sheet h3");
    await expect(names).toHaveText(["Java student", "Second student"]);
    await page.getByLabel("Sort by").selectOption("evidence");
    await page.getByLabel("Minimum evidence score").fill("1");
    await expect(names).toHaveText(["Java student"]);
    await page.getByLabel("Minimum evidence score").fill("");
    await page.getByLabel("Sort by").selectOption("newest");
    await expect(names).toHaveText(["Second student", "Java student"]);
    await page.getByLabel("Candidate name").fill("java");
    await expect(names).toHaveText(["Java student"]);
    await expect(exportButton).toBeDisabled();
    const filtered = await checkExport("filtered", ["Java student"]);
    expect(filtered.getCell("M5").value).toBe(snapshot.evidence.total);
    expect(filtered.getCell("D5").value).toBeCloseTo(0.3);
    await page.getByLabel("Minimum match").fill("31");
    await expect(exportButton).toBeDisabled();
    await expect(
      page.getByText("No applicants match these filters."),
    ).toBeVisible();
    await button(page, "Reset filters").click();
    await page.getByLabel("Filter skill").selectOption({ label: "Java" });
    await expect(names).toHaveText(["Java student"]);
    await page.getByLabel("Filter evidence").selectOption("MISSING");
    await expect(names).toHaveText(["Second student"]);
    await button(page, "Reset filters").click();
    await page
      .getByRole("combobox", { name: "Resume", exact: true })
      .selectOption("Profile resume");
    await expect(names).toHaveText(["Java student"]);
    await button(page, "Reset filters").click();
    await page.getByRole("checkbox", { name: "Select Java student" }).check();
    await checkExport("selected", ["Java student"]);
    await page.getByRole("checkbox", { name: "Select Second student" }).check();
    await button(page, "Compare candidates").click();
    const comparison = page.getByRole("region", {
      name: "Candidate comparison",
    });
    await expect(comparison).toContainText("Evidence score");
    await expect(comparison).toContainText("Compiler project");
    await expect(comparison).toContainText("30%");
    await expect(comparison).toContainText("Missing");
    await page.setViewportSize({ width: 375, height: 812 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await page.setViewportSize({ width: 1280, height: 850 });
    await button(page, "Shortlist selected").click();
    await button(page.getByRole("dialog"), "Cancel").click();
    const batch = { applicationIds: [a.id, a2.id] };
    await call(other.headers, "PATCH", url + "/shortlist", 404, batch);
    await call(s, "PATCH", url + "/shortlist", 403, batch);
    await call(r, "PATCH", url + "/shortlist", 400, {
      applicationIds: [a.id, a.id],
    });
    await button(page, "Clear selection").click();
    const candidate = page
      .locator(".sheet")
      .filter({ hasText: "Java student" });
    await button(candidate, "Review application").click();
    await expect(candidate).toContainText("Compiler project");
    await expect(candidate).toContainText("Old college");
    const evaluationUrl = "company/applications/" + a.id + "/evaluate";
    await call(other.headers, "POST", evaluationUrl, 404);
    await call(s, "POST", evaluationUrl, 403);
    await button(candidate, "Evaluate projects").click();
    await expect(candidate.locator(".projectEvaluation")).toContainText(
      "Project technical quality",
      { timeout: 60000 },
    );
    const evaluated = await call(r, "GET", "company/applications/" + a.id);
    expect(evaluated.evaluation.factors.map((f) => f.max)).toEqual([
      25, 20, 20, 15, 15, 5,
    ]);
    expect(evaluated.evaluation.factors[0].points).toBe(10);
    expect(evaluated.evaluation.projects[0].skills).toContain("Java");
    expect(evaluated.evidence).toEqual(snapshot.evidence);
    expect(evaluated.status).toBe("APPLIED");
    console.log("Groq project evaluation", evaluated.evaluation.ai);
    await expect(candidate.locator(".reviewSkills")).toContainText(
      "self declared",
    );
    await page.setViewportSize({ width: 375, height: 812 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await page.setViewportSize({ width: 1280, height: 850 });
    await page
      .getByLabel("Feedback visible to student")
      .fill("Interview next week");
    await button(page, "Shortlist").click();
    await expect(candidate).toContainText("SHORTLISTED");
    const shortlisted = await checkExport("shortlisted", ["Java student"]);
    expect(shortlisted.getCell("C5").value).toBe("Shortlisted");
    expect(shortlisted.getCell("T5").value).toBe(evaluated.evaluation.total);
    expect(shortlisted.getCell("L5").value).toBe("Interview next week");
    expect(
      (await call(r, "GET", "company/dashboard")).postings[0].shortlisted,
    ).toBe(1);
    await p.getByText("Dashboard", { exact: true }).click();
    await p.getByText("Applications", { exact: true }).click();
    await expect(p.getByText("SHORTLISTED", { exact: true })).toBeVisible();
    await expect(p.getByText(/Interview next week/)).toBeVisible();
    p.once("dialog", (d) => d.accept());
    await button(p, "Withdraw application").click();
    await expect(p.getByText("WITHDRAWN", { exact: true })).toBeVisible();
    await call(r, "PATCH", "company/applications/" + a.id + "/status", 409, {
      status: "REJECTED",
    });
    const withdrawn = await call(r, "GET", "company/applications/" + a.id);
    expect(withdrawn.match).toBeNull();
    expect(withdrawn.resume).toBeNull();
    expect(withdrawn.evidence).toBeNull();
    expect(withdrawn.evaluation).toBeNull();
    await call(r, "POST", evaluationUrl, 409);
    expect(withdrawn.projects).toEqual([]);
    const updated = await call(r, "GET", "company/dashboard");
    expect(updated.postings[0].withdrawn).toBe(1);
    expect(updated.recent.map((item) => item.id)).toEqual([a2.id]);
    await call(r, "PATCH", url + "/shortlist", 409, batch);
    expect((await call(r, "GET", "company/applications/" + a2.id)).status).toBe(
      "APPLIED",
    );
    const candidate2 = page
      .locator(".sheet")
      .filter({ hasText: "Second student" });
    await button(candidate2, "Review application").click();
    page.once("dialog", (d) => d.accept());
    await button(candidate2, "Reject").click();
    await expect(candidate2).toContainText("REJECTED");
    await checkExport("all", ["Second student"]);
    await call(b, "DELETE", "applications/" + a2.id, 409);
    await call(r, "PATCH", url + "/status", 200, { status: "CLOSED" });
    expect(
      (await call(s, "GET", "students/me/matches")).some(
        (x) => x.internship.id === job.id,
      ),
    ).toBe(false);
    await call(s, "GET", matchUrl + "/match", 404);
    await call(r, "DELETE", url, 409);
    await call(r, "POST", jobs, 400, { ...job, deadline: "2000-01-01" });
    const draft = await call(r, "POST", jobs, 201, job);
    await call(r, "DELETE", jobs + "/" + draft.id, 204);
    const next = await call(r, "POST", jobs, 201, {
      ...job,
      title: "Batch test",
      terms: null,
    });
    const path = jobs + "/" + next.id;
    await call(r, "PATCH", path + "/status", 200, { status: "OPEN" });
    const applyNext = "internships/" + next.id + "/applications";
    const first = await call(s, "POST", applyNext, 201);
    const secondApp = await call(b, "POST", applyNext, 201);
    await call(r, "PATCH", path + "/shortlist", 404, {
      applicationIds: [first.id, a2.id],
    });
    await page
      .getByRole("link", { name: "Dashboard", exact: true })
      .first()
      .click();
    await page.getByRole("link", { name: "Review pending (2)" }).click();
    await button(page, "Select visible pending (2)").click();
    await button(page, "Shortlist selected").click();
    const confirmBatch = page.getByRole("dialog", {
      name: "Confirm shortlist",
    });
    await expect(confirmBatch).toContainText("Java student");
    await expect(confirmBatch).toContainText("Second student");
    await confirmBatch
      .getByLabel("Shared feedback")
      .fill("Selected for the next round");
    await button(confirmBatch, "Confirm shortlist").click();
    await expect(page.getByText("Shortlisted 2 for Batch test.")).toBeVisible();
    for (const [headers, app] of [
      [s, first],
      [b, secondApp],
    ]) {
      const record = (
        await call(headers, "GET", "students/me/applications")
      ).find((row) => row.id === app.id);
      expect(record.status).toBe("SHORTLISTED");
      expect(record.recruiterNote).toBe("Selected for the next round");
    }
    await p.setViewportSize({ width: 375, height: 812 });
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  } finally {
    for (const email of emails)
      sql("delete from users where email='" + email + "'");
  }
});
