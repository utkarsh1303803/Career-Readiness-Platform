import { useRef, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { api } from "../../api/client";
import { ResumePreview } from "../student/UploadResume";
import { Resume } from "../student/Resume";
import { type Entry, type Job, display, date, useHiringAction } from "./shared";

function Comparison({ people, job }: { people: Entry[]; job: Job }) {
  const details = useQueries({
    queries: people.map((a) => ({
      queryKey: ["hiring", "review", a.id],
      refetchInterval: 10000,
      queryFn: async () =>
        (await api.get<Entry>("/company/applications/" + a.id)).data,
    })),
  });
  return (
    <div
      className="comparison"
      role="region"
      aria-label="Candidate comparison"
      tabIndex={0}
    >
      <table>
        <caption>Candidate comparison</caption>
        <thead>
          <tr>
            <th scope="col">{job.title}</th>
            {people.map((a) => (
              <th key={a.id} scope="col">
                {a.studentName}
                <p>
                  #{a.id} &middot; {display(a.status)}
                </p>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Match at submission</th>
            {people.map((a) => (
              <td key={a.id}>
                <b>{a.match?.score}%</b>
                <p>Applied {date(a.appliedOn)}</p>
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Project evaluation</th>
            {people.map((a) => (
              <td key={a.id}>
                {a.evaluation ? a.evaluation.total + "/100" : "Not evaluated"}
              </td>
            ))}
          </tr>
          {people
            .find((a) => a.evaluation)
            ?.evaluation?.factors.map((f, i) => (
              <tr key={"review" + i}>
                <th scope="row">
                  {f.name} / {f.max}
                </th>
                {people.map((a) => (
                  <td key={a.id}>{a.evaluation?.factors[i]?.points ?? "—"}</td>
                ))}
              </tr>
            ))}
          <tr>
            <th scope="row">Evidence score</th>
            {people.map((a) => (
              <td key={a.id}>
                <strong>
                  {a.evidence ? a.evidence.total + "/100" : "Unavailable"}
                </strong>
                {a.evidence?.legacy && <p>Retrospective</p>}
              </td>
            ))}
          </tr>
          {people
            .find((a) => a.evidence)
            ?.evidence?.factors.map((f) => (
              <tr key={f.name}>
                <th scope="row">
                  {f.name} / {f.max}
                </th>
                {people.map((a) => {
                  const item = a.evidence?.factors.find(
                    (i) => i.name === f.name,
                  );
                  return (
                    <td key={a.id}>
                      <b>{item?.points ?? "—"}</b>
                      <p>
                        {item?.matches.join(", ") || "No matching evidence"}
                      </p>
                    </td>
                  );
                })}
              </tr>
            ))}
          {job.requirements.map((r) => (
            <tr key={r.skillId}>
              <th scope="row">
                {r.skill}
                <p>
                  {display(r.requirementType)} &middot; {r.minLevel}/5
                </p>
              </th>
              {people.map((a) => {
                const item = a.match?.items.find(
                  (i) => i.skillId === r.skillId,
                );
                return (
                  <td key={a.id}>
                    {item?.studentLevel != null ? (
                      <>
                        <b>{item.studentLevel}/5</b> &middot;{" "}
                        {display(item.status)}
                        <p>{display(item.evidenceType)}</p>
                      </>
                    ) : (
                      "Missing"
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr>
            <th scope="row">Projects</th>
            {details.map(({ data: a, isError }, i) => (
              <td key={people[i].id}>
                {isError ? (
                  "Unavailable"
                ) : !a ? (
                  "Loading..."
                ) : !a.match ? (
                  "Withdrawn"
                ) : !a.projects.length ? (
                  "None listed"
                ) : (
                  <>
                    <p>{a.resume ? "At submission" : "Current profile"}</p>
                    {a.projects.map((p, n) => (
                      <div key={n}>
                        {/^https?:\/\//i.test(p.link || "") ? (
                          <a href={p.link} target="_blank" rel="noreferrer">
                            {p.title}
                          </a>
                        ) : (
                          p.title
                        )}
                      </div>
                    ))}
                  </>
                )}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Submitted resume</th>
            {details.map(({ data: a, isError }, i) => (
              <td key={people[i].id}>
                {isError ? (
                  "Unavailable"
                ) : !a ? (
                  "Loading..."
                ) : !a.match ? (
                  "Withdrawn"
                ) : a.uploadedResumeName ? (
                  <ResumePreview
                    name={a.uploadedResumeName}
                    source={"/company/applications/" + a.id + "/resume"}
                  />
                ) : a.resume ? (
                  <details>
                    <summary>Profile resume</summary>
                    <Resume data={a.resume} />
                  </details>
                ) : (
                  "Not attached"
                )}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default function CandidateActions({
  job,
  shown,
  ids,
  change,
}: {
  job: Job;
  shown: Entry[];
  ids: number[];
  change: (ids: number[]) => void;
}) {
  const [compare, setCompare] = useState(false);
  const [message, announce] = useState("");
  const [batch, setBatch] = useState<Entry[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const { run, busy, error } = useHiringAction();
  const selected = shown.filter(
    (a) =>
      ids.includes(a.id) &&
      a.match &&
      ["APPLIED", "SHORTLISTED"].includes(a.status),
  );
  const pending = shown.filter((a) => a.status === "APPLIED");
  const count = selected.length;
  const canCompare = count >= 2 && count <= 4;
  const canShortlist =
    count > 0 && selected.every((a) => a.status === "APPLIED");
  const stale = batch.some((a) => !pending.some((p) => p.id === a.id));
  return (
    <>
      <div className="batchTools">
        <div className="spread">
          <b>{count} selected</b>
          <button
            disabled={!pending.length || pending.length > 50}
            onClick={() => change(pending.map((a) => a.id))}
          >
            Select visible pending ({pending.length})
          </button>
          <button
            disabled={!ids.length}
            onClick={() => {
              change([]);
              setCompare(false);
            }}
          >
            Clear selection
          </button>
          <button
            disabled={!canCompare}
            aria-expanded={compare && canCompare}
            onClick={() => setCompare(!compare)}
          >
            {compare && canCompare ? "Hide comparison" : "Compare candidates"}
          </button>
          <button
            className="primary"
            disabled={!canShortlist || busy}
            onClick={() => {
              setBatch(selected);
              announce("");
              dialog.current?.showModal();
            }}
          >
            Shortlist selected
          </button>
        </div>
        <p>
          Compare 2 to 4 candidates or shortlist up to 50 pending applications.
          Only visible selections are included.
        </p>
        {pending.length > 50 && (
          <p>
            Use filters to narrow the list or select candidates individually.
          </p>
        )}
        {message && <p role="status">{message}</p>}
      </div>
      {compare && canCompare && <Comparison people={selected} job={job} />}
      <dialog
        ref={dialog}
        className="confirmBatch"
        aria-label="Confirm shortlist"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => setBatch([])}
      >
        <form
          key={batch.map((a) => a.id).join(",")}
          onSubmit={(e) => {
            e.preventDefault();
            if (stale || busy) return;
            const note = String(
              new FormData(e.currentTarget).get("note") || "",
            ).trim();
            run(
              () =>
                api.patch("/company/internships/" + job.id + "/shortlist", {
                  applicationIds: batch.map((a) => a.id),
                  note,
                }),
              () => {
                announce(
                  "Shortlisted " + batch.length + " for " + job.title + ".",
                );
                change([]);
                setCompare(false);
                dialog.current?.close();
              },
            );
          }}
        >
          <h2>Confirm shortlist</h2>
          <p>
            {job.title} &middot; {batch.length} selected
          </p>
          <ul>
            {batch.map((a) => (
              <li key={a.id}>
                {a.studentName} &middot; #{a.id}
              </li>
            ))}
          </ul>
          <label>
            Shared feedback (optional)
            <textarea name="note" maxLength={1000} rows={3} disabled={busy} />
          </label>
          <p>
            Each selected student will see their new status and this feedback.
          </p>
          {stale && !busy ? (
            <em role="alert">
              Selection changed. Cancel and review the updated list.
            </em>
          ) : (
            error && <em role="alert">{error}</em>
          )}
          <div className="spread">
            <button
              type="button"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button className="primary" disabled={busy || stale}>
              Confirm shortlist
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
