import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import { chromium, expect } from "@playwright/test";
const config = JSON.parse(readFileSync(0, "utf8").trim());
const batch = config["demo-comparison"];
if (!/^[a-f0-9]{10}$/.test(batch.email)) throw Error("Wrong fixture ID");
function sql(input) {
  return execFileSync(
    "docker",
    [
      "compose",
      "exec",
      "-T",
      "db",
      "psql",
      "-X",
      "-v",
      "ON_ERROR_STOP=1",
      "-U",
      "career",
      "-d",
      "career",
      "-Atq",
    ],
    { input, encoding: "utf8" },
  ).trim();
}
async function call(token, path, method = "GET", data) {
  const upload = data instanceof FormData;
  const response = await fetch("http://127.0.0.1:8080/api/v1/" + path, {
    method,
    redirect: "error",
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(!upload && data ? { "Content-Type": "application/json" } : {}),
    },
    body: upload ? data : JSON.stringify(data),
  });
  if (!response.ok)
    throw Error(method + " " + path + " failed " + response.status);
  const result = await response.text();
  return result ? JSON.parse(result) : null;
}
async function login(info, role) {
  const { accessToken } = await call(null, "auth/login", "POST", info);
  const me = await call(accessToken, "auth/me");
  if (me.role !== role || !Number.isSafeInteger(me.id))
    throw Error("Role mismatch");
  return { token: accessToken, id: me.id };
}
const { token: r } = await login(config.recruiter, "RECRUITER");
const college = await login(config["demo-college"], "COLLEGE");
const depts = await call(college.token, "college/departments");
const ids = ["Computer Science", "Information Technology"].map(
  (n) => depts.find((d) => d.name === n && d.programme === "BTech")?.id,
);
if (!ids.every(Number.isSafeInteger)) throw Error("Run local-demo.ps1 first");
const skills = ["Java", "Spring Boot", "SQL", "PostgreSQL", "Git"];
const requirements = skills.map((s, i) => {
  const skillId = Number(sql("select id from skills where name='" + s + "'"));
  if (!skillId) throw Error("Missing " + s);
  return {
    skillId,
    minLevel: [4, 4, 3, 3, 2][i],
    requirementType: i < 3 ? "REQUIRED" : "PREFERRED",
  };
});
const base = "company/internships";
const title = "Java Backend Intern (Sample)";
const description =
  "About the role\nSample data for candidate comparison. Work with the platform team on a campus hiring API.\nKey responsibilities\n- Build and test Spring Boot endpoints\n- Design SQL queries and review pull requests\nRequired skills\nJava, Spring Boot, SQL\nPreferred skills\nPostgreSQL and Git\nBenefits\nMentorship and weekly code reviews.";
let job = (await call(r, base)).find((j) => j.title === title);
if (job && job.description !== description)
  throw Error("Existing posting has the same title");
if (!job)
  job = await call(r, base, "POST", {
    title,
    description,
    location: "Indore",
    mode: "HYBRID",
    deadline: sql("select current_date+60"),
    requirements,
    terms: {
      minCgpa: 6.5,
      monthlyStipend: 18000,
      durationMonths: 6,
      vacancies: 5,
      branches: "CSE,IT",
      graduationYear: 2027,
      maxBacklogs: 1,
    },
  });
if (job.status === "DRAFT")
  job = await call(r, base + "/" + job.id + "/status", "PATCH", {
    status: "OPEN",
  });
