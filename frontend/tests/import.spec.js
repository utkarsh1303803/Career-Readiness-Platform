import JSZip from "jszip";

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
test("review and import only selected profile fields", async ({
  page,
  request,
}) => {
  test.setTimeout(90000);
  page.setDefaultTimeout(12000);
  const email = randomUUID() + "@example.invalid",
    password = randomUUID();
  const api = "/api/v1/",
    root = api + "students/me/",
    endpoint = root + "resume/import";
  try {
    const reg = await request.post(api + "auth/register", {
      data: { email, password, name: "Example Test" },
    });
    expect(reg.status()).toBe(201);
    const pair = await (
      await request.post(api + "auth/login", { data: { email, password } })
    ).json();
    const headers = { Authorization: "Bearer " + pair.accessToken };
    const b = headers;
    async function read(path) {
      const res = await request.get(root + path, { headers });
      expect(res.ok()).toBeTruthy();
      return res.json();
    }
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
          "Institution: Sample College",
          "Degree: B.Tech",
          "Graduation Year: 2027",
          "Languages: SQL, Java",
          "Project: Road Planner",
          "Certification: Cloud Fundamentals | Sample Academy | 2024-06-10",
          "Education: Four years of software development and testing experience in college projects. Designed several applications with a team and documented all the features in detail for other developers to maintain.",
        ]
          .map((x) => "<w:p><w:r><w:t>" + x + "</w:t></w:r></w:p>")
          .join("") +
        "</w:body></w:document>",
    );

    const original = await z.generateAsync({ type: "nodebuffer" });
    const upload = await request.post(root + "resume", {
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

    const { revision } = await read("resume");
    const url = endpoint + "/preview?revision=" + revision;
    const draft = await (await request.post(url, { headers })).json();
    expect(draft.draft.institution).toEqual("Sample College");
    if (process.env.CHECK_GROQ) {
      const ai = await (
        await request.post(url + "&ai=true", { headers })
      ).json();
      console.log("Groq enabled for this preview", ai.ai);
      expect(ai.draft.projects.length).toBeGreaterThan(0);
    }
    expect((await read("projects")).length).toBe(0);
    await page.goto("/login");
    await page.fill("[name=email]", email);
    await page.fill("[name=password]", password);
    const button = (name) => page.getByRole("button", { name, exact: true });
    await button("Sign in").click();
    await page.getByText("My profile", { exact: true }).first().click();
    await button("Import from resume").click();
    await button("Scan locally").click();
    const d = page.getByRole("dialog");
    for (const name of [
      "Institution",
      "Degree",
      "Graduation year",
      "SQL",
      "Road Planner",
      "Cloud Fundamentals",
    ])
      await d.getByRole("checkbox", { name, exact: true }).check();
    await d.getByLabel("SQL level").selectOption("3");
    await button("Save selected (6)").click();
    await d.waitFor({ state: "hidden" });
    const cv = await read("cv");
    expect(cv).toMatchObject({
      institution: "Sample College",
      degree: "B.Tech",
      graduationYear: 2027,
      skills: [{ name: "SQL", level: 3, evidenceType: "SELF_DECLARED" }],
      projects: [{ title: "Road Planner" }],
      certifications: [{ title: "Cloud Fundamentals" }],
    });
    const next = await (await request.post(url, { headers })).json();
    expect(next.draft.projects).toHaveLength(0);
    expect(next.draft.certifications).toHaveLength(0);
    expect(next.draft.degree).toBe("");
    const data = {
      revision,
      skills: [],
      projects: [{ title: "Road Planner" }],
      certifications: [],
      degree: "Other",
    };
    expect(await (await request.post(endpoint, { headers, data })).json()).toBe(
      0,
    );
    expect(
      (
        await request.post(endpoint, {
          headers,
          data: { ...data, revision: randomUUID() },
        })
      ).status(),
    ).toBe(409);
    await page.setContent(
      "<p>Project: Inventory Dashboard</p><p>Technical Skills: Python, Java</p>",
    );
    const pdf = await page.pdf();
    const uploadPdf = await request.post(root + "resume", {
      headers,
      multipart: {
        file: { name: "resume.pdf", mimeType: "application/pdf", buffer: pdf },
      },
    });
    expect(uploadPdf.ok()).toBeTruthy();
    const current = await read("resume");
    expect((await request.post(url, { headers })).status()).toBe(409);
    const result = await request.post(
      endpoint + "/preview?revision=" + current.revision,
      { headers },
    );
    expect(result.ok()).toBeTruthy();
    const pdfDraft = await result.json();
    expect(pdfDraft.skills.map((s) => s.name)).toContain("Python");
    expect(pdfDraft.draft.projects[0].title).toBe("Inventory Dashboard");
  } finally {
    sql("delete from users where email='" + email + "'");
  }
});
