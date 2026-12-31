import { LearningPins } from "./LearningPins";
import { useList } from "../../components/ui/useList";
import { Skeleton } from "../../components/ui/Kit";
import type { Basics } from "../student/ProfileCards";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Code2,
} from "lucide-react";
import { api } from "../../api/client";
import "./gap.css";

type Role = { id: number; name: string };
type Item = {
  skillId: number;
  skill: string;
  weight: number;
  requirementType: string;
  requiredLevel: number;
  assessedLevel: number | null;
  evidenceType: string;
  gap: number | null;
  priority: number | null;
  status: string;
};
type Status = "TODO" | "IN_PROGRESS" | "DONE";
type Task = {
  id: number;
  skillId: number;
  skill: string;
  level: number;
  title: string;
  durationMinutes: number;
  instructions: string;
  priority: number;
  status: Status;
};

function Radar({ items }: { items: Item[] }) {
  const axes = [...items].sort((a, b) => a.skillId - b.skillId);
  function point(i: number, n: number) {
    const angle = (i * Math.PI * 2) / axes.length;
    return [200 + Math.sin(angle) * n * 24, 168 - Math.cos(angle) * n * 24];
  }
  function shape(values: number[]) {
    return values.map((v, i) => point(i, v).join(",")).join(" ");
  }
  const known = axes.filter((a) => a.assessedLevel != null);
  return (
    <div className="gap-chart">
      <svg
        viewBox="0 0 400 290"
        role="img"
        aria-label="Target and assessed levels on a scale of one to five"
      >
        {[1, 2, 3, 4, 5].map((v) => (
          <polygon
            key={v}
            points={shape(axes.map(() => v))}
            fill="none"
            stroke="var(--line)"
            strokeWidth="1.5"
          />
        ))}
        {axes.map((a, i) => {
          const [x, y] = point(i, 5),
            [tx, ty] = point(i, 6);
          return (
            <g key={a.skillId}>
              <line x1={200} y1={168} x2={x} y2={y} stroke="var(--line)" />
              <text
                x={tx}
                y={ty + (ty > 168 ? 16 : 0)}
                textAnchor="middle"
                fill="var(--ink)"
                fontSize="15"
                fontWeight="650"
              >
                {a.skill}
              </text>
            </g>
          );
        })}
        <polygon
          points={shape(axes.map((a) => a.requiredLevel))}
          fill="var(--blue)"
          fillOpacity=".10"
          stroke="var(--blue)"
          strokeWidth="2.5"
          strokeDasharray="5 3"
        />
        {known.length === axes.length && (
          <polygon
            points={shape(axes.map((a) => a.assessedLevel!))}
            fill="#14b8a6"
            fillOpacity=".18"
            stroke="#0d9488"
            strokeWidth="3"
          />
        )}
        {axes.map((a, i) => {
          if (a.assessedLevel === null) return null;
          const [x, y] = point(i, a.assessedLevel);
          return (
            <g key={i}>
              <line
                x1={200}
                y1={168}
                x2={x}
                y2={y}
                stroke="#0d9488"
                strokeWidth="3"
              />
              <circle
                cx={x}
                cy={y}
                r="6"
                fill="#0d9488"
                stroke="white"
                strokeWidth="2"
              />
            </g>
          );
        })}
      </svg>
      <div className="flex justify-center items-center gap-6 text-sm">
        <b style={{ color: "var(--blue)" }}>-- Target</b>
        <b className="inline-flex items-center gap-2">
          <i className="rounded-full bg-teal-600 size-3" />
          Assessed
        </b>
      </div>
      {known.length < axes.length && (
        <p className="mt-3 text-center text-sm">
          Only assessed levels appear in teal.
        </p>
      )}
    </div>
  );
}
const quizLink = (skillId: number) => "/student/assessments?skillId=" + skillId;
export default function GapReport({ userId }: { userId: number }) {
  const preferences = useQuery({
    queryKey: ["student-preferences", userId],
    queryFn: async () => (await api.get<Basics>("/students/me/profile")).data,
  });
  const goal =
    preferences.data?.targetRoleId ??
    Number(localStorage.getItem("goal-" + userId));
  const [params, setParams] = useSearchParams();
  const focus = Number(params.get("skill"));
  const plan = params.get("view") === "plan";
  const cache = useQueryClient();
  const target = useMutation({
    mutationFn: async (targetRoleId: number) =>
      (await api.patch<Basics>("/students/me/profile/target", { targetRoleId }))
        .data,
    onSuccess: async (profile) => {
      cache.setQueryData(["student-preferences", userId], profile);
      localStorage.removeItem("goal-" + userId);
      setParams(plan ? { view: "plan" } : {});
      await Promise.all(
        [["overview"], ["student-profile"], ["quiz-catalog"], ["hiring"]].map(
          (queryKey) => cache.invalidateQueries({ queryKey }),
        ),
      );
    },
  });
  const roles = useQuery({
    queryKey: ["target-roles"],
    queryFn: async () => (await api.get<Role[]>("/roles")).data,
  });
  const internshipId = Number(params.get("internshipId"));
  const openings = useQuery({
    queryKey: ["hiring", "gap-options"],
    queryFn: async () =>
      (
        await api.get<
          {
            internship: {
              id: number;
              title: string;
              company: { name: string };
            };
          }[]
        >("/students/me/matches")
      ).data,
  });
  const roleId =
    roles.data?.find((r) => r.id === goal)?.id ?? roles.data?.[0]?.id;
  const query = useQuery({
    queryKey: ["gap-report", userId, roleId, internshipId],
    enabled: !!roleId,
    refetchInterval: 15000,
    queryFn: async () => {
      const [report, tasks, quizzes] = await Promise.all([
        api.get<{ items: Item[] }>("/students/me/gap-report", {
          params: internshipId ? { internshipId } : { roleId },
        }),
        internshipId
          ? Promise.resolve({ data: [] as Task[] })
          : api.get<Task[]>("/students/me/recommendations", {
              params: { roleId },
            }),
        api.get<{ skillId: number }[]>("/assessments"),
      ]);
      return {
        items: report.data.items,
        tasks: tasks.data,
        available: quizzes.data.map((q) => q.skillId),
      };
    },
  });
  const progress = useMutation({
    mutationFn: ({ id, status }: { id: number; status: Status }) =>
      api.patch("/recommendations/" + id, { roleId, status }),
    onSuccess: () =>
      cache.invalidateQueries({ queryKey: ["gap-report", userId] }),
  });
  const data = query.data;
  const tasks = data?.tasks.filter((t) => !focus || t.skillId === focus) ?? [];
  const planList = useList()(
    tasks,
    "exercises",
    (t) => t.title + " " + t.skill,
    (t) => t.status,
    roleId + ":" + focus,
  );
  const done = tasks.filter((t) => t.status === "DONE").length;
  const ranked = data?.items.filter((i) => i.status === "PARTIAL") ?? [];
  const unknown = data?.items.filter((i) => i.status === "NO_EVIDENCE") ?? [];
  const rankList = useList()(
    ranked,
    "ranked gaps",
    (i) => i.skill,
    (i) => i.requirementType,
  );
  const unknownList = useList()(
    unknown,
    "unassessed skills",
    (i) => i.skill,
    (i) => i.evidenceType,
  );
  const met = data?.items.filter((i) => i.status === "MET") ?? [];
  const metList = useList()(
    met,
    "completed targets",
    (i) => i.skill,
    (i) => i.requirementType,
  );
  function exportGaps() {
    if (!data) return;
    const rows = [
      [
        "Skill",
        "Requirement",
        "Target",
        "Assessed",
        "Evidence",
        "Gap",
        "Weight",
        "Priority",
        "Status",
      ],
      ...data.items.map((i) => [
        i.skill,
        i.requirementType,
        i.requiredLevel,
        i.assessedLevel,
        i.evidenceType,
        i.gap,
        i.weight,
        i.priority,
        i.status,
      ]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map((cell) => {
            const value = String(cell ?? "");
            return (
              '"' +
              (/^\s*[=+@-]/.test(value) ? "'" : "") +
              value.replaceAll('"', '""') +
              '"'
            );
          })
          .join(","),
      )
      .join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    link.download = "skill-gaps.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  const action = (i: Item) =>
    data?.available.includes(i.skillId) ? (
      <Link to={quizLink(i.skillId)}>
        {i.assessedLevel === null ? "Take assessment" : "Reassess"}
      </Link>
    ) : (
      <p>Quiz unavailable</p>
    );
  return (
    <main className="gap-page">
      {plan && <LearningPins userId={userId} />}
      <Link className="flex gap-2 items-center my-7" to="/student">
        <ArrowLeft size={18} />
        Dashboard
      </Link>
      <div className="flex items-end justify-between gap-5 flex-wrap">
        <div>
          <small>Career readiness</small>
          <h1>{plan ? "Learning plan" : "Skill gap report"}</h1>
        </div>
        {roleId && (
          <label>
            Target role
            <select
              value={internshipId ? "job-" + internshipId : roleId}
              disabled={
                progress.isPending || target.isPending || preferences.isPending
              }
              onChange={(e) => {
                if (e.target.value.startsWith("job-")) {
                  setParams({ internshipId: e.target.value.slice(4) });
                  return;
                }
                target.mutate(Number(e.target.value));
              }}
            >
              {roles.data?.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
              {openings.data?.map(({ internship: j }) => (
                <option key={"job-" + j.id} value={"job-" + j.id}>
                  {j.title} / {j.company.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {target.isError && (
        <em role="alert">Could not update your target. Please try again.</em>
      )}
      <p className="text-sm my-3">
        Selecting a role updates your career preference. Internship comparisons
        are temporary.
      </p>
      {!internshipId && (
        <div className="switcher">
          <button aria-pressed={!plan} onClick={() => setParams({})}>
            Skill gaps
          </button>
          <button
            aria-pressed={plan}
            onClick={() => setParams({ view: "plan" })}
          >
            Learning plan
          </button>
        </div>
      )}
      {roles.isError || query.isError ? (
        <button
          onClick={() => {
            roles.refetch();
            if (roleId) query.refetch();
          }}
        >
          Could not load report. Retry
        </button>
      ) : !data ? (
        <Skeleton />
      ) : !plan ? (
        <>
          <section className="sheet grid md:grid-cols-2 items-center gap-6">
            {data.items.length >= 3 && data.items.length <= 6 ? (
              <Radar items={data.items} />
            ) : (
              <div>
                <h2>Required vs assessed</h2>
                <p>Red markers show target levels on a scale of 1 to 5.</p>
              </div>
            )}
            <div>
              <small>{internshipId ? "Internship" : "Role"} requirements</small>
              <h2>
                {met.length} of {data.items.length} targets met
              </h2>
              {[...data.items]
                .sort((a, b) => a.skillId - b.skillId)
                .map((i) => (
                  <div key={i.skillId} className="mt-5">
                    <div className="flex justify-between flex-wrap gap-1">
                      <b>{i.skill}</b>
                      <span>
                        {i.assessedLevel === null
                          ? i.evidenceType === "SELF_DECLARED"
                            ? "Self-declared"
                            : "Unassessed"
                          : "Assessed " + i.assessedLevel}{" "}
                        / Target {i.requiredLevel}
                      </span>
                    </div>
                    <div className="track">
                      <div
                        style={{ width: (i.assessedLevel ?? 0) * 20 + "%" }}
                      />
                      <i style={{ left: i.requiredLevel * 20 + "%" }} />
                    </div>
                  </div>
                ))}
            </div>
          </section>
          <div className="gapHeading">
            <h2>Ranked gaps</h2>
            <button className="primary" onClick={exportGaps}>
              Export CSV
            </button>
          </div>
          <p>
            Priority = missing levels &times; requirement weight. Higher
            priorities come first.
          </p>
          {!ranked.length && (
            <p className="sheet mt-4">
              {unknown.length
                ? "No measured gaps yet. Assess the skills below to complete your report."
                : "All assessed levels meet this role."}
            </p>
          )}
          {rankList.tools}
          {rankList.items.map((i) => (
            <section key={i.skillId} className="gap-row sheet">
              <div>
                <small>
                  #{ranked.indexOf(i) + 1} &middot; {i.requirementType}
                </small>
                <h3>{i.skill}</h3>
                <p>
                  {i.gap} level{i.gap !== 1 ? "s" : ""} &times; {i.weight}{" "}
                  weight = priority {i.priority}
                </p>
              </div>
              {action(i)}
              {!internshipId && (
                <button
                  className="primary"
                  onClick={() =>
                    setParams({ view: "plan", skill: String(i.skillId) })
                  }
                >
                  Practice {i.skill}
                  <ArrowRight size={16} />
                </button>
              )}
            </section>
          ))}
          {!!unknown.length && <h2 className="mt-8">Needs assessment</h2>}
          {unknownList.tools}
          {unknownList.items.map((i) => (
            <section key={i.skillId} className="gap-row sheet">
              <div>
                <h3>{i.skill}</h3>
                <p>
                  {i.evidenceType === "SELF_DECLARED"
                    ? "Self-declared only"
                    : "No assessment yet"}{" "}
                  &middot; Target level {i.requiredLevel}
                </p>
              </div>
              {action(i)}
            </section>
          ))}
          {!!met.length && <h2 className="mt-8">Target met</h2>}
          {metList.tools}
          {metList.items.map((i) => (
            <section key={i.skillId} className="gap-row sheet">
              <div>
                <h3>{i.skill}</h3>
                <p>Assessed level {i.assessedLevel}</p>
              </div>
              {action(i)}
            </section>
          ))}
        </>
      ) : (
        <>
          <section className="sheet">
            <small>
              {focus
                ? data.items.find((i) => i.skillId === focus)?.skill
                : "All skills"}
            </small>
            <h2>
              {done} of {tasks.length} exercises done
            </h2>
            <progress
              aria-label="Exercises complete"
              max={tasks.length || 1}
              value={done}
            />
            <p>
              {tasks.reduce(
                (sum, t) => sum + (t.status === "DONE" ? 0 : t.durationMinutes),
                0,
              )}{" "}
              min remaining. Reassess to update your skill level.
            </p>
            {!!focus && (
              <button
                className="mt-3"
                onClick={() => setParams({ view: "plan" })}
              >
                Show all exercises
              </button>
            )}
          </section>
          {progress.isError && (
            <em role="alert">Progress could not be saved. Try again.</em>
          )}
          {!tasks.length && (
            <section className="sheet mt-4">
              <p>
                {unknown.length
                  ? "Take a skill assessment to reveal practice exercises."
                  : "No exercises needed for this target."}
              </p>
              <button onClick={() => setParams({})}>View skill gaps</button>
            </section>
          )}
          {planList.tools}
          <div className="exerciseGrid">
            {planList.items.map((t) => (
              <section className="sheet mt-4" data-task={t.status} key={t.id}>
                <small className="flex gap-2 items-center flex-wrap">
                  {t.status === "DONE" ? <CheckCircle2 /> : <Code2 />}
                  {t.skill} / Level {t.level} &middot; Priority {t.priority}{" "}
                  <Clock size={16} />
                  {t.durationMinutes} min
                </small>
                <h3 className="my-3">{t.title}</h3>
                <p>{t.instructions}</p>
                <div className="flex justify-between items-end flex-wrap gap-3">
                  <label>
                    Progress
                    <select
                      aria-label={"Progress for " + t.title}
                      disabled={
                        progress.isPending ||
                        target.isPending ||
                        preferences.isPending
                      }
                      value={t.status}
                      onChange={(e) =>
                        progress.mutate({
                          id: t.id,
                          status: e.target.value as Status,
                        })
                      }
                    >
                      <option value="TODO">To do</option>
                      <option value="IN_PROGRESS">In progress</option>
                      <option value="DONE">Done</option>
                    </select>
                  </label>
                  {data.available.includes(t.skillId) && (
                    <Link to={quizLink(t.skillId)}>Reassess {t.skill}</Link>
                  )}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
