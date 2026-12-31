import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Download, LoaderCircle, Sparkles } from "lucide-react";
import { isAxiosError } from "axios";
import { z } from "zod";
import { api } from "../../api/client";
import { Modal, Skeleton } from "../../components/ui/Kit";
import { LearningPin } from "../gap/LearningPins";
import "./tailor.css";

const root = "/students/me";
const base = root + "/resume-tailor/";
const id = z.number().int().positive();
const ticket = z.object({ versionId: id });
const card = ticket.extend({
  internshipId: id,
  status: z.enum(["FAILED", "PENDING", "READY"]),
  finalized: z.boolean(),
  versionNumber: id,
});
const labels = {
  CAREER_OBJECTIVE: "Career Objective",
  TECHNICAL_SKILLS: "Technical Skills",
  PROJECT_DESCRIPTION: "Project description",
  PROJECT_TECHNOLOGY: "Project technologies",
};
const change = z.object({
  changeId: id,
  section: z.enum([
    "CAREER_OBJECTIVE",
    "TECHNICAL_SKILLS",
    "PROJECT_DESCRIPTION",
    "PROJECT_TECHNOLOGY",
  ]),
  originalText: z.string(),
  newText: z.string(),
  keywordsAdded: z.array(z.string()),
});
const keyword = z.object({
  term: z.string(),
  skillId: id.nullable(),
  group: z.enum(["PRESENT", "SUPPORTED", "UNSUPPORTED"]),
  evidence: z.array(z.string()),
});
const review = card.omit({ finalized: true }).extend({
  versionNumber: id,
  keywords: z.array(keyword),
  coverageBefore: z.number().nullable(),
  coverageAfter: z.number().nullable(),
  review: z.object({
    step: z.string().optional(),
    source: z.string().optional(),
    preferredSkills: z.array(z.string()).optional(),
    skillSource: z.enum(["GROQ", "CATALOG"]).optional(),
    message: z.string().optional(),
    changes: z.array(change).default([]),
    trimmed: z.boolean().optional(),
    pages: z.number().optional(),
  }),
});
type Version = z.infer<typeof review>;
type Props = {
  userId: number;
  jobId: number;
  title: string;
  revision?: string;
};
const cardKey = ["resume-versions"];
function errorText(error: unknown) {
  if (isAxiosError(error)) {
    switch (error.response?.status) {
      case 429:
        return "You can generate 10 resumes per hour. Try again later.";
      case 422:
        return "Check that your resume is a readable Word (.docx) file.";
      case 409:
        return "Your resume or review has changed. Reopen it or regenerate.";
      case 404:
        return "This opening or resume is no longer available.";
    }
  }
  return "Unable to prepare the resume. Please try again.";
}
export function useResumeChoice(userId: number) {
  const client = useQueryClient();
  const key = ["application-resume", userId];
  const { data = {} } = useQuery<Record<number, string>>({
    queryKey: key,
    queryFn: () => JSON.parse(sessionStorage.getItem(key.join("-")) ?? "{}"),
    staleTime: Infinity,
    initialData: () =>
      JSON.parse(sessionStorage.getItem(key.join("-")) ?? "{}"),
  });
  function choose(job: number, value: string) {
    const next = { ...data, [job]: value };
    client.setQueryData(key, next);
    sessionStorage.setItem(key.join("-"), JSON.stringify(next));
  }
  return { choices: data, choose };
}
export function useResumeVersions(userId: number, revision?: string) {
  return useQuery({
    queryKey: [...cardKey, userId, revision],
    enabled: !!revision,
    queryFn: async () =>
      card.array().parse((await api.get(root + "/resume-versions")).data),
  });
}
export function TailorAction({ userId, jobId, title, revision }: Props) {
  const cache = useQueryClient();
  const [open, show] = useState(false);
  const [version, setVersion] = useState<number>();
  const cards = useResumeVersions(userId, revision);
  const current = cards.data?.find((c) => c.internshipId === jobId);
  const start = useMutation({
    mutationFn: async () =>
      ticket.parse(
        (await api.post(root + "/internships/" + jobId + "/resume-tailor"))
          .data,
      ),
    onSuccess: (t) => {
      setVersion(t.versionId);
      void cache.invalidateQueries({ queryKey: cardKey });
    },
  });
  function generate() {
    show(true);
    setVersion(undefined);
    start.mutate();
  }
  const pending = current?.status === "PENDING";
  const ready = current?.status === "READY";
  const finalized = ready && current.finalized;
  const close = () => {
    show(false);
    void cache.invalidateQueries({ queryKey: cardKey });
  };
  return (
    <>
      <div className="tailorAction">
        {finalized && (
          <span>
            <Check size={14} />
            Resume ready
          </span>
        )}
        <button
          type="button"
          className="tailorTrigger"
          disabled={!revision || start.isPending}
          title={
            revision
              ? "Tailor your resume for this role"
              : "Upload a Word (.docx) resume first"
          }
          onClick={() => {
            if (current && (pending || ready)) {
              setVersion(current.versionId);
              show(true);
            } else generate();
          }}
        >
          {pending || start.isPending ? (
            <LoaderCircle className="animate-spin" size={16} />
          ) : (
            <Sparkles size={16} />
          )}
          {finalized
            ? "Download"
            : ready
              ? "Review resume"
              : pending
                ? "View progress"
                : "Generate resume"}
        </button>
        {!revision && <Link to="/student/profile#resume">Upload DOCX</Link>}
        {ready && (
          <button onClick={generate} disabled={start.isPending}>
            Regenerate
          </button>
        )}
      </div>
      {open &&
        createPortal(
          <Modal title="Tailor resume" onClose={close}>
            <div className="tailorFlow">
              <p className="tailorTitle">{title}</p>
              {version ? (
                <Status
                  key={version}
                  version={version}
                  userId={userId}
                  retry={generate}
                />
              ) : start.isError ? (
                <Failure message={errorText(start.error)} retry={generate} />
              ) : (
                <Progress />
              )}
            </div>
          </Modal>,
          document.body,
        )}
    </>
  );
}

