import {
  skipToken,
  useQuery,
  useQueryClient,
  useMutation,
} from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpenCheck,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  CircleDashed,
  ClipboardList,
  ContactRound,
  Layers,
  Route,
  Send,
} from "lucide-react";
import {
  Card,
  EmptyState,
  ErrorState,
  ProgressBar,
  Skeleton,
  StatCard,
  Timeline,
} from "../../components/ui/Kit";
import {
  ReadinessRing,
  SkillRadar,
  SkillBar,
  MatchGauge,
} from "../../components/charts";
import { matchScore } from "../../components/charts/math";
import { date, display, type Entry, type Listing } from "../hiring/shared";
import { api } from "../../api/client";
import { read, type Named } from "./shared";
import "./studentHome.css";

const shortcuts = [
  ["My profile", "/profile", ContactRound],
  ["Assessments", "/assessments", BookOpenCheck],
  ["Skill gaps", "/gap-report", ChartNoAxesCombined],
  ["Internships", "/internships", BriefcaseBusiness],
  ["Applications", "/internships?view=applications", ClipboardList],
  ["Learning plan", "/gap-report?view=plan", Route],
] as const;
type Target = {
  skillId: number;
  skill: string;
  assessedLevel: number | null;
  requiredLevel: number;
  status: string;
};
type Task = {
  id: number;
  title: string;
  status: string;
  durationMinutes: number;
  skillId: number;
};
function cumulative(points: { date: string; key: number }[]) {
  const keys = new Set<number>();
  return points
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    .map((a) => keys.add(a.key).size)
    .slice(-12);
}
function Plan({
  userId,
  roleId,
  focus,
}: {
  userId: number;
  roleId?: number;
  focus: Target[];
}) {
  const cache = useQueryClient();
  const key = ["gap-report", userId, roleId, 0];
  const tasks = useQuery<{ tasks: Task[] }>({
    queryKey: key,
    queryFn: skipToken,
    enabled: false,
  }).data?.tasks;
  const progress = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api.patch("/recommendations/" + id, { roleId, status }),
    onSuccess: (_, v) => {
      const updated = tasks?.map((t) =>
        t.id === v.id ? { ...t, status: v.status } : t,
      );

      cache.setQueryData<{ tasks: Task[] }>(key, (old) =>
        old && updated ? { ...old, tasks: updated } : old,
      );
      return cache.invalidateQueries({ queryKey: ["gap-report", userId] });
    },
  });
  const done = tasks?.filter((t) => t.status === "DONE").length ?? 0;
  return (
    <Card>
      <small>Learning plan</small>
      <h2>Next steps</h2>
      {tasks?.length ? (
        <>
          <ProgressBar
            label={done + " of " + tasks.length + " done"}
            value={Math.round((100 * done) / tasks.length)}
          />
          {[...tasks]
            .sort(
              (a, b) =>
                Number(a.status === "DONE") - Number(b.status === "DONE"),
            )
            .slice(0, 3)
            .map((t) => (
              <label key={t.id} className="homeTask">
                <input
                  type="checkbox"
                  disabled={progress.isPending}
                  checked={t.status === "DONE"}
                  onChange={(e) =>
                    progress.mutate({
                      id: t.id,
                      status: e.target.checked ? "DONE" : "TODO",
                    })
                  }
                />
                {t.title} &middot; {t.durationMinutes} min
              </label>
            ))}
          {progress.isError && (
            <p role="alert">Could not save progress. Reopen your plan.</p>
          )}
        </>
      ) : (
        <>
          {focus.map((i) => (
            <Link
              key={i.skillId}
              className="homeTask"
              to={"/student/gap-report?view=plan&skill=" + i.skillId}
            >
              <CircleDashed size={16} />
              {i.skill} &middot; Target {i.requiredLevel}/5
            </Link>
          ))}
          <p>Open your plan to load practice resources for measured gaps.</p>
        </>
      )}
      <Link className="homeMore" to="/student/gap-report?view=plan">
        Open full plan <ArrowRight size={16} />
      </Link>
    </Card>
  );
}

