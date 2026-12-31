import { useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { z } from "zod";
import { Sparkles } from "lucide-react";
import { api } from "../../api/client";
import { Modal } from "../../components/ui/Kit";
import "./import.css";

const path = "/students/me/resume/import";
const str = z.string();
const preview = z.object({
  revision: str,
  ai: z.boolean(),
  skills: z.array(z.object({ skillId: z.number(), name: str })),
  unlisted: z.array(str),
  draft: z.object({
    institution: str,
    degree: str,
    graduationYear: str,
    projects: z.array(z.object({ title: str, description: str })),
    certifications: z.array(
      z.object({ title: str, issuer: str, issuedOn: str }),
    ),
  }),
});
function message(e: unknown) {
  const status = isAxiosError(e) ? e.response?.status : 0;
  if (status === 409)
    return "Your resume changed. Close this window and refresh your profile.";
  if (status === 422)
    return "Upload a readable DOCX or text-based PDF. Scanned images cannot be read.";
  return "Could not complete the import. Check the fields and try again.";
}
export function ResumeImport({ revision }: { revision: string }) {
  const [open, show] = useState(false);
  const [notice, report] = useState("");
  const cache = useQueryClient();
  const scan = useMutation({
    mutationFn: async (ai: boolean) =>
      preview.parse(
        (
          await api.post(path + "/preview", null, {
            params: { revision, ai },
            timeout: 45000,
          })
        ).data,
      ),
  });
  const save = useMutation({
    mutationFn: async (data: unknown) =>
      z.number().parse((await api.post(path, data)).data),
    onSuccess: async (count) => {
      report(
        count
          ? count + " profile updates saved."
          : "These details are already saved.",
      );
      show(false);
      await Promise.all(
        [
          "student-profile",
          "student-preferences",
          "overview",
          "gap-report",
          "hiring",
          "quiz-catalog",
        ].map((key) => cache.invalidateQueries({ queryKey: [key] })),
      );
    },
  });
  return (
    <>
      <button
        type="button"
        onClick={() => {
          report("");
          scan.reset();
          save.reset();
          show(true);
        }}
      >
        <Sparkles size={16} />
        Import from resume
      </button>
      {notice && <span role="status">{notice}</span>}
      {open &&
        createPortal(
          <Modal
            title="Import from resume"
            onClose={() => {
              if (!save.isPending) show(false);
            }}
          >
            <div className="importFlow">
              {!scan.data ? (
                <>
                  <p>
                    Review suggestions before saving. Existing profile details
                    and assessment scores stay unchanged.
                  </p>
                  <p>
                    Local scan looks for known skills and labelled fields. AI
                    analysis also sends up to 16,000 characters of resume text
                    to Groq. Common contact details are filtered, but personal
                    information may remain.
                  </p>
                  <div className="importButtons">
                    <button
                      type="button"
                      disabled={scan.isPending}
                      onClick={() => scan.mutate(false)}
                    >
                      Scan locally
                    </button>
                    <button
                      className="primary"
                      type="button"
                      disabled={scan.isPending}
                      onClick={() => scan.mutate(true)}
                    >
                      Analyse with Groq
                    </button>
                  </div>
                  {scan.isPending && <p role="status">Reading your resume…</p>}
                  {scan.isError && <p role="alert">{message(scan.error)}</p>}
                </>
              ) : (
                <Review
                  data={scan.data}
                  fallback={!!scan.variables && !scan.data.ai}
                  busy={save.isPending}
                  submit={(value) => save.mutate(value)}
                  back={() => {
                    scan.reset();
                    save.reset();
                  }}
                />
              )}
              {save.isError && <p role="alert">{message(save.error)}</p>}
            </div>
          </Modal>,
          document.body,
        )}
    </>
  );
}
function Review({
  data,
  fallback,
  busy,
  submit,
  back,
}: {
  data: z.infer<typeof preview>;
  fallback: boolean;
  busy: boolean;
  submit: (value: unknown) => void;
  back: () => void;
}) {
  const { draft, skills, unlisted } = data;
  const [selected, set] = useState<string[]>([]);
  const check = (key: string, label: string) => (
    <label className="importCheck">
      <input
        type="checkbox"
        checked={selected.includes(key)}
        onChange={(e) =>
          set(
            e.target.checked
              ? [...selected, key]
              : selected.filter((x) => x !== key),
          )
        }
      />
      {label}
    </label>
  );
  const education = [
    ["institution", "Institution"],
    ["degree", "Degree"],
    ["graduationYear", "Graduation year"],
  ] as const;
  const any =
    education.some(([k]) => draft[k]) ||
    skills.length ||
    draft.projects.length ||
    draft.certifications.length;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const values = new FormData(e.currentTarget);
        const value = (k: string) => String(values.get(k) ?? "").trim();
        submit({
          revision: data.revision,
          institution: value("institution"),
          degree: value("degree"),
          graduationYear: Number(value("graduationYear")) || null,
          skills: skills
            .filter((s) => selected.includes("s" + s.skillId))
            .map((s) => ({
              skillId: s.skillId,
              level: Number(value("s" + s.skillId)),
            })),
          projects: draft.projects.flatMap((_, i) =>
            selected.includes("p" + i)
              ? [
                  {
                    title: value("p" + i),
                    description: value("desc" + i),
                    link: "",
                  },
                ]
              : [],
          ),
          certifications: draft.certifications.flatMap((_, i) =>
            selected.includes("c" + i)
              ? [
                  {
                    title: value("c" + i),
                    issuer: value("issuer" + i),
                    issuedOn: value("date" + i),
                    link: "",
                  },
                ]
              : [],
          ),
        });
      }}
    >
      <p role="status">
        {fallback
          ? "Groq unavailable. Showing local scan results."
          : data.ai
            ? "AI suggestions and local skill matches."
            : "Local scan results."}{" "}
        {any
          ? "Select the details to save. You can correct them first."
          : "No new details detected."}
      </p>
      <fieldset disabled={busy}>
        {education.some(([k]) => draft[k]) && <h3>Education</h3>}
        {education.map(
          ([key, label]) =>
            draft[key] && (
              <div className="importItem" key={key}>
                {check(key, label)}
                <input
                  required
                  pattern=".*\S.*"
                  disabled={!selected.includes(key)}
                  type={key === "graduationYear" ? "number" : "text"}
                  min={1950}
                  max={2150}
                  maxLength={key === "degree" ? 100 : 150}
                  aria-label={label + " value"}
                  name={key}
                  defaultValue={draft[key]}
                />
              </div>
            ),
        )}
        {!!skills.length && (
          <>
            <h3>Technical skills</h3>
            <p>
              Choose your level from 1 to 5. These skills will be self-declared.
            </p>
          </>
        )}
        {skills.map((s) => (
          <div className="importItem" key={s.skillId}>
            {check("s" + s.skillId, s.name)}
            <select
              aria-label={s.name + " level"}
              required
              disabled={!selected.includes("s" + s.skillId)}
              name={"s" + s.skillId}
              defaultValue=""
            >
              <option value="">Choose level</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </div>
        ))}
        {!!unlisted.length && (
          <p>
            Outside the skill catalogue, for reference only —{" "}
            {unlisted.join(", ")}
          </p>
        )}
        {!!draft.projects.length && <h3>Projects</h3>}
        {draft.projects.map((p, i) => (
          <div key={i} className="importBlock">
            {check("p" + i, p.title)}
            <fieldset disabled={!selected.includes("p" + i)}>
              <label>
                Project title
                <input
                  required
                  pattern=".*\S.*"
                  name={"p" + i}
                  maxLength={150}
                  defaultValue={p.title}
                />
              </label>
              <label>
                Description
                <textarea
                  name={"desc" + i}
                  maxLength={2000}
                  defaultValue={p.description}
                />
              </label>
            </fieldset>
          </div>
        ))}
        {!!draft.certifications.length && <h3>Certifications</h3>}
        {draft.certifications.map((c, i) => (
          <div key={i} className="importBlock">
            {check("c" + i, c.title)}
            <fieldset disabled={!selected.includes("c" + i)}>
              <label>
                Certificate title
                <input
                  required
                  pattern=".*\S.*"
                  name={"c" + i}
                  maxLength={150}
                  defaultValue={c.title}
                />
              </label>
              <label>
                Issuer
                <input
                  name={"issuer" + i}
                  required
                  pattern=".*\S.*"
                  maxLength={150}
                  defaultValue={c.issuer}
                />
              </label>
              <label>
                Issue date
                <input
                  name={"date" + i}
                  type="date"
                  required
                  defaultValue={
                    /^\d{4}-\d{2}-\d{2}$/.test(c.issuedOn) ? c.issuedOn : ""
                  }
                />
              </label>
              {c.issuedOn && <small>Resume date: {c.issuedOn}</small>}
            </fieldset>
          </div>
        ))}
      </fieldset>
      <div className="importButtons">
        <button type="button" disabled={busy} onClick={back}>
          Back
        </button>
        <button
          className="primary"
          type="submit"
          disabled={!selected.length || busy}
        >
          {busy ? "Saving…" : "Save selected (" + selected.length + ")"}
        </button>
      </div>
    </form>
  );
}