function Failure({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div role="alert">
      <p>{message}</p>
      <button className="primary" onClick={retry}>
        Try again
      </button>
    </div>
  );
}
function Progress({ step }: { step?: string }) {
  const [index, next] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => next(1), 700);
    return () => clearTimeout(t);
  }, []);
  const at = step === "PREPARING_CHANGES" ? 3 : step ? index + 1 : 0;
  return (
    <div className="tailorProgress" role="status">
      {[
        "Reading resume",
        "Reading job description",
        "Matching keywords",
        "Preparing changes",
      ].map((label, i) => (
        <div key={label} data-active={i <= at}>
          {i < at ? (
            <Check size={18} />
          ) : i === at ? (
            <LoaderCircle className="animate-spin" size={18} />
          ) : (
            <span />
          )}
          {label}
        </div>
      ))}
      <Skeleton rows={2} />
    </div>
  );
}
function Status({
  version,
  userId,
  retry,
}: {
  version: number;
  userId: number;
  retry: () => void;
}) {
  const cache = useQueryClient();
  const key = ["tailor-review", userId, version];
  const query = useQuery({
    queryKey: key,
    queryFn: async () => review.parse((await api.get(base + version)).data),
    refetchInterval: (q) => (q.state.data?.status === "PENDING" ? 1600 : false),
  });
  const v = query.data;
  const done = v?.review.step === "FINALIZED";
  const stage = done ? 2 : v?.status === "READY" ? 1 : 0;
  useEffect(() => {
    if (v?.status === "READY" || v?.status === "FAILED")
      void cache.invalidateQueries({ queryKey: cardKey });
  }, [v?.status, cache]);
  return (
    <>
      <ol className="tailorSteps">
        {["Analysing", "Review", "Ready"].map((s, i) => (
          <li
            key={s}
            aria-current={i === stage ? "step" : undefined}
            data-done={i <= stage}
          >
            {i + 1}. {s}
          </li>
        ))}
      </ol>
      {query.isError ? (
        <Failure
          message={errorText(query.error)}
          retry={() => void query.refetch()}
        />
      ) : !v || v.status === "PENDING" ? (
        <Progress step={v?.review.step} />
      ) : v.status === "FAILED" ? (
        <Failure
          message={v.review.message || "Generation failed"}
          retry={retry}
        />
      ) : done ? (
        <Downloads version={v} userId={userId} />
      ) : (
        <Review
          v={v}
          userId={userId}
          finish={(result) => {
            cache.setQueryData(key, result);
            void cache.invalidateQueries({ queryKey: cardKey });
          }}
        />
      )}
    </>
  );
}
function Highlight({ item }: { item: z.infer<typeof change> }) {
  const { originalText: a, newText: b } = item;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  return (
    <>
      {b.slice(0, start)}
      <mark>{b.slice(start, start + b.length - a.length)}</mark>
      {b.slice(start + b.length - a.length)}
    </>
  );
}
function Coverage({
  before,
  after,
}: {
  before: number | null;
  after: number | null;
}) {
  return (
    <div className="tailorCoverage">
      <strong>Keyword coverage</strong>
      {before === null || after === null ? (
        <p>No matching catalogue keywords found.</p>
      ) : (
        <>
          {[before, after].map((pct, i) => (
            <div key={i}>
              <span>{i ? "After" : "Before"}</span>
              <meter
                aria-label={i ? "After" : "Before"}
                value={pct}
                min={0}
                max={100}
              />
              <b>{pct}%</b>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
function Review({
  v,
  userId,
  finish,
}: {
  v: Version;
  userId: number;
  finish: (v: Version) => void;
}) {
  const [excluded, setExcluded] = useState<string[]>([]);
  const [manual, setManual] = useState<string[]>([]);
  const [attested, setAttested] = useState(false);
  const changes = v.review.changes.flatMap((c) => {
    const keywordsAdded = c.keywordsAdded.filter((t) => !excluded.includes(t));
    if (!keywordsAdded.length) return [];
    const list = c.keywordsAdded.join(", ");
    const at = c.newText.lastIndexOf(list);
    return [
      {
        ...c,
        keywordsAdded,
        newText:
          at < 0
            ? c.newText
            : c.newText.slice(0, at) +
              keywordsAdded.join(", ") +
              c.newText.slice(at + list.length),
      },
    ];
  });
  const { source, skillSource, preferredSkills = [] } = v.review;
  const [filter, setFilter] = useState("All");
  const optional = new Set(preferredSkills);
  const visible = v.keywords.filter(
    (k) =>
      filter === "All" || optional.has(k.term) === (filter === "Good to have"),
  );
  const quizzes = useQuery({
    queryKey: ["available-assessments", userId],
    queryFn: async () =>
      z
        .array(z.object({ skillId: id }))
        .parse((await api.get("/assessments")).data),
  });
  const available = new Set(quizzes.data?.map((q) => q.skillId));
  const [rejected, setRejected] = useState<number[]>([]);
  const [confirmed, setConfirmed] = useState<number[]>([]);
  const active = changes.filter((c) => !rejected.includes(c.changeId));
  const missing = active.some(
    (c) => c.section.startsWith("PROJECT") && !confirmed.includes(c.changeId),
  );
  const suggested = new Set(active.flatMap((c) => c.keywordsAdded));
  const extra = manual.filter((t) => !suggested.has(t));
  const added = new Set([...suggested, ...extra]);
  const declared = v.keywords
    .filter((k) => k.group === "UNSUPPORTED" && added.has(k.term))
    .map((k) => k.term);
  function toggle(term: string) {
    const remove = added.has(term);
    setExcluded((old) =>
      remove ? [...old, term] : old.filter((t) => t !== term),
    );
    const inSuggestion = v.review.changes.some(
      (c) => !rejected.includes(c.changeId) && c.keywordsAdded.includes(term),
    );
    setManual((old) =>
      remove || inSuggestion ? old.filter((t) => t !== term) : [...old, term],
    );
    if (v.keywords.some((k) => k.group === "UNSUPPORTED" && k.term === term))
      setAttested(false);
    setConfirmed((old) =>
      old.filter(
        (id) =>
          !v.review.changes.some(
            (c) => c.changeId === id && c.keywordsAdded.includes(term),
          ),
      ),
    );
  }
  const pct = v.keywords.length
    ? Math.round(
        (10000 *
          v.keywords.filter((k) => k.group === "PRESENT" || added.has(k.term))
            .length) /
          v.keywords.length,
      ) / 100
    : null;
  const save = useMutation({
    mutationFn: async () =>
      review.parse(
        (
          await api.post(
            base + v.versionId + "/apply",
            {
              selectedSkills: [...added],
              selfDeclared: attested ? declared : [],
              acceptedChangeIds: active.map((c) => c.changeId),
              projectConfirmations: confirmed.filter(
                (id) => !rejected.includes(id),
              ),
            },
            { timeout: 155000 },
          )
        ).data,
      ),
    onSuccess: finish,
  });
  return (
    <>
      <Coverage before={v.coverageBefore} after={pct} />
      <p role="status">
        {source === "GROQ"
          ? "AI suggestion"
          : source === "NO_SUPPORTED_EDITS"
            ? "No evidence-backed additions available."
            : "AI unavailable. Only rule-based technical skills are suggested."}{" "}
        {v.review.trimmed &&
          "Some changes were removed to preserve page count."}
      </p>
      <p>
        Select skills to include in this resume. Click a checked skill to remove
        it.
      </p>
      {skillSource && (
        <>
          <div
            className="priorityFilters"
            role="group"
            aria-label="Filter job skills"
          >
            {["All", "Required", "Good to have"].map((label, i) => (
              <button
                key={label}
                type="button"
                aria-pressed={filter === label}
                onClick={() => setFilter(label)}
              >
                {label} (
                {
                  [
                    v.keywords.length,
                    v.keywords.length - optional.size,
                    optional.size,
                  ][i]
                }
                )
              </button>
            ))}
          </div>
          <small>
            {skillSource === "GROQ"
              ? "Groq + skill catalogue"
              : "Skill catalogue only"}{" "}
            · Coverage includes all job skills.
          </small>
        </>
      )}
      {(["PRESENT", "SUPPORTED", "UNSUPPORTED"] as const).map((g, i) => (
        <div key={g} className="tailorGroup">
          <h3>
            {
              [
                "Already in your resume",
                "Safe to add",
                "Not in your profile yet",
              ][i]
            }
          </h3>
          {visible
            .filter((k) => k.group === g)
            .map((k) => (
              <div key={k.term} className="tailorTerm">
                {g === "PRESENT" ? (
                  <strong>{k.term}</strong>
                ) : (
                  <button
                    type="button"
                    disabled={save.isPending}
                    aria-pressed={added.has(k.term)}
                    onClick={() => toggle(k.term)}
                  >
                    {added.has(k.term) ? (
                      <Check size={14} aria-hidden />
                    ) : (
                      <span aria-hidden>+</span>
                    )}{" "}
                    {k.term}
                  </button>
                )}
                {filter === "All" && optional.has(k.term) && (
                  <small className="bonusLabel">Good to have</small>
                )}
                {g === "SUPPORTED" && (
                  <span>
                    {k.evidence.join(", ").replaceAll("_", " ").toLowerCase()}
                  </span>
                )}
                {g === "UNSUPPORTED" && (
                  <>
                    {k.skillId && available.has(k.skillId) ? (
                      <Link to={"/student/assessments?skillId=" + k.skillId}>
                        Take assessment
                      </Link>
                    ) : (
                      <small>
                        {!k.skillId
                          ? "No assessment yet"
                          : quizzes.isPending
                            ? "Checking assessments…"
                            : quizzes.isError
                              ? "Availability unknown"
                              : "No assessment yet"}
                      </small>
                    )}
                    <LearningPin
                      userId={userId}
                      term={k.term}
                      skillId={
                        k.skillId && available.has(k.skillId) ? k.skillId : null
                      }
                    />
                  </>
                )}
              </div>
            ))}
          {!visible.some((k) => k.group === g) && <p>None</p>}
        </div>
      ))}
      <fieldset disabled={save.isPending}>
        {extra.length > 0 && (
          <section className="tailorChange">
            <h3>Additional skills</h3>
            <p>
              <mark>{extra.join(", ")}</mark>
            </p>
          </section>
        )}
        {declared.length > 0 && (
          <label>
            <input
              type="checkbox"
              checked={attested}
              onChange={(e) => setAttested(e.target.checked)}
            />{" "}
            I confirm I have these skills: {declared.join(", ")}. This only
            updates the tailored resume.
          </label>
        )}
        {changes.map((c) => (
          <section key={c.changeId} className="tailorChange">
            <div className="tailorRow">
              <h3>{labels[c.section]}</h3>
              <div>
                {["Accept", "Reject"].map((s, i) => (
                  <button
                    key={s}
                    aria-pressed={rejected.includes(c.changeId) === !!i}
                    onClick={() =>
                      setRejected((old) => [
                        ...old.filter((id) => id !== c.changeId),
                        ...(i ? [c.changeId] : []),
                      ])
                    }
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="tailorDiff">
              <div>
                <small>Original</small>
                <p>{c.originalText}</p>
              </div>
              <div>
                <small>Tailored</small>
                <p>
                  {rejected.includes(c.changeId) ? (
                    c.originalText
                  ) : (
                    <Highlight item={c} />
                  )}
                </p>
              </div>
            </div>
            {c.section.startsWith("PROJECT") &&
              !rejected.includes(c.changeId) && (
                <label>
                  <input
                    type="checkbox"
                    checked={confirmed.includes(c.changeId)}
                    onChange={(e) =>
                      setConfirmed(
                        e.target.checked
                          ? [...confirmed, c.changeId]
                          : confirmed.filter((id) => id !== c.changeId),
                      )
                    }
                  />{" "}
                  I used {c.keywordsAdded.join(", ")} in this project
                </label>
              )}
          </section>
        ))}
      </fieldset>
      {!added.size && <p>Your new copy will keep the original text.</p>}
      {missing && <p>Confirm each project skill or reject that change.</p>}
      {save.isError && (
        <p role="alert">
          {isAxiosError(save.error) && save.error.response?.status === 422
            ? "Check for an editable Technical Skills section or select fewer skills to preserve the layout."
            : errorText(save.error)}
        </p>
      )}
      <button
        className="primary"
        disabled={
          (declared.length > 0 && !attested) || missing || save.isPending
        }
        onClick={() => save.mutate()}
      >
        {save.isPending ? "Preparing files..." : "Confirm and create resume"}
      </button>
    </>
  );
}
function Downloads({
  version: v,
  userId,
}: {
  version: Version;
  userId: number;
}) {
  const { choices, choose } = useResumeChoice(userId);
  const [url, setUrl] = useState("");
  const load = async (format: string) => {
    const response = await api.get(base + v.versionId + "/download", {
      params: { format },
      responseType: "blob",
      timeout: 30000,
    });
    const header = String(response.headers["content-disposition"] || "");
    const encoded = header.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
    return {
      blob: response.data as Blob,
      name: encoded
        ? decodeURIComponent(encoded)
        : header.match(/filename="([^"]+)"/)?.[1] || "Resume." + format,
    };
  };
  const preview = useQuery({
    queryKey: ["resume-preview", v.versionId],
    queryFn: () => load("pdf"),
    gcTime: 0,
  });
  useEffect(() => {
    if (!preview.data) return;
    const src = URL.createObjectURL(preview.data.blob);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [preview.data]);
  const download = useMutation({
    mutationFn: async (format: string) => {
      const file =
        format === "pdf" && preview.data ? preview.data : await load(format);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file.blob);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    },
  });
  return (
    <div className="tailorReady">
      <h3>Resume ready &middot; Version {v.versionNumber}</h3>
      <label>
        <input
          type="checkbox"
          role="switch"
          checked={
            (choices[v.internshipId] ?? String(v.versionId)) ===
            String(v.versionId)
          }
          onChange={(e) =>
            choose(
              v.internshipId,
              e.target.checked ? String(v.versionId) : "upload",
            )
          }
        />{" "}
        Use this resume when I apply
      </label>
      <Coverage before={v.coverageBefore} after={v.coverageAfter} />
      <div className="tailorRow">
        {["docx", "pdf"].map((f) => (
          <button
            key={f}
            className="primary"
            disabled={download.isPending}
            onClick={() => download.mutate(f)}
          >
            <Download size={16} />
            Download {f.toUpperCase()}
          </button>
        ))}
      </div>
      {download.isError && <p role="alert">Download failed. Try again.</p>}
      {preview.isError ? (
        <Failure
          message="Preview unavailable."
          retry={() => void preview.refetch()}
        />
      ) : url ? (
        <iframe src={url} title="Tailored resume preview" />
      ) : (
        <Skeleton />
      )}
    </div>
  );
}