if (job.status !== "OPEN") throw Error("Sample job is closed");
const url = base + "/" + job.id + "/candidates";
const people = [
  [
    "Aarav Sharma",
    "54342",
    "Library lending API",
    "Handled concurrent book reservations with transaction locks and integration tests.",
  ],
  [
    "Meera Joshi",
    "43332",
    "Campus placement tracker",
    "Built a Spring Boot workflow for applications and indexed recruiter searches.",
  ],
  [
    "Kabir Khan",
    "32s02",
    "Hostel booking system",
    "Implemented room allocation in Java and tested overlapping dates.",
  ],
  [
    "Isha Patel",
    "22531",
    "Sales reporting dashboard",
    "Used PostgreSQL window functions to track weekly revenue and repeat buyers.",
  ],
  [
    "Riya Verma",
    "453s2",
    "Clinic scheduler",
    "Implemented appointment conflicts and automated API tests.",
  ],
  [
    "Arjun Rao",
    "4s430",
    "Warehouse stock ledger",
    "Designed SQL reconciliation queries and Java inventory imports.",
  ],
  [
    "Sneha Jain",
    "33322",
    "Course registration",
    "Added capacity limits and validation to a Spring registration service.",
  ],
  [
    "Dev Malik",
    "s2s01",
    "Student directory",
    "Created a searchable Java directory with CSV imports.",
  ],
  [
    "Ananya Das",
    "55452",
    "Payment reconciliation",
    "Implemented idempotent imports and validated settlement totals against a ledger.",
  ],
  [
    "Vihaan Roy",
    "40232",
    "Bus pass portal",
    "Built a Java approval workflow with a PostgreSQL audit table.",
  ],
  [
    "Tanvi Gupta",
    "34302",
    "Support ticket API",
    "Added paging, role checks and service tests for issue tracking.",
  ],
  [
    "Nikhil Sen",
    "1s200",
    "Expense notebook",
    "Built a Java expense tracker and a monthly SQL summary.",
  ],
  [
    "Aditi Singh",
    "44442",
    "Event check-in",
    "Prevented duplicate check-ins using a database constraint.",
  ],
  [
    "Rahul Nair",
    "45332",
    "Order fulfilment",
    "Added transactional stock updates and request validation.",
  ],
  [
    "Kavya Shah",
    "20210",
    "Recipe manager",
    "Created a console search tool with basic SQL filters.",
  ],
  [
    "Yash Kapoor",
    "34222",
    "Travel planner",
    "Added trip sharing and date filters to a Spring Boot service.",
  ],
];
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({ baseURL: "http://localhost:5173" });
  for (const [i, [name, levels, project, detail]] of people.entries()) {
    const email = "sample-" + batch.email + "-" + i + "@example.invalid";
    const password = createHmac("sha256", batch.password)
      .update(email)
      .digest("hex")
      .slice(0, 32);
    if (!sql("select id from users where email='" + email + "'"))
      await call(null, "auth/register", "POST", { email, password, name });
    const { id, token } = await login({ email, password }, "STUDENT");
    if (
      sql(
        "select id from application where student_id=" +
          id +
          " and internship_id=" +
          job.id,
      )
    )
      continue;
    const branch = i % 2 ? "IT" : "CSE";
    const cgpa = (680 + ((i * 47) % 285)) / 100;
    await call(token, "students/me/profile", "PUT", {
      department: branch,
      institution: "Sample Institute of Technology",
      degree: "BTech",
      graduationYear: 2027,
      year: 4,
      cgpa,
      backlogs: i % 5 === 0 ? 1 : 0,
      tenthPercent: 80 + (i % 9),
      twelfthPercent: 76 + (i % 13),
      headline: "Backend engineering student",
      bio: detail,
    });
    const rows = [...levels].flatMap((v, k) =>
      v === "0"
        ? []
        : [
            "(" +
              [
                id,
                requirements[k].skillId,
                v === "s" ? 4 : Number(v),
                v === "s" ? "'SELF_DECLARED'" : "'ASSESSED'",
                v === "s" ? "null" : "current_date",
                v === "s" ? 4 : "null",
              ].join(",") +
              ")",
          ],
    );
    sql(
      "BEGIN; INSERT INTO roster(department_id,student_id) VALUES (" +
        ids[i % 2] +
        "," +
        id +
        ") ON CONFLICT DO NOTHING; INSERT INTO student_skill(user_id,skill_id,level,evidence_type,assessed_on,declared_level) VALUES " +
        rows.join(",") +
        " ON CONFLICT DO NOTHING; COMMIT;",
    );
    if (
      !(await call(token, "students/me/projects")).some(
        (p) => p.title === project,
      )
    )
      await call(token, "students/me/projects", "POST", {
        title: project,
        description: detail,
      });
    let params = "?attachResume=" + (i % 3 === 0);
    if (i % 3 === 1) {
      await page.setContent(
        '<body style="font:17px Arial;margin:60px;color:#142a46"><p>PATHWISE / SAMPLE RESUME</p><h1>' +
          name +
          "</h1><p>BTech " +
          branch +
          " | 2027 | CGPA " +
          cgpa +
          "</p><hr><h2>Project</h2><h3>" +
          project +
          "</h3><p>" +
          detail +
          "</p><h2>Technical skills</h2><p>" +
          skills.filter((_, k) => levels[k] !== "0").join(" / ") +
          "</p></body>",
      );
      const form = new FormData();
      form.append(
        "file",
        new Blob([await page.pdf({ format: "A4" })], {
          type: "application/pdf",
        }),
        name.replace(" ", "-") + ".pdf",
      );
      const uploaded = await call(token, "students/me/resume", "POST", form);
      params = "?uploadRevision=" + uploaded.revision;
    }
    const a = await call(
      token,
      "internships/" + job.id + "/applications" + params,
      "POST",
    );
    console.log(name, a.match.score, a.match.band);
    if (i === 15) await call(token, "applications/" + a.id, "DELETE");
    else if (i >= 12)
      await call(r, "company/applications/" + a.id + "/status", "PATCH", {
        status: i === 14 ? "REJECTED" : "SHORTLISTED",
        note:
          i === 14
            ? "Sample feedback: Practice Spring Boot controllers."
            : "Sample feedback: Ready for a project discussion.",
      });
  }
  const entries = await call(r, url);
  console.log("Opening", job.id, "applications", entries.length);
  for (const stage of ["APPLIED", "SHORTLISTED", "REJECTED", "WITHDRAWN"])
    console.log(stage, entries.filter((a) => a.status === stage).length);
  const pending = entries.filter((a) => a.status === "APPLIED");
  if (pending.length >= 2) {
    await page.goto("/login");
    await page.fill("[name=email]", config.recruiter.email);
    await page.fill("[name=password]", config.recruiter.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL("**/company");
    await page.evaluate((id) => {
      history.pushState(
        {},
        "",
        "/company/internships?view=candidates&job=" + id + "&stage=APPLIED",
      );
      dispatchEvent(new PopStateEvent("popstate"));
    }, job.id);
    const sample = pending
      .filter((a) => people.some((p) => p[0] === a.studentName))
      .slice(0, 4);
    for (const a of sample)
      await page
        .getByRole("checkbox", { name: "Select " + a.studentName, exact: true })
        .check({ timeout: 6000 });
    await page
      .getByRole("button", { name: "Compare candidates", exact: true })
      .click();
    const comparison = page.getByRole("region", {
      name: "Candidate comparison",
    });
    for (const a of sample)
      await expect(comparison).toContainText(a.studentName);
    await page
      .getByRole("button", { name: "Shortlist selected", exact: true })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Confirm shortlist" }),
    ).toBeVisible();
    await page.getByRole("dialog").getByText("Cancel", { exact: true }).click();
    console.log("Comparison and shortlist preview verified");
  }
} finally {
  await browser.close();
}
