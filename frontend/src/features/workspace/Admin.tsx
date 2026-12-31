import { useList } from "../../components/ui/useList";
import { Skeleton } from "../../components/ui/Kit";
import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Plus } from "lucide-react";
import { dept, read, useSave, type Dept } from "./shared";
type Need = { skillId: number; minLevel: number; requirementType: string };
type Row = {
  id: number;
  name?: string;
  email?: string;
  role?: string;
  active?: boolean;
  category?: string;
  taxonomyCode?: string;
  requirements?: Need[];
  skillId?: number;
  level?: number;
  title?: string;
  instructions?: string;
  durationMinutes?: number;
  collegeId?: number;
  programme?: string;
  studentId?: number;
  departmentId?: number;
};
const sections = [
  "users",
  "skills",
  "roles",
  "resources",
  "departments",
  "roster",
];
const labels = [
  "account",
  "skill",
  "role",
  "resource",
  "department",
  "assignment",
];
export default function Admin({ userId }: { userId: number }) {
  const [tab, set] = useState("users"),
    [q, search] = useState("");
  const [editing, edit] = useState<Row | null>();
  const { save, busy, message } = useSave();
  const query = useQuery({
    queryKey: ["management"],
    queryFn: async () => {
      const data = await Promise.all(
        sections.map((k) => read<Row[]>("/admin/" + k)),
      );
      return Object.fromEntries(sections.map((k, i) => [k, data[i]])) as Record<
        string,
        Row[]
      >;
    },
  });
  const getRecords = useList();
  const data = query.data;
  if (!data)
    return (
      <main>
        {query.isError ? (
          <button onClick={() => query.refetch()}>Unable to load. Retry</button>
        ) : (
          <Skeleton />
        )}
      </main>
    );
  const label = labels[sections.indexOf(tab)];
  const url = "/admin/" + tab;
  const person = (id?: number) =>
    data.users.find((u) => u.id === id)?.name ?? "#" + id;
  const skill = (id?: number) => data.skills.find((s) => s.id === id)?.name;
  const department = (id?: number) =>
    data.departments.find((d) => d.id === id)?.name;
  function fields(r: Row) {
    switch (tab) {
      case "users":
        return [r.name, r.email, r.role, r.active ? "Active" : "Inactive"];
      case "skills":
        return [r.name, r.category, r.taxonomyCode];
      case "roles":
        return [
          r.name,
          r.requirements
            ?.map((n) => skill(n.skillId) + " " + n.minLevel)
            .join(", "),
        ];
      case "resources":
        return [
          r.title,
          skill(r.skillId),
          "Level " + r.level,
          r.durationMinutes + " min",
        ];
      case "departments":
        return [r.name, r.programme, person(r.collegeId)];
      default:
        return [person(r.studentId), department(r.departmentId)];
    }
  }
  const found = data[tab].filter((r) =>
    fields(r).join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  const { items: rows, tools } = getRecords(
    found.sort((a, b) => b.id - a.id),
    tab,
    (r) => String(r.id),
    (r) =>
      r.role ||
      r.category ||
      r.programme ||
      (r.level
        ? "Level " + r.level
        : r.departmentId
          ? "Department " + r.departmentId
          : ""),
    tab + ":" + q + ":" + data[tab].length,
    15,
    true,
  );
  return (
    <main className="workspace adminView">
      <Link to="/admin">
        <ArrowLeft /> Dashboard
      </Link>
      <h1>Management</h1>
      <div className="hireTabs">
        {sections.map((k) => (
          <button
            key={k}
            onClick={() => {
              set(k);
              search("");
            }}
            aria-pressed={k === tab}
          >
            {k}
          </button>
        ))}
        <Link to="/admin/assessments">Assessments</Link>
      </div>
      <div className="row">
        <input
          type="search"
          placeholder={"Search " + tab}
          aria-label={"Search " + tab}
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <button className="primary" onClick={() => edit(null)}>
          <Plus />
          Add {label}
        </button>
      </div>
      <p role="status">{message}</p>
      {tools}
      <section className="sheet scroll">
        <table aria-label={tab}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Record</th>
              <th>Details</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.id}</td>
                <th>{fields(r)[0]}</th>
                <td>{fields(r).slice(1).filter(Boolean).join(" / ")}</td>
                <td>
                  <div className="flex gap-4">
                    {!(tab === "users" && r.id === userId) && (
                      <>
                        {tab !== "roster" && tab !== "departments" && (
                          <button onClick={() => edit(r)}>Edit</button>
                        )}
                        {tab !== "departments" && (
                          <button
                            disabled={busy}
                            onClick={() => {
                              if (
                                confirm(
                                  tab === "roster"
                                    ? "Remove student access and associated training enrollments?"
                                    : tab === "users"
                                      ? "Deactivate this user?"
                                      : "Delete this record?",
                                )
                              )
                                save({
                                  url: url + "/" + r.id,
                                  method: "DELETE",
                                }).catch(() => {});
                            }}
                          >
                            {tab === "users" ? "Deactivate" : "Remove"}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No records found.</p>}
      </section>
      {editing !== undefined && (
        <Editor
          row={editing}
          data={data}
          tab={tab}
          label={label}
          created={() => search("")}
          close={() => edit(undefined)}
        />
      )}
    </main>
  );
}
function Editor({
  row: r,
  data,
  tab,
  label,
  close,
  created,
}: {
  row: Row | null;
  data: Record<string, Row[]>;
  tab: string;
  label: string;
  close: () => void;
  created: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const { save, busy, message } = useSave();
  const [needs, set] = useState<Need[]>(
    r?.requirements ?? [
      { skillId: data.skills[0]?.id, minLevel: 3, requirementType: "REQUIRED" },
    ],
  );
  const options = data.skills.map((s) => (
    <option value={s.id} key={s.id}>
      {s.name}
    </option>
  ));
  const next = data.skills.find((s) => !needs.some((n) => n.skillId === s.id));
  function patch(i: number, value: Partial<Need>) {
    set(needs.map((n, k) => (k === i ? { ...n, ...value } : n)));
  }
  return (
    <dialog
      aria-label={(r ? "Edit " : "Add ") + label}
      className="drawer"
      ref={dialog}
      onCancel={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const v: Record<string, unknown> = Object.fromEntries(
            new FormData(e.currentTarget),
          );
          if (tab === "roles") v.requirements = needs;
          if (tab === "users") v.active = v.active === "true";
          for (const k of [
            "level",
            "skillId",
            "durationMinutes",
            "studentId",
            "collegeId",
            "departmentId",
          ])
            if (k in v) v[k] = Number(v[k]);
          save({
            url: "/admin/" + tab + (r ? "/" + r.id : ""),
            method: r ? "PUT" : "POST",
            body: v,
          })
            .then(() => {
              if (!r) created();
              close();
            })
            .catch(() => {});
        }}
      >
        <div className="row">
          <h2>
            {r ? "Edit" : "Add"} {label}
          </h2>
          <button type="button" onClick={close}>
            Cancel
          </button>
        </div>
        {tab !== "resources" && tab !== "roster" && (
          <label>
            Name
            <input
              required
              name="name"
              maxLength={100}
              defaultValue={r?.name}
            />
          </label>
        )}
        {tab === "users" && (
          <>
            <label>
              Email
              <input
                type="email"
                required
                name="email"
                defaultValue={r?.email}
              />
            </label>
            <label>
              Role
              <select name="role" defaultValue={r?.role}>
                {["STUDENT", "COLLEGE", "RECRUITER", "ADMIN"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Access
              <select name="active" defaultValue={String(r?.active ?? true)}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>
            {!r && (
              <label>
                Initial password
                <input
                  required
                  autoComplete="new-password"
                  type="password"
                  name="password"
                  minLength={8}
                  maxLength={72}
                />
              </label>
            )}
          </>
        )}
        {tab === "skills" && (
          <>
            <label>
              Category
              <input
                name="category"
                required
                maxLength={100}
                defaultValue={r?.category}
              />
            </label>
            <label>
              Taxonomy code
              <input
                name="taxonomyCode"
                maxLength={100}
                defaultValue={r?.taxonomyCode ?? ""}
              />
            </label>
          </>
        )}
        {tab === "roles" && (
          <>
            {needs.map((n, i) => (
              <fieldset key={i} className="my-4 border-t">
                <label>
                  Skill
                  <select
                    value={n.skillId}
                    onChange={(e) => patch(i, { skillId: +e.target.value })}
                  >
                    {options}
                  </select>
                </label>
                <label>
                  Minimum level
                  <input
                    type="number"
                    required
                    min={1}
                    max={5}
                    value={n.minLevel}
                    onChange={(e) => patch(i, { minLevel: +e.target.value })}
                  />
                </label>
                <label>
                  Importance
                  <select
                    value={n.requirementType}
                    onChange={(e) =>
                      patch(i, { requirementType: e.target.value })
                    }
                  >
                    <option>REQUIRED</option>
                    <option>PREFERRED</option>
                  </select>
                </label>
                <button
                  type="button"
                  disabled={needs.length === 1}
                  onClick={() => set(needs.filter((_, k) => i !== k))}
                >
                  Remove skill
                </button>
              </fieldset>
            ))}
            <button
              type="button"
              disabled={!next}
              onClick={() =>
                next &&
                set([
                  ...needs,
                  {
                    skillId: next.id,
                    requirementType: "REQUIRED",
                    minLevel: 3,
                  },
                ])
              }
            >
              Add requirement
            </button>
          </>
        )}
        {tab === "resources" && (
          <>
            <label>
              Skill
              <select name="skillId" defaultValue={r?.skillId}>
                {options}
              </select>
            </label>
            <label>
              Title
              <input
                name="title"
                required
                maxLength={140}
                defaultValue={r?.title}
              />
            </label>
            <label>
              Target level
              <input
                type="number"
                min={2}
                max={5}
                name="level"
                required
                defaultValue={r?.level}
              />
            </label>
            <label>
              Minutes
              <input
                type="number"
                min={1}
                max={1440}
                name="durationMinutes"
                required
                defaultValue={r?.durationMinutes}
              />
            </label>
            <label>
              Instructions
              <textarea
                rows={6}
                name="instructions"
                required
                maxLength={4000}
                defaultValue={r?.instructions}
              />
            </label>
          </>
        )}
        {tab === "departments" && (
          <>
            <label>
              Programme
              <input required name="programme" maxLength={100} />
            </label>
            <label>
              College account
              <select required name="collegeId">
                <option value="">Select college</option>
                {data.users
                  .filter((u) => u.active && u.role === "COLLEGE")
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} / {u.email}
                    </option>
                  ))}
              </select>
            </label>
          </>
        )}
        {tab === "roster" && (
          <>
            <label>
              Department
              <select required name="departmentId">
                <option value="">Select department</option>
                {data.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {dept(d as Dept)} / College #{d.collegeId}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Student
              <select required name="studentId">
                <option value="">Select student</option>
                {data.users
                  .filter(
                    (u) =>
                      u.active &&
                      u.role === "STUDENT" &&
                      !data.roster.some((m) => m.studentId === u.id),
                  )
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} / {u.email}
                    </option>
                  ))}
              </select>
            </label>
          </>
        )}
        <p role="status">{message}</p>
        <button className="primary" disabled={busy}>
          Save {label}
        </button>
      </form>
    </dialog>
  );
}
