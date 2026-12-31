const DesignSystem = lazy(() => import("./components/DesignSystem"));
const Discovery = lazy(() => import("./features/hiring/Discovery"));
const Recruiting = lazy(() => import("./features/hiring/Recruiting"));
const GapReport = lazy(() => import("./features/gap/GapReport"));
const Assessments = lazy(() => import("./features/assessment/Assessments"));
const QuestionBank = lazy(() => import("./features/assessment/QuestionBank"));
const Profile = lazy(() => import("./features/student/Profile"));
import "./features/student/profile.css";
const CompanyDashboard = lazy(
  () => import("./features/workspace/CompanyDashboard"),
);
const StudentSummary = lazy(() =>
  import("./features/workspace/Summary").then((m) => ({
    default: m.StudentSummary,
  })),
);
import "./features/assessment/quiz.css";
import "./features/hiring/hiring.css";
const College = lazy(() => import("./features/workspace/College"));
const Admin = lazy(() => import("./features/workspace/Admin"));
import { lazy, Suspense, useState, useEffect } from "react";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import { ArrowRight, Compass, Database, Code2, Boxes } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api, paths, session, type User } from "./api/client";
import Art from "./components/Art";
const Recovery = lazy(() => import("./Recovery"));
const Auth = lazy(() => import("./Auth"));
import AppShell from "./components/ui/AppShell";
function Landing() {
  return (
    <main>
      <section className="split">
        <div>
          <small className="flex items-center gap-2">
            <Compass /> CAREER READINESS
          </small>
          <h1>
            Build skills.
            <br />
            <span>Find your path.</span>
          </h1>
          <p className="intro">
            Explore the skills behind your next career move, from programming
            languages to backend frameworks.
          </p>
          <div className="flex items-center gap-6 flex-wrap">
            <Link className="primary" to="/register">
              Get started <ArrowRight />
            </Link>
            <Link to="/login">Sign in</Link>
          </div>
        </div>
        <Art />
      </section>
      <section className="grid md:grid-cols-3 gap-5">
        {[
          [Code2, "Students", "Assess your skills and find internships."],
          [Boxes, "Companies", "Publish openings and review applicants."],
          [Database, "Colleges", "Track readiness and training outcomes."],
        ].map(([Icon, title, example]: any) => (
          <article key={title}>
            <Icon />
            <div>
              <h3>{title}</h3>
              <p>{example}</p>
            </div>
          </article>
        ))}
      </section>
      <ol className="workflow">
        {[
          "Register",
          "Build profile",
          "Assess",
          "Compare",
          "Practice",
          "Discover",
          "Apply",
          "Track",
        ].map((name, i) => (
          <li key={name} style={{ animationDelay: i * 60 + "ms" }}>
            {i + 1}. {name}
          </li>
        ))}
      </ol>
    </main>
  );
}

