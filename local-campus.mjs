import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
const { accounts, only, recruiter, college } = JSON.parse(
  readFileSync(0, "utf8").trim(),
);
const batch = accounts[0].email.split("-")[1];
if (
  !/^[a-f0-9]{10}$/.test(batch) ||
  accounts.length !== 124 ||
  accounts.some(
    (a, i) =>
      a.email !== "campus-" + batch + "-" + (i + 1) + "@example.invalid",
  ) ||
  ![recruiter, college].every((s) => /^[a-z0-9-]+@example\.invalid$/.test(s))
)
  throw Error("Invalid demo identities");
const docker = (...args) =>
  execFileSync("docker", ["compose", ...args], { encoding: "utf8" }).trim();
if (
  docker("exec", "-T", "backend", "printenv", "SPRING_PROFILES_ACTIVE") !==
    "dev" ||
  docker("port", "backend", "8080") !== "127.0.0.1:8080"
)
  throw Error("Local dev only");
function query(input) {
  return execFileSync(
    "docker",
    [
      "compose",
      "exec",
      "-T",
      "db",
      "psql",
      "-X",
      "-U",
      "career",
      "-d",
      "career",
      "-Atq",
      "-v",
      "ON_ERROR_STOP=1",
      "-v",
      "batch=" + batch,
      "-v",
      "recruiter=" + recruiter,
      "-v",
      "college=" + college,
    ],
    { input, encoding: "utf8" },
  ).trim();
}
const existing = new Set(
  query(
    "select email from users where email like 'campus-'||:'batch'||'-%'",
  ).split("\n"),
);
const first =
  "Aanya Ishaan Shreya Aditya Nisha Rohan Diya Aman Kritika Manav Neha Abhay Priya Harsh Kavya Om Siya Parth Tara Kunal".split(
    " ",
  );
const last = "Malhotra Chouhan Iyer Bansal Sheikh Yadav".split(" ");
let created = 0;
for (const [i, a] of accounts.entries()) {
  if (existing.has(a.email)) continue;
  if (created && created % 48 === 0) await sleep(61000);
  const name =
    i < 120
      ? first[i % 20] + " " + last[Math.floor(i / 20)]
      : "Sample recruiter " + (i - 119);
  const register = () =>
    fetch("http://127.0.0.1:8080/api/v1/auth/register", {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...a, name }),
    });
  let res = await register();
  if (res.status === 429) {
    await sleep(61000);
    res = await register();
  }
  if (!res.ok)
    throw Error("Demo registration " + (i + 1) + " HTTP " + res.status);
  await res.text();
  created++;
  if (created % 12 === 0) console.log(created, "demo accounts registered");
}
if (!only) console.log(query(readFileSync("local-campus.sql", "utf8")));