export function StudentSummary({ id, name }: { id: number; name: string }) {
  const result = useQuery({
    queryKey: ["overview", id],
    refetchInterval: 30000,
    queryFn: async () => {
      const [roles, prefs] = await Promise.all([
        read<Named[]>("/roles"),
        read<{ targetRoleId?: number; workMode?: string }>(
          "/students/me/profile",
        ),
      ]);
      const role =
        roles.find(
          (r) =>
            r.id ===
            (prefs.targetRoleId ?? Number(localStorage.getItem("goal-" + id))),
        ) ?? roles[0];
      const [skills, report, matches, apps, attempts] = await Promise.all([
        read<{ skillId: number; level: number; evidenceType: string }[]>(
          "/students/me/skills",
        ),
        role
          ? read<{ items: Target[] }>(
              "/students/me/gap-report?roleId=" + role.id,
            )
          : { items: [] },
        read<Listing[]>("/students/me/matches"),
        read<Entry[]>("/students/me/applications"),
        read<
          {
            id: number;
            skillId: number;
            startedAt: string;
            submittedAt: string | null;
            title: string;
            levelAwarded: number | null;
          }[]
        >("/students/me/attempts"),
      ]);
      return {
        role,
        skills,
        assessed: skills.filter((s) => s.evidenceType === "ASSESSED").length,
        items: report.items,
        matches: prefs.workMode
          ? matches.filter((m) => m.internship.mode === prefs.workMode)
          : matches,
        mode: prefs.workMode,
        apps,
        attempts,
      };
    },
  });
  const d = result.data;
  if (!d)
    return result.isError ? (
      <ErrorState
        title="Overview unavailable"
        message="Check your connection and try again."
        action={
          <button onClick={() => result.refetch()}>Retry overview</button>
        }
      />
    ) : (
      <Skeleton />
    );
  const met = d.items.filter((i) => i.status === "MET").length;
  const pct = d.items.length ? Math.round((100 * met) / d.items.length) : 0;
  const gaps = d.items.filter((i) => i.status === "PARTIAL");
  const strong = d.matches.filter(
    (m) =>
      m.match.band === "STRONG" &&
      !d.apps.some((a) => a.internship.id === m.internship.id),
  );
  const count = d.matches.filter((m) => m.match.band === "STRONG").length;
  const open = d.attempts.find((t) => !t.submittedAt);
  const levels = d.items.map((i) => {
    const s = d.skills.find((s) => s.skillId === i.skillId);
    return {
      name: i.skill,
      current: i.assessedLevel ?? s?.level ?? 0,
      required: i.requiredLevel,
      declared: s?.evidenceType === "SELF_DECLARED",
      evidence: s?.evidenceType,
    };
  });
  const todo = d.items.filter((i) => i.status !== "MET");
  const activity = [
    ...d.attempts.map((t) => ({
      stamp: t.submittedAt ?? t.startedAt,
      label: t.title + (t.submittedAt ? " completed" : " started"),
    })),
    ...d.apps.map((a) => ({
      stamp: a.changedOn,
      label: a.internship.title + " / " + display(a.status),
    })),
  ]
    .sort((a, b) => Date.parse(b.stamp) - Date.parse(a.stamp))
    .slice(0, 4);
  const title = name
    .trim()
    .toLowerCase()
    .replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase());
  const quiz = (skillId: number) => "/student/assessments?skillId=" + skillId;
  return (
    <div className="studentHome">
      <section className="studentHero">
        <div>
          <small>Student workspace</small>
          <h1>Welcome back, {title}</h1>
          <p>
            {strong.length
              ? strong.length +
                (strong.length === 1
                  ? " strong match is"
                  : " strong matches are") +
                " waiting for you."
              : open
                ? "Your assessment is in progress. The timer is still running."
                : todo.length
                  ? "Assess your skills to see where to focus next."
                  : "Explore openings and compare your skills."}
          </p>
          <div className="homeActions">
            <Link
              to={
                open
                  ? quiz(open.skillId)
                  : todo.length
                    ? quiz(todo[0].skillId)
                    : "/student/assessments"
              }
            >
              <BookOpenCheck size={18} />
              {open ? "Continue assessment" : "Take an assessment"}
            </Link>
            <Link to="/student/internships">
              View matches <ArrowRight size={17} />
            </Link>
          </div>
        </div>
        <div className="heroRing">
          <ReadinessRing value={pct} size={148} />
          <span>Target readiness</span>
        </div>
      </section>
      <div className="homeTabs">
        {shortcuts.map(([label, to, Icon]) => (
          <Link key={label} to={"/student" + to}>
            <Icon size={17} />
            {label}
          </Link>
        ))}
      </div>
      <div className="homeStats">
        <StatCard
          icon={Layers}
          label="Assessed skills"
          value={d.assessed}
          trend={cumulative(
            d.attempts
              .filter((t) => t.submittedAt)
              .map((t) => ({ date: t.submittedAt!, key: t.skillId })),
          )}
          helper="Distinct skills tested"
        />
        <StatCard
          icon={ChartNoAxesCombined}
          label="Measured gaps"
          value={gaps.length}
          trend={gaps.map((i) => i.requiredLevel - (i.assessedLevel ?? 0))}
          trendLabel="Levels below target by skill"
          helper={
            d.items.filter((i) => i.assessedLevel == null).length +
            " awaiting assessment"
          }
        />
        <StatCard
          icon={BriefcaseBusiness}
          label="Strong matches"
          value={count}
          helper={d.matches.length + " openings in your view"}
          trend={d.matches.map((m) => matchScore(m.match))}
          trendLabel="Match scores by rank"
        />
        <StatCard
          icon={Send}
          label="Applications sent"
          value={d.apps.length}
          helper={
            d.apps.filter((a) => a.status === "SHORTLISTED").length +
            " shortlisted"
          }
          trend={cumulative(
            d.apps.map((a) => ({ date: a.appliedOn, key: a.id })),
          )}
        />
      </div>
      <div className="homeGrid">
        <Card>
          <small>Target readiness</small>
          <h2>{d.role?.name ?? "Choose a role"}</h2>
          <div className="readiness">
            <ReadinessRing value={pct} size={132} />
            <p>
              <b>
                {met} of {d.items.length}
              </b>
              <br />
              targets met through assessments
            </p>
          </div>
          {todo.slice(0, 3).map((i) => (
            <p className="homeTask" key={i.skillId}>
              <CircleDashed size={16} />
              {i.assessedLevel == null
                ? "Assess " + i.skill
                : "Reach level " + i.requiredLevel + " in " + i.skill}
            </p>
          ))}
          <Link className="homeMore" to="/student/gap-report">
            Review skill gaps <ArrowRight size={16} />
          </Link>
        </Card>
        <Card>
          <small>Role comparison</small>
          <h2>Skill radar</h2>
          <SkillRadar skills={levels.slice(0, 8)} />
          <p>
            Current levels include declared skills. Unrecorded skills start at
            the centre.
          </p>
        </Card>
        <Card>
          <small>Top internships</small>
          <h2>Best matches</h2>
          {d.matches.slice(0, 3).map(({ internship: j, match }, i) => (
            <Link
              className="homeJob"
              key={j.id}
              to={"/student/internships?job=" + j.id}
            >
              <div>
                <b>
                  {i + 1}. {j.title}
                </b>
                <p>
                  {j.company.name} &middot; {j.location}
                </p>
                <span>
                  {match.items.filter((s) => s.status === "MET").length} met
                  &middot;{" "}
                  {match.items.filter((s) => s.status === "MISSING").length}{" "}
                  missing
                </span>
              </div>
              <div>
                <MatchGauge match={match} size={66} />
                <span>{display(match.band)}</span>
              </div>
            </Link>
          ))}
          {!d.matches.length && (
            <EmptyState
              title="No matching openings"
              message="Check other work modes or update your preferences."
              action={<Link to="/student/internships">Browse openings</Link>}
            />
          )}
          {!!d.matches.length && (
            <Link className="homeMore" to="/student/internships">
              View all matches <ArrowRight size={16} />
            </Link>
          )}
        </Card>
        <Card>
          <small>Evidence</small>
          <h2>Skill progress</h2>
          {levels.slice(0, 5).map((s) =>
            s.current && s.evidence !== "DEMONSTRATED" ? (
              <SkillBar key={s.name} skill={s} />
            ) : (
              <div className="homeTask" key={s.name}>
                <b>{s.name}</b>
                <span>
                  {s.current
                    ? "Demonstrated " + s.current + "/5"
                    : "No level yet"}{" "}
                  &middot; Target {s.required}/5
                </span>
              </div>
            ),
          )}
          <p>
            Red ticks mark required levels. Stripes indicate self-declared
            skills.
          </p>
          <Link className="homeMore" to="/student/profile#skills">
            Update skills <ArrowRight size={16} />
          </Link>
        </Card>
        <Plan userId={id} roleId={d.role?.id} focus={todo.slice(0, 3)} />
        <Card>
          <small>Timeline</small>
          <h2>Recent activity</h2>
          {activity.length ? (
            <Timeline
              items={activity.map((a) => ({
                label: a.label,
                time: date(a.stamp),
              }))}
            />
          ) : (
            <EmptyState
              title="Your timeline starts here"
              message="Complete an assessment or apply for an internship to see updates."
              action={<Link to="/student/assessments">Explore quizzes</Link>}
            />
          )}
        </Card>
        <Card>
          <small>Applications pipeline</small>
          <h2>Application status</h2>
          <div className="homePipeline">
            {["APPLIED", "SHORTLISTED", "REJECTED"].map((s) => (
              <div key={s}>
                <b>{d.apps.filter((a) => a.status === s).length}</b>
                {display(s)}
              </div>
            ))}
          </div>
          <Link
            className="homeMore"
            to="/student/internships?view=applications"
          >
            Track submissions <ArrowRight size={16} />
          </Link>
        </Card>
        <Card>
          <small>Suggested practice</small>
          <h2>Recommended assessments</h2>
          {(todo.length ? todo : d.items).slice(0, 3).map((i) => (
            <Link className="homeTask" key={i.skillId} to={quiz(i.skillId)}>
              <span>{i.skill}</span>
              <span
                className="homeDots"
                aria-label={"Target level " + i.requiredLevel}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <i key={n} className={n <= i.requiredLevel ? "on" : ""} />
                ))}
              </span>
              <ArrowRight size={16} />
            </Link>
          ))}
          <p>Dots show the target level out of five.</p>
        </Card>
        <Card variant="gradient">
          <small>Career tip</small>
          <h2>{todo.length ? "Show your work" : "Build on your strengths"}</h2>
          <p>
            {todo.length
              ? "Add a project that demonstrates " +
                todo[0].skill +
                ". Describe what you built, the decisions you made and how you tested it."
              : "Choose a project that combines two of your strongest skills. Include a working link and a short setup guide."}
          </p>
          <Link to="/student/profile#projects" className="homeMore">
            Review projects <ArrowRight size={16} />
          </Link>
        </Card>
      </div>
    </div>
  );
}