type Skill = { id: number; name: string; category: string };
const areas = {
  STUDENT: ["Student", "Explore skills"],
  RECRUITER: ["Recruiter", "Browse hiring skills"],
  COLLEGE: ["College", "Explore curriculum skills"],
  ADMIN: ["Admin", "Review the skill catalog"],
};
function Dashboard({ user }: { user: User }) {
  const [term, set] = useState("");
  const [page, change] = useState(0);
  const [id, select] = useState("");
  const [lookup, find] = useState("");
  const { data, error, refetch } = useQuery({
    queryKey: ["skills", page, term],
    queryFn: async () =>
      (
        await api.get<{ items: Skill[]; totalElements: number }>("/skills", {
          params: { page, size: 100, q: term },
        })
      ).data,
  });
  const admin = user.role === "ADMIN";
  const account = useQuery({
    queryKey: ["account", lookup],
    enabled: admin && !!lookup,
    queryFn: async () => (await api.get<User>("/admin/users/" + lookup)).data,
  });
  const rows = data?.items.filter((s) =>
    s.name.toLowerCase().includes(term.trim().toLowerCase()),
  );
  return (
    <main className="dash">
      {user.role === "RECRUITER" ? (
        <CompanyDashboard id={user.id} name={user.name} />
      ) : (
        user.role !== "STUDENT" && (
          <section className="banner">
            <small>{areas[user.role][0]} workspace</small>
            <h1>Welcome, {user.name}</h1>
          </section>
        )
      )}
      {user.role === "COLLEGE" && (
        <Link className="primary" to="/college/analytics">
          College analytics
        </Link>
      )}
      {user.role === "STUDENT" && (
        <StudentSummary id={user.id} name={user.name} />
      )}

      {admin && (
        <Link className="primary mb-4" to="/admin/manage">
          Management
        </Link>
      )}
      {admin && <Link to="/admin/assessments">Question bank</Link>}
      {admin && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            find(id);
          }}
        >
          <h2>Account lookup</h2>
          <label>
            User ID
            <input
              required
              pattern="[1-9][0-9]*"
              value={id}
              onChange={(e) => select(e.target.value)}
            />
          </label>
          <button className="primary">Find user</button>
          {account.data && (
            <p>
              {account.data.name} &middot; {account.data.email} &middot;{" "}
              {account.data.role}
            </p>
          )}
          {account.isError && <em>Account unavailable.</em>}
        </form>
      )}
      <details open={user.role !== "RECRUITER"}>
        <summary
          className={
            user.role === "RECRUITER"
              ? "cursor-pointer font-semibold"
              : "hidden"
          }
        >
          Hiring skill catalog
        </summary>
        <div className="flex items-center justify-between gap-4 flex-wrap my-7">
          <h2>{areas[user.role][1]}</h2>
          <input
            type="search"
            aria-label="Search this page"
            placeholder="Search this page"
            value={term}
            onChange={(e) => {
              change(0);
              set(e.target.value);
            }}
          />
        </div>
        {error ? (
          <button onClick={() => refetch()}>
            Unable to load skills. Retry
          </button>
        ) : !rows ? (
          "Loading skills..."
        ) : !rows.length ? (
          "No matching skills."
        ) : (
          <section className="grid md:grid-cols-3 gap-4">
            {rows.map((s) => (
              <article key={s.id}>
                {s.category === "Programming" ? (
                  <Code2 />
                ) : s.category === "Database" ? (
                  <Database />
                ) : (
                  <Boxes />
                )}
                <div>
                  <h3>{s.name}</h3>
                  <p>{s.category}</p>
                </div>
              </article>
            ))}
          </section>
        )}
        {data && data.totalElements > 100 && (
          <div className="flex gap-4 my-5">
            <button disabled={!page} onClick={() => change(page - 1)}>
              Previous
            </button>
            <button
              disabled={(page + 1) * 100 >= data.totalElements}
              onClick={() => change(page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </details>
    </main>
  );
}

export default function App() {
  const user = session((s) => s.user);
  const home = user ? paths[user.role] : "/login";
  const key = "theme-" + (user?.id ?? "guest");
  const [dark, set] = useState(
    () => localStorage.getItem("theme-guest") !== "light",
  );
  useEffect(() => {
    set(
      (localStorage.getItem(key) ?? localStorage.getItem("theme-guest")) !==
        "light",
    );
  }, [key]);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  return (
    <AppShell
      user={user}
      dark={dark}
      onTheme={() => {
        set(!dark);
        localStorage.setItem(key, dark ? "light" : "dark");
      }}
    >
      <Suspense
        fallback={
          <main className="sheet my-8" aria-busy="true">
            <div
              className="pw-loading"
              role="status"
              aria-label="Loading workspace"
            >
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} />
              ))}
            </div>
          </main>
        }
      >
        <Routes>
          <Route path="/design-system" element={<DesignSystem />} />
          {!user && (
            <>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Auth key="login" />} />
              <Route
                path="/forgot-password"
                element={<Recovery key="request" />}
              />
              <Route
                path="/reset-password"
                element={<Recovery key="reset" reset />}
              />
              <Route
                path="/register"
                element={<Auth key="register" signup />}
              />
            </>
          )}
          {user && (
            <Route path={home + "/*"} element={<Dashboard user={user} />} />
          )}
          {user?.role === "STUDENT" && (
            <Route path="/student/profile" element={<Profile id={user.id} />} />
          )}
          {user?.role === "STUDENT" && (
            <Route path="/student/assessments" element={<Assessments />} />
          )}
          {user?.role === "ADMIN" && (
            <Route path="/admin/assessments" element={<QuestionBank />} />
          )}
          {user?.role === "STUDENT" && (
            <Route
              path="/student/gap-report"
              element={<GapReport userId={user.id} />}
            />
          )}
          {user?.role === "STUDENT" && (
            <Route
              path="/student/internships"
              element={<Discovery userId={user.id} />}
            />
          )}
          {user?.role === "RECRUITER" && (
            <Route path="/company/internships" element={<Recruiting />} />
          )}
          {user?.role === "COLLEGE" && (
            <Route path="/college/analytics" element={<College />} />
          )}
          {user?.role === "ADMIN" && (
            <Route path="/admin/manage" element={<Admin userId={user.id} />} />
          )}
          <Route path="*" element={<Navigate to={home} replace />} />
        </Routes>
      </Suspense>
    </AppShell>
  );
}
