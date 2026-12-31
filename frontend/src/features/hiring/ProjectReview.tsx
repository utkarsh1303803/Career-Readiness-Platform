import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { Entry } from "./shared";

export default function ProjectReview({ entry }: { entry: Entry }) {
  const cache = useQueryClient();
  const check = useMutation({
    mutationFn: () =>
      api.post("/company/applications/" + entry.id + "/evaluate", null, {
        timeout: 58000,
      }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["hiring"] }),
  });
  const result = entry.evaluation;
  return (
    <section
      className="evidenceReview projectEvaluation"
      aria-label="Project evaluation"
    >
      <div className="spread">
        <h3>Project evaluation {result && <span>{result.total}/100</span>}</h3>
        <button
          className="primary"
          type="button"
          disabled={check.isPending}
          onClick={() => check.mutate()}
        >
          {check.isPending
            ? "Checking projects…"
            : result
              ? "Re-evaluate projects"
              : "Evaluate projects"}
        </button>
      </div>
      <p>
        Checks up to 12 projects and 3 public GitHub links. Groq receives
        filtered project excerpts, job skills and repository indicators. Source
        code stays local.
      </p>
      {check.isError && (
        <p role="alert">
          Evaluation failed. Refresh the application and retry.
        </p>
      )}
      {check.isPending && (
        <p role="status">
          Reading project evidence and checking repository files…
        </p>
      )}
      {result && (
        <>
          <small>
            {result.ai ? "Groq review · " : "Local review · "}
            {new Date(result.at).toLocaleString("en-IN")} · Scores use fixed
            rules.
          </small>
          {result.factors.map((f) => (
            <div className="factorLine" key={f.name}>
              <strong>{f.name}</strong>
              <progress
                aria-label={f.name + " review points"}
                max={f.max}
                value={f.points}
              />
              <b>
                {f.points} / {f.max}
              </b>
              <small>{f.matches.join(", ") || "No matching evidence"}</small>
            </div>
          ))}
          <details>
            <summary>How points are calculated</summary>
            <p>
              Technical quality uses five indicators worth 5 points each across
              the portfolio. Implementation, architecture, data management,
              testing and deployment count once each. Relevance uses weighted
              job skills found in projects with implementation signals. GitHub
              awards 5 each for a source sample, test files and build
              configuration. Assessment, resume and certificate points use the
              original evidence with revised weights. Unavailable evidence earns
              zero.
            </p>
          </details>
          {!!result.missing.length && (
            <p>
              <b>Job skills without project evidence</b> ·{" "}
              {result.missing.join(", ")}
            </p>
          )}
          {!result.projects.length && (
            <p>
              No named projects found. Check the submitted document manually.
            </p>
          )}
          {result.projects.map((p, i) => (
            <article className="projectFinding" key={i}>
              <strong>{p.title}</strong>
              <p>
                Job skills · {p.skills.join(", ") || "No supported matches"}
              </p>
              <p>
                Technical indicators · {p.signals.join(", ") || "None detected"}
              </p>
              <p>
                {p.repository}
                {p.repositorySignals.length
                  ? " · " + p.repositorySignals.join(", ")
                  : ""}
              </p>
              {p.excerpt && <blockquote>“{p.excerpt}”</blockquote>}
              {p.focus && (
                <small>
                  AI suggestion · Ask for a walkthrough of {p.focus}.
                </small>
              )}
            </article>
          ))}
          <p>
            Review the actual work. Repository contents and project descriptions
            cannot establish authorship or prove proficiency.
          </p>
        </>
      )}
    </section>
  );
}
