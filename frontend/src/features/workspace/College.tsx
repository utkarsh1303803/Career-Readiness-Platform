import { useList } from "../../components/ui/useList";
import { Skeleton } from "../../components/ui/Kit";
import { ReadinessRing } from "../../components/charts";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, GraduationCap } from "lucide-react";
import {
  read,
  catalog,
  useSave,
  Bar,
  dept,
  type Dept,
  type Named,
} from "./shared";
type Student = { studentId: number; student: string; departmentId: number };
type Gap = {
  departmentId: number;
  skill: string;
  assessed: number;
  students: number;
  belowTarget: number;
  met: number;
};
type Readiness = {
  departmentId: number;
  targets: number;
  assessed: number;
  met: number;
  students: number;
};
type Outcome = { departmentId: number; status: string; applications: number };
type Program = {
  id: number;
  departmentId: number;
  skillId: number;
  title: string;
  starts: string;
  ends: string;
  enrollments: { studentId: number; status: string }[];
};
const base = "/college/training-programs";
export default function College() {
  const rosterList = useList(),
    trainingList = useList(),
    activityList = useList();
  const [role, pick] = useState(0),
    [tab, select] = useState("Overview"),
    [report, exportType] = useState("readiness");
  const [editing, edit] = useState<Program | null>();
  const [failed, fail] = useState(false);
  const { save, busy, message } = useSave();
  const lists = useQuery({
    queryKey: ["college-list"],
    queryFn: async () => {
      const [roles, depts, students, programs, skills, outcomes] =
        await Promise.all([
          read<Named[]>("/roles"),
          read<Dept[]>("/college/departments"),
          read<Student[]>("/college/students"),
          read<Program[]>(base),
          catalog(),
          read<Outcome[]>("/college/analytics/internships"),
        ]);
      return { roles, depts, students, programs, skills, outcomes };
    },
  });
  const roleId = role || lists.data?.roles[0]?.id;
  const summary = useQuery({
    queryKey: ["college-report", roleId],
    enabled: !!roleId,
    queryFn: async () => {
      const [rows, gaps] = await Promise.all([
        read<Readiness[]>("/college/analytics/readiness?roleId=" + roleId),
        read<Gap[]>("/college/analytics/skill-gaps?roleId=" + roleId),
      ]);
      return { rows, gaps };
    },
  });
  async function download() {
    fail(false);
    try {
      const csv = await read<string>(
        "/college/reports/export?type=" + report + "&roleId=" + roleId,
      );
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      a.download = report + ".csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch {
      fail(true);
    }
  }
  if (lists.isError || summary.isError)
    return (
      <main>
        <button
          onClick={() => {
            lists.refetch();
            if (roleId) summary.refetch();
          }}
        >
          Unable to load college data. Retry
        </button>
      </main>
    );
  if (!lists.data || !summary.data)
    return (
      <main aria-busy="true">
        <Skeleton />
      </main>
    );
  const { depts, students, roles, programs, skills, outcomes } = lists.data;
  const { gaps, rows } = summary.data;
  const skillsInRole = [...new Set(gaps.map((g) => g.skill))];
  const name = (id: number) => dept(depts.find((d) => d.id === id)!);
  const roster = rosterList(
    students,
    "roster",
    (s) => s.student + " " + s.studentId + " " + name(s.departmentId),
    (s) => name(s.departmentId),
  );
  const training = trainingList(
    programs,
    "programs",
    (p) => p.title + " " + name(p.departmentId),
    (p) => name(p.departmentId),
  );
  const participation = activityList(
    programs,
    "participation",
    (p) => p.title,
    (p) => name(p.departmentId),
  );
  const count = (key: "targets" | "assessed" | "met") =>
    rows.reduce((n, r) => n + r[key], 0);
  const activity = (p: Program) =>
    p.enrollments.filter((e) => e.status !== "DROPPED").length;
  const total = outcomes.reduce((n, o) => n + o.applications, 0);
  return (
    <main className="workspace">
      <Link to="/college">
        <ArrowLeft size={18} />
        Dashboard
      </Link>
      <div className="row">
        <div>
          <small>COLLEGE</small>
          <h1>Department insights</h1>
        </div>
        <label>
          Target role
          <select value={roleId} onChange={(e) => pick(+e.target.value)}>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="hireTabs">
        {["Overview", "Students", "Training"].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => select(t)}>
            {t}
          </button>
        ))}
      </div>
      {!depts.length ? (
        <section className="sheet">
          <GraduationCap />
          <h2>No assigned departments</h2>
          <p>
            An administrator can add departments and assign students from
            Management.
          </p>
        </section>
      ) : tab === "Overview" ? (
        <>
          <div className="collegeKpi grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ["Students", students.length],
              ["Targets met", count("met") + " / " + count("targets")],
              ["Needs assessment", count("targets") - count("assessed")],
              ["Applications", total],
            ].map(([label, n]) => (
              <div key={label} className="sheet">
                <p>{label}</p>
                <h2>{n}</h2>
              </div>
            ))}
          </div>
          <div className="grid md:grid-cols-2 gap-5">
            <section className="sheet">
              <h2>Department readiness</h2>
              {!!count("targets") && (
                <ReadinessRing
                  value={Math.round((100 * count("met")) / count("targets"))}
                />
              )}
              <p>
                Assessed targets met across all enrolled students. Missing
                assessments stay in the denominator.
              </p>
              {rows.map((r) => (
                <div key={r.departmentId}>
                  <h3>
                    {name(r.departmentId)} &middot; {r.students} students
                  </h3>
                  <Bar value={r.met} total={r.targets} />
                </div>
              ))}
            </section>
            <section className="sheet">
              <h2>Internship outcomes</h2>
              <p>Current status of applications across all roles</p>
              {["APPLIED", "SHORTLISTED", "REJECTED", "WITHDRAWN"].map((s) => {
                const n = outcomes
                  .filter((o) => o.status === s)
                  .reduce((a, o) => a + o.applications, 0);
                return (
                  <div key={s}>
                    <h3>
                      {s.toLowerCase()} &middot; {n}
                    </h3>
                    <Bar value={n} total={total} />
                  </div>
                );
              })}
            </section>
          </div>
          <section className="sheet">
            <h2>Skill gaps</h2>
            <p>
              Each cell shows students below target out of those assessed.
              Darker shading means a larger proportion below target.
            </p>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Department</th>
                    {skillsInRole.map((s) => (
                      <th key={s}>{s}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {depts.map((d) => (
                    <tr key={d.id}>
                      <th>{dept(d)}</th>
                      {skillsInRole.map((s) => {
                        const g = gaps.find(
                          (x) => x.skill === s && x.departmentId === d.id,
                        );
                        return (
                          <td
                            key={s}
                            style={{
                              background: g?.assessed
                                ? "rgba(235,131,45," +
                                  (0.08 + (0.36 * g.belowTarget) / g.assessed) +
                                  ")"
                                : undefined,
                            }}
                          >
                            {g?.assessed
                              ? g.belowTarget + " / " + g.assessed
                              : "Unassessed"}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="sheet">
            <h2>Training participation</h2>
            {!programs.length && <p>No training programs yet.</p>}
            {participation.tools}
            {participation.items.map((p) => (
              <div key={p.id}>
                <h3>
                  {p.title} &middot; {activity(p)} participating
                </h3>
                <Bar
                  value={activity(p)}
                  total={
                    students.filter((s) => s.departmentId === p.departmentId)
                      .length
                  }
                />
              </div>
            ))}
          </section>
          <div className="row">
            <label>
              Report
              <select
                value={report}
                onChange={(e) => exportType(e.target.value)}
              >
                {["readiness", "skill-gaps", "internships", "training"].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
            </label>
            <button className="primary" onClick={download}>
              <Download />
              Export CSV
            </button>
          </div>
          {failed && <em>Export failed. Retry.</em>}
        </>
      ) : tab === "Students" ? (
        <section className="sheet">
          <h2>Student roster</h2>
          {!students.length && <p>No assigned students yet.</p>}
          {roster.tools}
          {roster.items.map((s) => (
            <div className="row" key={s.studentId}>
              <b>
                {s.student} &middot; #{s.studentId}
              </b>
              {name(s.departmentId)}
            </div>
          ))}
        </section>
      ) : (
        <>
          <button className="primary" onClick={() => edit(null)}>
            New program
          </button>
          {editing !== undefined && (
            <form
              className="sheet"
              key={editing?.id ?? 0}
              onSubmit={(e) => {
                e.preventDefault();
                const v = Object.fromEntries(new FormData(e.currentTarget));
                save({
                  method: editing ? "PUT" : "POST",
                  url: base + (editing ? "/" + editing.id : ""),
                  body: {
                    ...v,
                    departmentId:
                      editing?.departmentId ?? Number(v.departmentId),
                    skillId: Number(v.skillId),
                  },
                })
                  .then(() => edit(undefined))
                  .catch(() => {});
              }}
            >
              <label>
                Program title
                <input
                  name="title"
                  maxLength={150}
                  defaultValue={editing?.title}
                  required
                />
              </label>
              <label>
                Department
                <select
                  name="departmentId"
                  disabled={!!editing}
                  defaultValue={editing?.departmentId}
                >
                  {depts.map((d) => (
                    <option value={d.id} key={d.id}>
                      {dept(d)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Skill
                <select name="skillId" defaultValue={editing?.skillId}>
                  {skills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Start date
                <input
                  name="starts"
                  type="date"
                  required
                  defaultValue={editing?.starts}
                />
              </label>
              <label>
                End date
                <input
                  name="ends"
                  type="date"
                  required
                  defaultValue={editing?.ends}
                />
              </label>
              <div className="row">
                <button className="primary" disabled={busy}>
                  Save program
                </button>
                <button type="button" onClick={() => edit(undefined)}>
                  Cancel
                </button>
              </div>
            </form>
          )}
          <p role="status">{message}</p>
          {training.tools}
          {training.items.map((p) => (
            <section key={p.id} className="sheet">
              <small>{name(p.departmentId)}</small>
              <h2>{p.title}</h2>
              <p>
                {skills.find((s) => s.id === p.skillId)?.name} / {p.starts} to{" "}
                {p.ends}
              </p>
              <div className="row">
                <button onClick={() => edit(p)}>Edit</button>
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "Delete this training program and its enrollments?",
                      )
                    )
                      save({ method: "DELETE", url: base + "/" + p.id }).catch(
                        () => {},
                      );
                  }}
                >
                  Delete program
                </button>
              </div>
              {students
                .filter((s) => s.departmentId === p.departmentId)
                .map((s) => (
                  <label className="row" key={s.studentId}>
                    {s.student} #{s.studentId}
                    <select
                      disabled={busy}
                      value={
                        p.enrollments.find((e) => e.studentId === s.studentId)
                          ?.status ?? ""
                      }
                      onChange={(e) =>
                        save({
                          method: "POST",
                          url: base + "/" + p.id + "/enroll",
                          body: {
                            studentId: s.studentId,
                            status: e.target.value,
                          },
                        }).catch(() => {})
                      }
                    >
                      <option disabled value="">
                        Not enrolled
                      </option>
                      <option value="ENROLLED">Enrolled</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="DROPPED">Dropped</option>
                    </select>
                  </label>
                ))}
            </section>
          ))}
        </>
      )}
    </main>
  );
}
