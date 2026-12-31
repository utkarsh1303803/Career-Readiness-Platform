import "./evidence.css";
import ProjectReview from "./ProjectReview";
import { Toast } from "../../components/ui/Kit";
import ApplicantExport from "./ApplicantExport";
import CandidateActions from "./CandidateActions";
import { TermSummary, TermFields } from "./Terms";
import { useState } from "react";
import { DownloadFile, ResumePreview } from "../student/UploadResume";
import { Resume } from "../student/Resume";
import CompanyForm from "./CompanyForm";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useFieldArray, useForm } from "react-hook-form";
import { ArrowLeft, Plus } from "lucide-react";
import { api } from "../../api/client";
import {
  type Company,
  type Entry,
  type Job,
  type Draft,
  Score,
  Explanation,
  useHiringAction,
  display,
  date,
} from "./shared";
type Skill = { id: number; name: string };
const url = "/company/internships";
type Panel = "profile" | "jobs" | "edit" | "candidates";

export default function Recruiting() {
  const [params, setParams] = useSearchParams();
  const [current, select] = useState<Panel>("jobs");
  const [saved, setSaved] = useState(false);
  const [picked, pick] = useState<Job>();
  const { run, busy, error } = useHiringAction();
  const query = useQuery({
    queryKey: ["hiring", "recruiter"],
    queryFn: async () => {
      const [company, jobs] = await Promise.all([
        api.get<Company>("/companies/me"),
        api.get<Job[]>(url),
      ]);
      const skills: Skill[] = [];
      for (let page = 0; ; page++) {
        const { data } = await api.get("/skills", {
          params: { size: 100, page },
        });
        skills.push(...data.items);
        if (!data.items.length || skills.length >= data.totalElements) break;
      }
      return { company: company.data, jobs: jobs.data, skills };
    },
  });
  const data = query.data;
  const view = params.get("view");
  const linked = data?.jobs.find((j) => j.id === Number(params.get("job")));
  const job = view === "new" ? undefined : (linked ?? picked);
  const panel =
    view === "profile"
      ? "profile"
      : view === "new" || (view === "edit" && linked?.status === "DRAFT")
        ? "edit"
        : view === "candidates" && linked && linked.status !== "DRAFT"
          ? "candidates"
          : current;
  function navigate(target: Panel, j?: Job) {
    pick(j);
    if (target === "profile" || params.has("view"))
      setParams(target === "profile" ? { view: "profile" } : {}, {
        replace: true,
      });
    select(target === "profile" ? "jobs" : target);
  }
  return (
    <main className="hire">
      <Link to="/company">
        <ArrowLeft />
        Dashboard
      </Link>
      <h1>Recruiting</h1>
      {saved && (
        <Toast onClose={() => setSaved(false)}>Company profile saved</Toast>
      )}
      {!data ? (
        query.isError ? (
          <button onClick={() => query.refetch()}>Unable to load. Retry</button>
        ) : (
          "Loading..."
        )
      ) : (
        <>
          <div className="hireTabs">
            <button
              onClick={() => navigate("jobs")}
              aria-pressed={panel === "jobs" && !!data.company.id}
            >
              Postings
            </button>
            <button
              onClick={() => navigate("profile")}
              aria-pressed={panel === "profile" || !data.company.id}
            >
              Company profile
            </button>
          </div>
          {error && <em role="alert">{error}</em>}
          {!data.company.id || panel === "profile" ? (
            <CompanyForm
              onSaved={() => setSaved(true)}
              jobs={data.jobs.filter((j) => j.status === "OPEN" && !expired(j))}
              company={data.company}
              done={() => navigate("jobs")}
            />
          ) : panel === "edit" ? (
            <Editor
              job={job}
              skills={data.skills}
              done={() => navigate("jobs")}
            />
          ) : panel === "candidates" && job ? (
            <Candidates job={job} />
          ) : (
            <>
              <div className="spread">
                <div>
                  <small>{data.company.name}</small>
                  <h2>
                    {
                      data.jobs.filter(
                        (j) => j.status === "OPEN" && !expired(j),
                      ).length
                    }{" "}
                    open positions
                  </h2>
                </div>
                <button className="primary" onClick={() => navigate("edit")}>
                  <Plus size={18} />
                  New internship
                </button>
              </div>
              {!data.jobs.length && (
                <p className="sheet">
                  Create a draft, review the skill requirements and publish it
                  to students.
                </p>
              )}
              {data.jobs.map((j) => (
                <section className="sheet" key={j.id}>
                  <small>
                    {j.status}
                    {expired(j) ? " / expired" : ""}
                  </small>
                  <h2>{j.title}</h2>
                  <p>
                    {j.location} &middot; {display(j.mode)} &middot; Deadline{" "}
                    {date(j.deadline)} IST
                  </p>
                  <TermSummary terms={j.terms} />
                  <p className="whitespace-pre-line">{j.description}</p>
                  <div className="chips">
                    {j.requirements.map((r) => (
                      <span key={r.skillId}>
                        {r.skill} / {display(r.requirementType)} / Level{" "}
                        {r.minLevel}
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-6 flex-wrap items-center">
                    {j.status === "DRAFT" ? (
                      <>
                        <button
                          disabled={busy}
                          onClick={() => navigate("edit", j)}
                        >
                          Edit draft
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => {
                            if (confirm("Delete this draft?"))
                              run(() => api.delete(url + "/" + j.id));
                          }}
                        >
                          Delete draft
                        </button>
                      </>
                    ) : (
                      <button onClick={() => navigate("candidates", j)}>
                        View candidates
                      </button>
                    )}
                    {(j.status === "OPEN" || !expired(j)) && (
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={() =>
                          run(() =>
                            api.patch(url + "/" + j.id + "/status", {
                              status: j.status === "OPEN" ? "CLOSED" : "OPEN",
                            }),
                          )
                        }
                      >
                        {j.status === "OPEN"
                          ? "Close posting"
                          : j.status === "DRAFT"
                            ? "Publish"
                            : "Reopen"}
                      </button>
                    )}
                  </div>
                </section>
              ))}
            </>
          )}
        </>
      )}
    </main>
  );
}
function expired(j: Job) {
  return Date.now() > Date.parse(j.deadline + "T23:59:59.999+05:30");
}
function Editor({
  job,
  skills,
  done,
}: {
  job?: Job;
  skills: Skill[];
  done: () => void;
}) {
  const { run, busy, error } = useHiringAction();
  const [review, set] = useState(false);
  const { register, control, handleSubmit, watch } = useForm<Draft>({
    defaultValues: job ?? {
      mode: "REMOTE",
      requirements: [
        { skillId: skills[0]?.id, requirementType: "REQUIRED", minLevel: 3 },
      ],
    },
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "requirements",
  });
  const form = watch();
  const unused = skills.find(
    (s) => !form.requirements.some((r) => Number(r.skillId) === s.id),
  );
  const duplicate =
    new Set(form.requirements.map((r) => Number(r.skillId))).size !==
    fields.length;
  return (
    <form
      className="sheet"
      onSubmit={handleSubmit((v) => {
        if (!review) {
          set(true);
          return;
        }
        run(
          () => (job ? api.put(url + "/" + job.id, v) : api.post(url, v)),
          done,
        );
      })}
    >
      <small>
        {review ? "Step 2 / Review" : "Step 1 / Details and skills"}
      </small>
      <h2>{review ? form.title : job ? "Edit draft" : "New internship"}</h2>
      <fieldset hidden={review}>
        <label>
          Position title
          <input required maxLength={150} {...register("title")} />
        </label>
        <label>
          Job description
          <textarea
            required
            maxLength={6000}
            rows={5}
            {...register("description")}
          />
        </label>
        <div className="filters">
          <label>
            Location
            <input required maxLength={120} {...register("location")} />
          </label>
          <label>
            Work mode
            <select {...register("mode")}>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
              <option value="ONSITE">On site</option>
            </select>
          </label>
          <label>
            Deadline (IST)
            <input type="date" required {...register("deadline")} />
          </label>
        </div>
        <TermFields register={register} />
        <h3 className="mt-6">Skill requirements</h3>
        {fields.map((f, i) => (
          <div className="filters" key={f.id}>
            <label>
              Skill
              <select
                {...register(`requirements.${i}.skillId`, {
                  valueAsNumber: true,
                })}
              >
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Importance
              <select {...register(`requirements.${i}.requirementType`)}>
                <option value="REQUIRED">Required</option>
                <option value="PREFERRED">Preferred</option>
              </select>
            </label>
            <label>
              Minimum level
              <input
                type="number"
                min="1"
                max="5"
                required
                {...register(`requirements.${i}.minLevel`, {
                  valueAsNumber: true,
                })}
              />
            </label>
            <button
              type="button"
              disabled={fields.length === 1}
              onClick={() => remove(i)}
            >
              Remove
            </button>
          </div>
        ))}
        {duplicate && <em>Use each skill only once.</em>}
        <button
          type="button"
          disabled={!unused || fields.length >= 50}
          onClick={() =>
            unused &&
            append({
              skillId: unused.id,
              requirementType: "PREFERRED",
              minLevel: 2,
            })
          }
        >
          Add skill
        </button>
      </fieldset>
      {review && (
        <>
          <p>
            {form.location} &middot; {display(form.mode)} &middot;{" "}
            {date(form.deadline)}
          </p>
          <TermSummary terms={form.terms} />
          <p className="whitespace-pre-line">{form.description}</p>
          <div className="chips">
            {form.requirements.map((r) => (
              <span key={r.skillId}>
                {skills.find((s) => s.id === Number(r.skillId))?.name} /{" "}
                {display(r.requirementType)} / Level {r.minLevel}
              </span>
            ))}
          </div>
          <p>
            Publish from Postings after saving. Publishing locks these
            requirements.
          </p>
          <button type="button" disabled={busy} onClick={() => set(false)}>
            Back to details
          </button>
        </>
      )}
      {error && <em role="alert">{error}</em>}
      <button className="primary" disabled={busy || duplicate}>
        {review ? "Save draft" : "Review draft"}
      </button>
    </form>
  );
}

function Candidates({ job }: { job: Job }) {
  const [skill, filter] = useState("");
  const [evidence, choose] = useState("");
  const [params] = useSearchParams();
  const [stage, setStage] = useState(
    params.get("stage") === "APPLIED" ? "APPLIED" : "",
  );
  const [selected, open] = useState<number | undefined>(
    Number(params.get("application")) || undefined,
  );
  const list = useQuery({
    queryKey: ["hiring", "candidates", job.id],
    refetchInterval: 10000,
    queryFn: async () =>
      (await api.get<Entry[]>(url + "/" + job.id + "/candidates")).data,
  });
  const [search, setSearch] = useState("");
  const [threshold, setThreshold] = useState("");
  const [minimum, setMinimum] = useState("");
  const [attachment, setAttachment] = useState("");
  const [ids, change] = useState<number[]>([]);
  const [sort, setSort] = useState("score");
  const rows = list.data ?? [];
  const resumeType = (a: Entry) =>
    a.uploadedResumeName
      ? "Uploaded file"
      : a.resumeAttached
        ? "Profile resume"
        : "No resume";
  function resetFilters() {
    change([]);
    setSearch("");
    setThreshold("");
    setMinimum("");
    setAttachment("");
    setSort("score");
    setStage("");
    filter("");
    choose("");
  }
  const shown = rows
    .filter((a) => !stage || a.status === stage)
    .filter((a) =>
      a.studentName.toLowerCase().includes(search.trim().toLowerCase()),
    )
    .filter(
      (a) =>
        !threshold || (a.evidence && a.evidence.total >= Number(threshold)),
    )
    .filter((a) => !minimum || (a.match && a.match.score >= Number(minimum)))
    .filter((a) => !attachment || (a.match && resumeType(a) === attachment))
    .filter(
      (a) =>
        (!skill && !evidence) ||
        a.match?.items.some(
          (i) =>
            (!skill ||
              (i.skill === skill &&
                (evidence === "MISSING" || i.evidenceType !== "MISSING"))) &&
            (!evidence || i.evidenceType === evidence),
        ),
    )
    .sort((a, b) => {
      if (sort === "projects")
        return (
          (b.evaluation?.total ?? -1) - (a.evaluation?.total ?? -1) ||
          a.id - b.id
        );
      if (sort === "evidence")
        return (
          (b.evidence?.total ?? -1) - (a.evidence?.total ?? -1) || a.id - b.id
        );
      if (sort === "name") return a.studentName.localeCompare(b.studentName);
      if (sort === "newest")
        return Date.parse(b.appliedOn) - Date.parse(a.appliedOn) || b.id - a.id;
      if (sort === "oldest")
        return Date.parse(a.appliedOn) - Date.parse(b.appliedOn) || a.id - b.id;
      return (b.match?.score ?? -1) - (a.match?.score ?? -1) || a.id - b.id;
    });
  return (
    <>
      <small>Applicant management</small>
      <h2>{job.title}</h2>
      <div className="chips">
        {["APPLIED", "SHORTLISTED", "REJECTED", "WITHDRAWN"].map((s) => (
          <span key={s}>
            {display(s)} {rows.filter((a) => a.status === s).length}
          </span>
        ))}
      </div>
      <section className="applicantTools">
        <div className="spread">
          <b>
            Showing {shown.length} of {rows.length} applicants
          </b>
          <button type="button" onClick={resetFilters}>
            Reset filters
          </button>
        </div>
        <div
          className="applicantGrid"
          onChangeCapture={(e) => {
            if (!(e.target as HTMLElement).hasAttribute("data-order"))
              change([]);
          }}
        >
          <label>
            Candidate name
            <input
              type="search"
              placeholder="Search applicants"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <label>
            Minimum evidence score
            <input
              type="number"
              min={0}
              max={100}
              step="0.1"
              placeholder="0 to 100"
              value={threshold}
              onChange={(e) => {
                const value = e.target.value;
                if (Number(value) >= 0 && Number(value) <= 100)
                  setThreshold(value);
              }}
            />
          </label>
          <label>
            Minimum match (%)
            <input
              type="number"
              placeholder="Any score"
              min={0}
              max={100}
              step="0.1"
              value={minimum}
              onChange={(e) => {
                const v = e.target.value;
                if (Number(v) >= 0 && Number(v) <= 100) setMinimum(v);
              }}
            />
          </label>
          <label>
            Resume
            <select
              value={attachment}
              onChange={(e) => setAttachment(e.target.value)}
            >
              <option value="">All resumes</option>
              {["Uploaded file", "Profile resume", "No resume"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Sort by
            <select
              data-order=""
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="score">Highest match</option>
              <option value="evidence">Highest evidence score</option>
              <option value="projects">Highest project evaluation</option>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name">Name A-Z</option>
            </select>
          </label>
          <label>
            Status
            <select
              aria-label="Application status"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
            >
              <option value="">All statuses</option>
              {["APPLIED", "SHORTLISTED", "REJECTED", "WITHDRAWN"].map((s) => (
                <option key={s} value={s}>
                  {display(s)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Skill
            <select
              aria-label="Filter skill"
              value={skill}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All skills</option>
              {job.requirements.map((r) => (
                <option key={r.skillId}>{r.skill}</option>
              ))}
            </select>
          </label>
          <label>
            Evidence
            <select
              aria-label="Filter evidence"
              value={evidence}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">All evidence</option>
              {["ASSESSED", "DEMONSTRATED", "SELF_DECLARED", "MISSING"].map(
                (v) => (
                  <option key={v} value={v}>
                    {display(v)}
                  </option>
                ),
              )}
            </select>
          </label>
        </div>
        <div>
          <p>Skill match reflects the application date.</p>
          <details>
            <summary>How the evidence score works</summary>
            <p>
              Assessments (25) use assessed levels relative to the job target.
              Projects (30) and certification titles (10) count mentions of the
              listed skills. Skill evidence (10) uses the original match score.
              These four factors use the posting weights. Resume (25) measures
              coverage of distinct job skills and recognised description
              keywords.
            </p>
            <p>
              Missing evidence earns zero points. Keyword matches do not verify
              authorship or proficiency. Review the work before shortlisting.
            </p>
          </details>
        </div>
      </section>
      {list.isError ? (
        <button onClick={() => list.refetch()}>Unable to load. Retry</button>
      ) : list.isPending ? (
        "Loading..."
      ) : (
        !shown.length && (
          <p>
            {rows.length
              ? "No applicants match these filters."
              : "No applications received yet."}
          </p>
        )
      )}
      <ApplicantExport
        job={job}
        rows={rows}
        shown={shown}
        ids={ids}
        refresh={async () =>
          (await list.refetch({ throwOnError: true })).data ?? []
        }
      />
      <CandidateActions job={job} ids={ids} change={change} shown={shown} />
      {shown.map((a) => (
        <section className="sheet" key={a.id}>
          <div className="spread">
            <div>
              {(a.status === "APPLIED" || a.status === "SHORTLISTED") && (
                <label className="pickApplicant">
                  <input
                    type="checkbox"
                    aria-label={"Select " + a.studentName}
                    checked={ids.includes(a.id)}
                    disabled={ids.length >= 50 && !ids.includes(a.id)}
                    onChange={(e) =>
                      change(
                        e.target.checked
                          ? [...ids, a.id]
                          : ids.filter((id) => id !== a.id),
                      )
                    }
                  />
                  Select
                </label>
              )}
              <small>{a.status}</small>
              <h3>{a.studentName}</h3>
              {a.evidence && (
                <div className="evidenceTotal">
                  <strong>Evidence score {a.evidence.total}/100</strong>
                  {a.evaluation && (
                    <strong>Project evaluation {a.evaluation.total}/100</strong>
                  )}
                  {a.evidence.legacy && <small>Retrospective</small>}
                </div>
              )}
              <p>Applied {date(a.appliedOn)}</p>
              {a.match && (
                <div className="candidateMeta">
                  <span>{resumeType(a)}</span>
                  <span>
                    {
                      a.match.items.filter((i) => i.evidenceType === "ASSESSED")
                        .length
                    }{" "}
                    of {a.match.items.length} skills assessed
                  </span>
                </div>
              )}
            </div>
            {a.match && (
              <>
                <Score match={a.match} />
                <button
                  aria-expanded={selected === a.id}
                  onClick={() => open(selected === a.id ? undefined : a.id)}
                >
                  {selected === a.id ? "Hide details" : "Review application"}
                </button>
              </>
            )}
          </div>
          {selected === a.id && a.match && <Review id={a.id} />}
        </section>
      ))}
    </>
  );
}
export function Review({ id }: { id: number }) {
  const { run, busy, error } = useHiringAction();
  const [note, write] = useState("");
  const query = useQuery({
    queryKey: ["hiring", "review", id],
    refetchInterval: 10000,
    queryFn: async () =>
      (await api.get<Entry>("/company/applications/" + id)).data,
  });
  const a = query.data;
  if (!a)
    return <p>{query.isError ? "Unable to load applicant." : "Loading..."}</p>;
  if (!a.match) return <p>Withdrawn</p>;
  function decide(status: string) {
    run(
      () =>
        api.patch("/company/applications/" + id + "/status", {
          status,
          note: note.trim() || a?.recruiterNote || "",
        }),
      () => write(""),
    );
  }
  return (
    <>
      <ProjectReview entry={a} key={a.id} />
      {a.evidence && (
        <section className="evidenceReview">
          <h3>Evidence score {a.evidence.total}/100</h3>
          <p>
            {a.evidence.legacy
              ? "Retrospective review uses available projects and only certifications shared in a profile resume."
              : "Captured when the student applied."}{" "}
            {a.evidence.resumeState} · {a.evidence.keywordCount} job keywords
          </p>
          {a.evidence.factors.map((f) => (
            <div className="factorLine" key={f.name}>
              <strong>{f.name}</strong>
              <progress
                aria-label={f.name + " points"}
                max={f.max}
                value={f.points}
              />
              <b>
                {f.points} / {f.max}
              </b>
              <small>{f.matches.join(", ") || "No matching evidence"}</small>
            </div>
          ))}
          <p>
            Project and certificate matches are based on keywords. Check the
            supporting material before deciding.
          </p>
        </section>
      )}
      <section className="reviewSkills">
        <h3>Skill evidence at submission</h3>
        {a.match.items.map((i) => (
          <div key={i.skillId} className="skillRow">
            <div>
              <b>{i.skill}</b>
              <p>
                {display(i.requirementType)} &middot; Target {i.requiredLevel}/5
              </p>
            </div>
            <div>
              <b>
                {i.studentLevel == null
                  ? "No level recorded"
                  : "Level " + i.studentLevel + "/5"}
              </b>
              <p>{display(i.evidenceType)}</p>
            </div>
            <span data-status={i.status}>{display(i.status)}</span>
          </div>
        ))}
      </section>
      <Explanation match={a.match} />
      {a.uploadedResumeName && (
        <div className="notice">
          <h3>Submitted resume</h3>
          <p>{a.uploadedResumeName}</p>
          <div className="flex gap-5 flex-wrap">
            <ResumePreview
              name={a.uploadedResumeName}
              source={"/company/applications/" + id + "/resume"}
            />
            <DownloadFile
              name={a.uploadedResumeName}
              url={"/company/applications/" + id + "/resume"}
            />
          </div>
        </div>
      )}
      {a.resume ? (
        <>
          <h3>Submitted resume</h3>
          <Resume data={a.resume} />
        </>
      ) : (
        <>
          <h3>Current profile projects</h3>
          {!a.projects.length && <p>No projects listed.</p>}
          {a.projects.map((p, i) => (
            <div key={i}>
              <b>{p.title}</b>
              <p>{p.description}</p>
              {p.link && /^https?:\/\//.test(p.link) && (
                <a href={p.link} target="_blank" rel="noreferrer">
                  Open project
                </a>
              )}
            </div>
          ))}
        </>
      )}
      {a.recruiterNote && <p>Sent feedback: {a.recruiterNote}</p>}
      {["APPLIED", "SHORTLISTED"].includes(a.status) && (
        <>
          <h3 className="my-4">Hiring decision</h3>
          <label>
            Feedback visible to student
            <textarea
              maxLength={1000}
              value={note}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          <div className="flex gap-6 mt-4">
            {a.status === "APPLIED" && (
              <button
                className="primary"
                disabled={busy}
                onClick={() => decide("SHORTLISTED")}
              >
                Shortlist
              </button>
            )}
            <button
              disabled={busy}
              onClick={() => {
                if (confirm("Reject this application?")) decide("REJECTED");
              }}
            >
              Reject
            </button>
          </div>
        </>
      )}
      {error && <em role="alert">{error}</em>}
    </>
  );
}
