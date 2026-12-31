import {
  TailorAction,
  useResumeVersions,
  useResumeChoice,
} from "./TailorResume";
import { useList } from "../../components/ui/useList";
import { JobDetail, Countdown } from "./JobDetail";
import { matchScore } from "../../components/charts/math";
import { termLines } from "./Terms";

import { useResumeFile, ResumePreview } from "../student/UploadResume";
import { Skeleton } from "../../components/ui/Kit";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Bookmark,
  BriefcaseBusiness,
  MapPin,
  Layers,
  Monitor,
  CalendarDays,
  Target,
  ChevronRight,
} from "lucide-react";
import { api } from "../../api/client";
import {
  type Entry,
  type Listing,
  Score,
  Explanation,
  useHiringAction,
  display,
  date,
} from "./shared";

export default function Discovery({ userId }: { userId: number }) {
  const [params, setParams] = useSearchParams();
  const tab = params.get("view") || "discover";
  const store = "saved-postings-" + userId;
  const [saved, save] = useState<number[]>(() =>
    JSON.parse(localStorage.getItem(store) || "[]"),
  );
  const [selected, select] = useState<number | undefined>(
    Number(params.get("job")) || undefined,
  );
  const [sheet, setSheet] = useState(false);
  const [term, search] = useState("");
  const [override, filter] = useState<string>();
  const { choices, choose } = useResumeChoice(userId);
  const { data: file } = useResumeFile();
  const versions = useResumeVersions(
    userId,
    file?.filename.toLowerCase().endsWith(".docx") ? file.revision : undefined,
  );
  const [band, rank] = useState("");
  const { run, busy, error } = useHiringAction();
  const query = useQuery({
    queryKey: ["hiring", userId, "student"],
    refetchInterval: 12000,
    queryFn: async () => {
      const [profile, list, apps] = await Promise.all([
        api.get<{ workMode?: string; targetRoleId?: number }>(
          "/students/me/profile",
        ),
        api.get<Listing[]>("/students/me/matches"),
        api.get<Entry[]>("/students/me/applications"),
      ]);
      const target = profile.data.targetRoleId;
      const items = target
        ? (
            await api.get<{ items: { skillId: number }[] }>(
              "/students/me/gap-report",
              { params: { roleId: target } },
            )
          ).data.items
        : [];
      return {
        jobs: list.data,
        entries: apps.data,
        mode: profile.data.workMode,
        focus: items.map((i) => i.skillId),
      };
    },
  });
  const data = query.data;
  const mode = override ?? (tab === "saved" ? "" : (data?.mode ?? ""));
  const visible = data?.jobs.filter(
    ({ internship: j, match }) =>
      (tab !== "saved" || saved.includes(j.id)) &&
      (!mode || j.mode === mode) &&
      (!band || match.band === band) &&
      [
        j.title,
        j.company.name,
        j.location,
        ...j.requirements.map((r) => r.skill),
      ]
        .join(" ")
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
  );
  const applications = useList()(
    data?.entries ?? [],
    "applications",
    (a) => a.internship.title + " " + a.internship.company.name,
    (a) => a.status,
  );
  const jobs = useList()(
    visible ?? [],
    "openings",
    (a) => a.internship.title,
    () => "",
    [tab, term, mode, band].join(":"),
    12,
    true,
    visible?.findIndex((a) => a.internship.id === selected),
  );
  function toggle(id: number) {
    const next = saved.includes(id)
      ? saved.filter((v) => v !== id)
      : [...saved, id];
    save(next);
    localStorage.setItem(store, JSON.stringify(next));
  }
  return (
    <main className="hire">
      <Link to="/student">
        <ArrowLeft />
        Dashboard
      </Link>
      <h1>Internships</h1>
      <div className="hireTabs">
        {["discover", "saved", "applications"].map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => setParams({ view: t })}
          >
            {t}
          </button>
        ))}
      </div>
      {error && <em role="alert">{error}</em>}
      {!data ? (
        query.isError ? (
          <button onClick={() => query.refetch()}>Unable to load. Retry</button>
        ) : (
          <Skeleton />
        )
      ) : tab === "applications" ? (
        <>
          <p>Scores reflect your skills when you applied.</p>
          {!data.entries.length && (
            <p className="sheet">You have no applications yet.</p>
          )}
          {applications.tools}
          {applications.items.map((a) => (
            <section
              className="sheet applicationEvent"
              data-stage={a.status}
              key={a.id}
            >
              <div className="spread">
                <div>
                  <small>{a.status}</small>
                  <h2>{a.internship.title}</h2>
                  <p>{a.internship.company.name}</p>
                </div>
                {a.match && <Score match={a.match} />}
              </div>
              <p>
                Applied {date(a.appliedOn)} &middot; Updated {date(a.changedOn)}
              </p>
              {a.recruiterNote && (
                <p className="notice">
                  Recruiter feedback &middot; {a.recruiterNote}
                </p>
              )}
              {a.resumeAttached && (
                <p>
                  Attached at submission:{" "}
                  {a.uploadedResumeName || "Profile resume"}
                </p>
              )}
              {a.match && <Explanation match={a.match} />}
              {["APPLIED", "SHORTLISTED"].includes(a.status) && (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "Withdraw this application? You cannot reapply to this posting.",
                      )
                    )
                      run(() => api.delete("/applications/" + a.id));
                  }}
                >
                  Withdraw application
                </button>
              )}
            </section>
          ))}
        </>
      ) : (
        <>
          <div className="filters">
            <input
              type="search"
              placeholder="Role, company, skill or city"
              aria-label="Search internships"
              value={term}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Work mode"
              value={mode}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All work modes</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
              <option value="ONSITE">On site</option>
            </select>
            <select
              aria-label="Match band"
              value={band}
              onChange={(e) => rank(e.target.value)}
            >
              <option value="">All matches</option>
              {["STRONG", "MODERATE", "DEVELOPING"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <p>{visible?.length} open positions &middot; Highest match first</p>
          {data.mode && override === undefined && tab !== "saved" && (
            <button onClick={() => filter("")}>
              Showing preferred mode ({data.mode}) &middot; Show all
            </button>
          )}
          {!visible?.length && (
            <section className="sheet">
              <BriefcaseBusiness />
              <h3>
                {tab === "saved"
                  ? "No saved openings here"
                  : "No matching openings"}
              </h3>
              <p>
                Try a different filter or check back when a recruiter publishes
                a position.
              </p>
            </section>
          )}
          <div className="openingGrid">
            {jobs.tools}
            {jobs.items.map(
              ({ internship: j, match, eligibilityIssues = [] }) => {
                const blocked = eligibilityIssues.length > 0;
                const { offer, rules } = termLines(j.terms);
                const entry = data.entries.find(
                  (a) => a.internship.id === j.id,
                );
                const options =
                  versions.data?.filter(
                    (c) => c.internshipId === j.id && c.finalized,
                  ) ?? [];
                const choice =
                  choices[j.id] ??
                  (options.length ? String(options[0].versionId) : "");
                const tailored = options.find(
                  (c) => String(c.versionId) === choice,
                );
                const uploaded = choice === "upload" && !!file;
                const profile = choice === "profile";
                const invalid = !!choice && !uploaded && !profile && !tailored;
                const expanded = selected === j.id;
                const open = (apply: boolean, target = j.id) => {
                  select(target);
                  setSheet(apply);
                  if (apply && window.matchMedia("(max-width:760px)").matches)
                    return;
                  requestAnimationFrame(() => {
                    const el = document.getElementById(
                      (apply ? "apply-" : "job-") + target,
                    );
                    el?.focus({ preventScroll: true });
                    el?.scrollIntoView({ block: apply ? "center" : "start" });
                  });
                };
                return (
                  <section
                    className={"sheet opening" + (expanded ? " expanded" : "")}
                    key={j.id}
                    id={"job-" + j.id}
                    tabIndex={-1}
                  >
                    <div className="spread">
                      <div className="jobIcon">
                        <BriefcaseBusiness size={23} />
                      </div>
                      <span className="openBadge">Applications open</span>
                      <button
                        className="saveJob"
                        aria-label={
                          saved.includes(j.id) ? "Saved" : "Save for later"
                        }
                        title={
                          saved.includes(j.id)
                            ? "Remove bookmark"
                            : "Save for later"
                        }
                        onClick={() => toggle(j.id)}
                        aria-pressed={saved.includes(j.id)}
                      >
                        <Bookmark
                          size={19}
                          fill={saved.includes(j.id) ? "currentColor" : "none"}
                        />
                      </button>
                    </div>
                    <small>{j.company.name}</small>
                    <h2>{j.title}</h2>
                    <div className="jobTags">
                      <span>
                        <MapPin size={15} />
                        {j.location}
                      </span>
                      <span>
                        <Monitor size={15} />
                        {display(j.mode)}
                      </span>
                      <span>
                        <Layers size={15} />
                        {j.requirements.length}{" "}
                        {j.requirements.length === 1 ? "skill" : "skills"}
                      </span>
                      {offer.map((s) => (
                        <span key={s}>{s}</span>
                      ))}
                      {rules.length > 0 && !entry && (
                        <span>
                          {blocked
                            ? "Check eligibility"
                            : "Academically eligible"}
                        </span>
                      )}
                    </div>
                    {expanded && <Countdown deadline={j.deadline} />}
                    <div className="jobFacts">
                      <div>
                        <span>
                          <CalendarDays size={16} />
                          Deadline
                        </span>
                        <b>{date(j.deadline)} IST</b>
                      </div>
                      <div>
                        <span>
                          <Target size={16} />
                          Your match
                        </span>
                        <b>
                          {matchScore(match)}% &middot; {display(match.band)}
                        </b>
                      </div>
                    </div>
                    <div className="jobStatus">
                      <span>Application status</span>
                      <b>{entry ? display(entry.status) : "Not applied"}</b>
                    </div>
                    <div className="spread jobActions">
                      <button
                        aria-expanded={expanded}
                        onClick={() =>
                          expanded
                            ? (select(undefined), setSheet(false))
                            : open(false)
                        }
                      >
                        {expanded ? "Hide Details" : "View Details"}
                        <ChevronRight size={16} />
                      </button>
                      <TailorAction
                        userId={userId}
                        jobId={j.id}
                        title={j.title}
                        revision={
                          file?.filename.toLowerCase().endsWith(".docx")
                            ? file.revision
                            : undefined
                        }
                      />
                      {entry ? (
                        <button
                          onClick={() => setParams({ view: "applications" })}
                        >
                          View application
                        </button>
                      ) : blocked ? (
                        <button className="primary" onClick={() => open(true)}>
                          Review criteria
                        </button>
                      ) : (
                        <button className="primary" onClick={() => open(true)}>
                          Apply now
                        </button>
                      )}
                    </div>
                    {expanded && (
                      <JobDetail
                        listing={{ internship: j, match, eligibilityIssues }}
                        others={visible ?? []}
                        focus={data.focus}
                        saved={saved.includes(j.id)}
                        toggle={() => toggle(j.id)}
                        pendingSheet={sheet}
                        closeSheet={() => setSheet(false)}
                        showSheet={() => setSheet(true)}
                        openJob={(id) => open(false, id)}
                      >
                        <div
                          className="spread applyBox"
                          id={"apply-" + j.id}
                          tabIndex={-1}
                        >
                          {blocked && !entry ? (
                            <div>
                              <b>Application unavailable</b>
                              {eligibilityIssues.map((s) => (
                                <p key={s}>{s}</p>
                              ))}
                              <Link to="/student/profile#education">
                                Review education details
                              </Link>
                            </div>
                          ) : (
                            <>
                              {" "}
                              {!entry &&
                                (file ? (
                                  <label>
                                    Resume attachment
                                    <select
                                      value={choice}
                                      onChange={(e) =>
                                        choose(j.id, e.target.value)
                                      }
                                    >
                                      {invalid && (
                                        <option value={choice} disabled>
                                          Choose another resume
                                        </option>
                                      )}
                                      {options.map((c) => (
                                        <option
                                          key={c.versionId}
                                          value={String(c.versionId)}
                                        >
                                          Tailored for this job / Version{" "}
                                          {c.versionNumber}
                                        </option>
                                      ))}
                                      <option value="upload">
                                        Original resume / {file.filename}
                                      </option>
                                      <option value="profile">
                                        Profile resume
                                      </option>
                                      <option value="">No resume</option>
                                    </select>
                                  </label>
                                ) : (
                                  <label className="attach">
                                    <input
                                      type="checkbox"
                                      checked={profile}
                                      onChange={(e) =>
                                        choose(
                                          j.id,
                                          e.target.checked ? "profile" : "",
                                        )
                                      }
                                    />{" "}
                                    Attach profile resume (includes email and
                                    education)
                                  </label>
                                ))}
                              {!entry && tailored && (
                                <ResumePreview
                                  key={tailored.versionId}
                                  name={
                                    "Tailored version " +
                                    tailored.versionNumber +
                                    ".pdf"
                                  }
                                  source={
                                    "/students/me/resume-tailor/" +
                                    tailored.versionId +
                                    "/download?format=pdf"
                                  }
                                />
                              )}
                              {!entry && uploaded && file && (
                                <ResumePreview
                                  key={file.revision}
                                  name={file.filename}
                                />
                              )}
                              {!entry && profile && (
                                <Link to="/student/profile#resume">
                                  Preview resume
                                </Link>
                              )}
                              {!entry && invalid && (
                                <p role="alert">
                                  Your selected resume is unavailable. Please
                                  update your selection.
                                </p>
                              )}
                              {entry ? (
                                <button
                                  onClick={() =>
                                    setParams({ view: "applications" })
                                  }
                                >
                                  {entry.status}
                                </button>
                              ) : (
                                <button
                                  className="primary"
                                  disabled={
                                    busy || invalid || versions.isLoading
                                  }
                                  onClick={() => {
                                    if (
                                      confirm(
                                        tailored
                                          ? "Share tailored resume version " +
                                              tailored.versionNumber +
                                              " for " +
                                              j.title +
                                              " as a DOCX, along with your profile projects, skill evidence, certification matches and scores?"
                                          : uploaded
                                            ? "Share " +
                                              file?.filename +
                                              " in full, along with your profile projects, skill evidence, certification matches and scores?"
                                            : profile
                                              ? "Share your resume including email, education, goals, skills, projects and certifications with this recruiter?"
                                              : "Apply and share your name, skill evidence, certification matches, scores and profile projects with this recruiter?",
                                      )
                                    )
                                      run(
                                        () =>
                                          api.post(
                                            "/internships/" +
                                              j.id +
                                              "/applications",
                                            null,
                                            {
                                              params: {
                                                attachResume: profile,
                                                resumeVersionId:
                                                  tailored?.versionId,
                                                uploadRevision: uploaded
                                                  ? file?.revision
                                                  : undefined,
                                              },
                                            },
                                          ),
                                        () =>
                                          setParams({ view: "applications" }),
                                      );
                                  }}
                                >
                                  Apply
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </JobDetail>
                    )}
                  </section>
                );
              },
            )}
          </div>
        </>
      )}
    </main>
  );
}
