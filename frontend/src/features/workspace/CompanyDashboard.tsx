import { useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import {
  BriefcaseBusiness,
  Users,
  Clock3,
  UserCheck,
  ArrowUpRight,
  RefreshCw,
  Plus,
  CalendarDays,
} from "lucide-react";
import { read } from "./shared";
import { date, display } from "../hiring/shared";
import "./dashboard.css";
import { StatCard, Drawer, EvidenceBadge } from "../../components/ui/Kit";
import { FunnelBars, StackedBars, MatchGauge } from "../../components/charts";
import type { Entry } from "../hiring/shared";
import { Review } from "../hiring/Recruiting";
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();

type Posting = {
  id: number;
  title: string;
  status: string;
  deadline: string;
  pending: number;
  shortlisted: number;
  rejected: number;
  withdrawn: number;
};
type Summary = {
  company: string | null;
  today: string;
  postings: Posting[];
  recent: {
    id: number;
    postingId: number;
    title: string;
    name: string;
    status: string;
    appliedOn: string;
  }[];
};
const base = "/company/internships";
const candidates = (id: number) => base + "?view=candidates&job=" + id;
const total = (j: Posting) =>
  j.pending + j.shortlisted + j.rejected + j.withdrawn;

export default function CompanyDashboard({
  id,
  name,
}: {
  id: number;
  name: string;
}) {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const query = useQuery({
    queryKey: ["hiring", "dashboard", id],
    queryFn: () => read<Summary>("/company/dashboard"),
    refetchInterval: 30000,
  });
  const cache = useQueryClient();
  const [selected, select] = useState<number>();
  const d = query.data;
  if (!d)
    return (
      <section className="sheet my-6">
        {query.isError ? (
          <button onClick={() => query.refetch()}>
            Unable to load dashboard. Retry
          </button>
        ) : (
          "Loading hiring activity..."
        )}
      </section>
    );
  const state = (j: Posting) =>
    j.status === "DRAFT"
      ? "Draft"
      : j.status === "CLOSED"
        ? "Closed"
        : j.deadline < d.today
          ? "Expired"
          : "Open";
  const active = d.postings.filter((j) => state(j) === "Open");
  const count = (key: "pending" | "shortlisted" | "rejected" | "withdrawn") =>
    d.postings.reduce((sum, j) => sum + j[key], 0);
  const applications = d.postings.reduce((sum, j) => sum + total(j), 0);
  const visible = d.postings.filter(
    (j) =>
      (filter === "All" ||
        (filter === "Needs review" ? j.pending > 0 : state(j) === filter)) &&
      j.title.toLowerCase().includes(search.toLowerCase().trim()),
  );
  const days = (j: Posting) =>
    Math.round((Date.parse(j.deadline) - Date.parse(d.today)) / 86400000);
  const recent = d.recent.map((a) => ({
    ...a,
    match:
      a.status === "WITHDRAWN"
        ? null
        : (cache.getQueryData<Entry>(["hiring", "review", a.id])?.match ??
          cache
            .getQueryData<Entry[]>(["hiring", "candidates", a.postingId])
            ?.find((e) => e.id === a.id)?.match),
  }));
  const current = recent.find((a) => a.id === selected);
  const bands = recent.flatMap((a) => (a.match ? [a.match.band] : []));
  const metrics = [
    {
      label: "Open internships",
      value: active.length,
      Icon: BriefcaseBusiness,
    },
    { label: "Total applications", value: applications, Icon: Users },
    { label: "Pending review", value: count("pending"), Icon: Clock3 },
    { label: "Shortlisted", value: count("shortlisted"), Icon: UserCheck },
  ];
  return (
    <section className="companyDash">
      <div className="dashLine talentHero">
        <div>
          <small>Recruiter workspace</small>
          <h1>{d.company || "Hiring dashboard"}</h1>
          <p>Welcome, {name}</p>
        </div>
        <div className="dashLinks">
          <button
            title="Refresh"
            aria-label="Refresh"
            onClick={() => query.refetch()}
            disabled={query.isFetching}
          >
            <RefreshCw
              size={18}
              className={query.isFetching ? "animate-spin" : ""}
            />
          </button>
          {query.isError && <span role="alert">Refresh failed</span>}
          <Link to={base + "?view=profile"}>Company profile</Link>
          <Link to={base}>Manage internships</Link>
          {d.company && (
            <Link className="primary" to={base + "?view=new"}>
              <Plus size={17} />
              New internship
            </Link>
          )}
        </div>
      </div>
      {!d.company ? (
        <div className="sheet">
          <h2>Set up your company</h2>
          <p>Complete your company profile to publish your first internship.</p>
          <Link to={base + "?view=profile"}>Get started &rarr;</Link>
        </div>
      ) : (
        <>
          <div className="dashMetrics">
            {metrics.map(({ label, value, Icon }) => (
              <StatCard
                key={label}
                icon={Icon}
                label={label}
                value={value}
                helper={
                  {
                    "Open internships": "Accepting applications",
                    "Total applications": "Across all postings",
                    "Pending review": "Awaiting your decision",
                    Shortlisted: "Selected for the next step",
                  }[label] || ""
                }
                trend={[]}
              />
            ))}
          </div>
          <div className="talentTags">
            <span>{count("rejected")} rejected</span>
            <span>{count("withdrawn")} withdrawn</span>
            <span>
              {d.postings.filter((j) => state(j) === "Draft").length} drafts
            </span>
          </div>
          <div className="talentGrid">
            <section className="sheet">
              <h2>Applications funnel</h2>
              <FunnelBars
                data={[
                  { name: "Applied", value: applications },
                  {
                    name: "Reviewed",
                    value: count("shortlisted") + count("rejected"),
                  },
                  { name: "Shortlisted", value: count("shortlisted") },
                ]}
              />
              <p>Reviewed counts shortlisted and rejected applications.</p>
            </section>
            <section className="sheet talentJobs">
              <h2>Internship activity</h2>
              <div className="dashTools">
                <input
                  type="search"
                  aria-label="Search internships"
                  placeholder="Search internships"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  aria-label="Posting filter"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  {[
                    "All",
                    "Needs review",
                    "Open",
                    "Draft",
                    "Closed",
                    "Expired",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              {!visible.length && (
                <p>
                  {d.postings.length
                    ? "No postings match these filters."
                    : "Create your first internship to start accepting applications."}
                </p>
              )}
              {visible.map((j) => (
                <div key={j.id} className="dashItem">
                  <div className="dashLine">
                    <h3>{j.title}</h3>
                    <span data-state={state(j)}>{state(j)}</span>
                  </div>
                  <p>
                    {date(j.deadline)} IST &middot; {total(j)} applications
                    &middot; {j.shortlisted} shortlisted
                  </p>
                  {state(j) === "Open" && (
                    <progress
                      aria-label="Days remaining in final 30 days"
                      max="30"
                      value={Math.min(30, days(j))}
                      title={days(j) + " days left (30-day scale)"}
                    />
                  )}
                  <div className="dashLine">
                    {d.recent
                      .filter(
                        (a) => a.postingId === j.id && a.status !== "WITHDRAWN",
                      )
                      .slice(0, 3)
                      .map((a) => (
                        <i key={a.id} className="talentFace" title={a.name}>
                          {initials(a.name)}
                        </i>
                      ))}
                    {j.status === "DRAFT" ? (
                      <Link to={base + "?view=edit&job=" + j.id}>
                        Edit draft
                      </Link>
                    ) : (
                      <>
                        <Link to={candidates(j.id)}>View candidates</Link>
                        {j.pending > 0 && (
                          <Link
                            className="reviewLink"
                            to={candidates(j.id) + "&stage=APPLIED"}
                          >
                            Review pending ({j.pending}){" "}
                            <ArrowUpRight size={14} />
                          </Link>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </section>

            <section className="sheet">
              <h2>Upcoming deadlines</h2>
              {!active.length && <p>No open internships.</p>}
              {active
                .sort((a, b) => days(a) - days(b))
                .slice(0, 4)
                .map((j) => (
                  <Link className="dashItem" to={candidates(j.id)} key={j.id}>
                    <span className={days(j) < 3 ? "urgent" : ""}>
                      {days(j)}d left
                    </span>{" "}
                    <b>{j.title}</b>
                    <p>
                      <CalendarDays size={15} />
                      {j.deadline === d.today ? "Today" : date(j.deadline)}{" "}
                      &middot; 11:59 pm IST
                    </p>
                  </Link>
                ))}
            </section>

            <section className="sheet talentRecent">
              <h2>Recent applicants</h2>
              {!recent.length && <p>New applications will appear here.</p>}
              {recent.map((a) => (
                <button
                  key={a.id}
                  className="talentRow"
                  onClick={() => select(a.id)}
                >
                  <i className="talentFace">{initials(a.name)}</i>
                  <span>
                    <strong>{a.name}</strong>
                    <br />
                    {a.title} &middot; {date(a.appliedOn)}
                  </span>
                  {a.match && <MatchGauge match={a.match} size={56} />}
                  <span>
                    {a.match?.items.some(
                      (i) => i.evidenceType === "ASSESSED",
                    ) && <EvidenceBadge type="ASSESSED" />}{" "}
                    {display(a.status)}
                  </span>
                  <b>
                    {a.status === "APPLIED"
                      ? "Shortlist / Reject"
                      : "View details"}{" "}
                    &rarr;
                  </b>
                </button>
              ))}
            </section>
            <section className="sheet">
              <h2>Candidate quality</h2>
              <StackedBars
                data={Array.from(new Set(bands), (band) => ({
                  name: display(band),
                  value: bands.filter((b) => b === band).length,
                }))}
              />
              <p>
                {bands.length} of {recent.length} recent applicants with loaded
                scores. Open a review to see skill evidence and add its score.
              </p>
            </section>
          </div>
          {current && (
            <Drawer title={current.name} onClose={() => select(undefined)}>
              <div className="hire talentReview">
                <h3>{current.title}</h3>
                <Link
                  to={
                    candidates(current.postingId) + "&application=" + current.id
                  }
                >
                  Full application &rarr;
                </Link>
                {current.match && (
                  <MatchGauge match={current.match} size={96} />
                )}
                <Review id={current.id} />
              </div>
            </Drawer>
          )}
        </>
      )}
    </section>
  );
}
