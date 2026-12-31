import { useSyncExternalStore } from "react";
import { cache, type User } from "../../api/client";
import type { Entry, Listing } from "../../features/hiring/shared";
import { Link } from "react-router-dom";
import { CalendarClock, Lightbulb, Activity, ArrowUpRight } from "lucide-react";

const subscribe = (notify: () => void) =>
  cache.getQueryCache().subscribe(notify);
function useCached<T>(key: unknown[]) {
  return useSyncExternalStore(subscribe, () => cache.getQueryData<T>(key));
}
type Deadline = { title: string; deadline: string };
const tips = {
  STUDENT: [
    "Build stronger evidence",
    "Take a skill assessment to replace a self-declared level with a measured one.",
    "/student/assessments",
    "Find a quiz",
  ],
  RECRUITER: [
    "Review beyond the score",
    "Compare projects and skill evidence before deciding who to shortlist.",
    "/company/internships",
    "Review postings",
  ],
  COLLEGE: [
    "Plan a training session",
    "Use department skill gaps to pick a focus for your next program.",
    "/college/analytics",
    "Explore reports",
  ],
  ADMIN: [
    "Check access",
    "Review account roles before assigning department access.",
    "/admin/manage",
    "Review records",
  ],
};
export function useInsights(user: User) {
  const overview = useCached<{
    matches: Listing[];
    apps: Entry[];
    attempts: { title: string; levelAwarded: number | null }[];
  }>(["overview", user.id]);
  const market = useCached<{ jobs: Listing[]; entries: Entry[] }>([
    "hiring",
    user.id,
    "student",
  ]);
  const profile = useCached<{
    profile: Record<string, unknown>;
    skills: unknown[];
    projects: unknown[];
    certifications: unknown[];
  }>(["student-profile", user.id]);
  const company = useCached<{
    postings: (Deadline & { status: string })[];
    recent: { title: string; status: string }[];
  }>(["hiring", "dashboard", user.id]);
  const college = useCached<{
    programs: { title: string; ends: string }[];
    depts: unknown[];
  }>(["college-list"]);
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Kolkata",
  });
  const deadlines: Deadline[] = [];
  const activity: string[] = [];
  let progress: number | undefined;
  if (user.role === "STUDENT") {
    if (profile) {
      const p = profile.profile;
      progress = Math.round(
        (100 *
          [
            p.department,
            p.year,
            p.degree,
            p.institution,
            p.graduationYear,
            p.headline,
            p.targetRoleId,
            p.bio,
            profile.skills.length,
            profile.projects.length,
            profile.certifications.length,
          ].filter(Boolean).length) /
          11,
      );
    }
    const apps = market?.entries ?? overview?.apps ?? [];
    const jobs = market?.jobs ?? overview?.matches ?? [];
    deadlines.push(
      ...jobs
        .filter((j) => !apps.some((a) => a.internship.id === j.internship.id))
        .map((j) => j.internship),
    );
    activity.push(
      ...apps
        .slice(0, 2)
        .map((a) => a.internship.title + " / " + a.status.toLowerCase()),
      ...(overview?.attempts ?? [])
        .slice(0, 2)
        .map(
          (a) =>
            a.title +
            " / " +
            (a.levelAwarded ? "Level " + a.levelAwarded : "In progress"),
        ),
    );
  } else if (user.role === "RECRUITER" && company) {
    deadlines.push(...company.postings.filter((j) => j.status === "OPEN"));
    activity.push(
      ...company.recent.map((a) => a.title + " / " + a.status.toLowerCase()),
    );
  } else if (user.role === "COLLEGE" && college) {
    deadlines.push(
      ...college.programs.map((p) => ({ title: p.title, deadline: p.ends })),
    );
    activity.push(
      college.depts.length + " departments in your workspace",
      college.programs.length + " training programs",
    );
  }
  return {
    progress,
    activity: activity.slice(0, 3),
    deadlines: deadlines
      .filter((d) => d.deadline >= today)
      .sort((a, b) => a.deadline.localeCompare(b.deadline))
      .slice(0, 3),
    tip: tips[user.role],
  };
}
export function Updates({ data }: { data: ReturnType<typeof useInsights> }) {
  return (
    <>
      {data.deadlines.length > 0 && (
        <section>
          <h2>
            <CalendarClock />
            Deadlines
          </h2>
          {data.deadlines.map((j, i) => (
            <div className="pw-due" key={i}>
              <time dateTime={j.deadline}>
                {new Date(j.deadline).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  timeZone: "UTC",
                })}
              </time>
              <span>{j.title}</span>
            </div>
          ))}
        </section>
      )}
      <section>
        <h2>
          <Activity />
          Workspace updates
        </h2>
        {data.activity.length ? (
          <ul>
            {data.activity.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        ) : (
          <p>No recent updates to show.</p>
        )}
      </section>
    </>
  );
}
export function Insights({ data }: { data: ReturnType<typeof useInsights> }) {
  const [title, body, url, action] = data.tip;
  return (
    <aside aria-label="Insights" className="pw-insights">
      <small>Insights</small>
      <Updates data={data} />
      <section className="pw-tip">
        <h2>
          <Lightbulb />
          {title}
        </h2>
        <p>{body}</p>
        <Link to={url}>
          {action}
          <ArrowUpRight size={16} />
        </Link>
      </section>
    </aside>
  );
}
