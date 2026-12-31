import JSZip from "jszip";
import { readFileSync } from "node:fs";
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
test("resume upload, replacement and private application copy", async ({
  page,
  context,
  request,
}) => {
  test.setTimeout(240000);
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
      description: "Parser",
      link: "",
    });
    const jobs = "company/internships";
    await call(s, "GET", jobs, 403);
    await login(page, rec);
    await page.getByText("Manage internships").click();
    await page.getByLabel("Company name").fill("Test company");
    await page.getByLabel("Industry").fill("Software");
    await page.getByLabel("About the company").fill("Practice employer");
    await button(page, "Save company").click();
    await button(page, "New internship").click();
    await page.getByLabel("Position title").fill(title);
    await page.getByLabel("Job description").fill("Build APIs");
    await page.getByLabel("Location").fill("Indore");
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
    const p = await context.newPage(),
      pdf = await p.pdf();
    await login(p, student);
    const nav = (name) => p.getByText(name, { exact: true }).click();
    await nav("My profile");
    const picker = p.getByLabel("Resume file");
    const endpoint = "/api/v1/students/me/resume";
    const invalid = await request.post(endpoint, {
      headers: s,
      multipart: {
        file: {
          name: "bad.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("invalid"),
        },
      },
    });
    expect(invalid.status()).toBe(415);
    await picker.setInputFiles({
      name: "test.pdf",
      mimeType: "application/pdf",
      buffer: pdf,
    });
    await expect(p.locator(".fileTitle")).toContainText("test.pdf");
    await button(p, "View resume").click();
    const pdfDialog = p.getByRole("dialog", { name: "Resume preview" });
    await expect(pdfDialog.locator("iframe")).toHaveAttribute("src", /^blob:/);
    await button(pdfDialog, "Close").click();
    await expect(p.getByRole("dialog")).toHaveCount(0);
    const download = p.waitForEvent("download");
    await button(p, "Download file").click();
    expect(
      readFileSync(await (await download).path()).equals(pdf),
    ).toBeTruthy();
    await call(b, "GET", "students/me/resume/download", 404);
    await nav("Dashboard");
    await nav("Internships");
    const card = p.locator(".sheet").filter({ hasText: title });
    await button(card, "Apply now").click();
    await card.getByLabel("Resume attachment").selectOption("upload");
    p.on("dialog", (d) => d.accept());
    await button(card, "Apply").click();
    await expect(p.getByText("APPLIED", { exact: true })).toBeVisible();
    const [a] = await call(s, "GET", "students/me/applications");
    const urlFile = "company/applications/" + a.id + "/resume";
    await call(other.headers, "GET", urlFile, 404);
    await nav("Dashboard");
    await nav("My profile");
    const docx = execFileSync(process.platform === "win32" ? "py" : "python3", [
      "-c",
      `import io,sys,zipfile
out=io.BytesIO()
with zipfile.ZipFile(out,'w') as z:
 z.writestr('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
 z.writestr('_rels/.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
 z.writestr('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Resume</w:t></w:r></w:p></w:body></w:document>')
sys.stdout.buffer.write(out.getvalue())`,
    ]);
    await picker.setInputFiles({
      name: "new.docx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      buffer: docx,
    });
    await expect(p.locator(".fileTitle")).toContainText("new.docx");
    await button(p, "View resume").click();
    const wordDialog = p.getByRole("dialog", { name: "Resume preview" });
    await expect(
      wordDialog.frameLocator("iframe").getByText("Resume", { exact: true }),
    ).toBeVisible();
    await button(wordDialog, "Close").click();
    await expect(p.getByRole("dialog")).toHaveCount(0);
    await button(p, "Remove file").click();
    await expect(button(p, "Upload resume")).toBeVisible();
    await button(page, "View candidates").click();
    await page
      .getByRole("combobox", { name: "Resume", exact: true })
      .selectOption("Uploaded file");
    await button(page, "Review application").click();
    await button(page, "View resume").click();
    const submitted = page.getByRole("dialog", { name: "Resume preview" });
    await expect(submitted).toContainText("test.pdf");
    await expect(submitted.locator("iframe")).toHaveAttribute("src", /^blob:/);
    await button(submitted, "Close").click();
    const copy = await request.get("/api/v1/" + urlFile, { headers: r });
    expect(copy.status()).toBe(200);
    expect((await copy.body()).equals(pdf)).toBeTruthy();
    await call(s, "DELETE", "applications/" + a.id, 204);
    await call(r, "GET", urlFile, 404);
    await test.step("submit a reviewed version and preserve its bytes after profile removal", async () => {
      const z = new JSZip();
      z.file(
        "[Content_Types].xml",
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      );
      z.file(
        "_rels/.rels",
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      );
      z.file(
        "word/document.xml",
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
          [
            "Sample Student",
            "Career Objective: Build reliable software with a development team.",
            "Technical Skills:",
            "Languages: SQL",
            "Education: Four years of software development and testing experience in college projects. Designed several applications with a team and documented all the features in detail for other developers to maintain.",
          ]
            .map((x) => "<w:p><w:r><w:t>" + x + "</w:t></w:r></w:p>")
            .join("") +
          "</w:body></w:document>",
      );

      const original = await z.generateAsync({ type: "nodebuffer" });
      const upload = await request.post(endpoint, {
        headers: b,
        multipart: {
          file: {
            name: "source.docx",
            mimeType:
              "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            buffer: original,
          },
        },
      });
      expect(upload.ok()).toBeTruthy();
      const studentPage = await context.newPage();
      await login(studentPage, second);
      studentPage.setDefaultTimeout(15000);
      await studentPage.waitForURL("**/student**");
      await studentPage.evaluate((id) => {
        history.pushState({}, "", "/student/internships?job=" + id);
        dispatchEvent(new PopStateEvent("popstate"));
      }, job.id);
      const opening = studentPage.locator("#job-" + job.id);
      await button(opening, "Generate resume").click();
      const review = studentPage.getByRole("dialog");
      await button(review, "Java").click({ timeout: 60000 });
      await review.getByLabel(/I confirm I have/).check();
      await button(review, "Confirm and create resume").click();
      await expect(review.getByRole("switch")).toBeChecked({ timeout: 60000 });
      const [version] = await call(b, "GET", "students/me/resume-versions");
      const id = version.versionId;
      const path =
        "internships/" + job.id + "/applications?resumeVersionId=" + id;
      await call(s, "POST", path, 409);
      await call(b, "POST", path + "&attachResume=true", 400);
      const generated = await request.get(
        "/api/v1/students/me/resume-tailor/" + id + "/download?format=docx",
        { headers: b },
      );
      expect(generated.ok()).toBeTruthy();
      const expected = await generated.body();
      expect(expected.equals(original)).toBeFalsy();
      await studentPage.keyboard.press("Escape");
      await button(opening, "Apply now").click();
      const select = opening.getByLabel("Resume attachment");
      await expect(select).toHaveValue(String(id));
      await select.selectOption("upload");
      await select.selectOption(String(id));
      await button(opening, "View resume").click();
      const preview = studentPage.getByRole("dialog", {
        name: "Resume preview",
      });
      await expect(preview.locator("iframe")).toHaveAttribute("src", /^blob:/);
      await button(preview, "Close").click();
      studentPage.once("dialog", (dialog) => dialog.accept());
      await button(opening, "Apply").click();
      await expect(
        studentPage.getByText("APPLIED", { exact: true }),
      ).toBeVisible();
      const [submitted] = await call(b, "GET", "students/me/applications");
      expect(submitted.uploadedResumeName).toMatch(/_v1\.docx$/);
      const info = await call(b, "GET", "students/me/resume");
      await call(
        b,
        "DELETE",
        "students/me/resume?revision=" + info.revision,
        204,
      );
      const fileUrl = "company/applications/" + submitted.id + "/resume";
      await call(other.headers, "GET", fileUrl, 404);
      const sent = await request.get("/api/v1/" + fileUrl, { headers: r });
      expect(sent.status()).toBe(200);
      expect((await sent.body()).equals(expected)).toBeTruthy();
      await call(b, "DELETE", "applications/" + submitted.id, 204);
      await call(r, "GET", fileUrl, 404);
    });
  } finally {
    for (const email of emails)
      sql("delete from users where email='" + email + "'");
  }
});
