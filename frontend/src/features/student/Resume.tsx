import { useState } from "react";
import { Printer, FileText } from "lucide-react";
export type ResumeData = {
  name: string;
  email: string;
  headline?: string;
  bio?: string;
  degree?: string;
  institution?: string;
  year?: number;
  graduationYear?: number;
  department?: string;
  careerGoal?: string;
  workMode?: string;
  skills: {
    name: string;
    level: number;
    evidenceType: string;
    declaredLevel?: number;
  }[];
  projects: { title: string; description?: string; link?: string }[];
  certifications: {
    title: string;
    issuer: string;
    issuedOn: string;
    link?: string;
  }[];
};
export function education(p: Partial<ResumeData>) {
  return [
    p.degree,
    p.department,
    p.institution,
    p.year && "Year " + p.year,
    p.graduationYear && "Class of " + p.graduationYear,
  ]
    .filter(Boolean)
    .join(" / ");
}
function Reference({ url }: { url?: string }) {
  return url && /^https?:\/\//.test(url) ? (
    <a href={url} target="_blank" rel="noreferrer">
      {url}
    </a>
  ) : null;
}
export function Resume({ data: p, roll }: { data: ResumeData; roll?: string }) {
  const [include, set] = useState(false);
  return (
    <div className="resumeBox">
      <div className="resumeTools">
        <button type="button" onClick={() => window.print()}>
          <Printer size={17} />
          Print / Save PDF
        </button>
        {roll && (
          <label>
            <input
              type="checkbox"
              checked={include}
              onChange={(e) => set(e.target.checked)}
            />{" "}
            Add roll number to my printout only
          </label>
        )}
      </div>
      <div className="cvPaper">
        <h2>{p.name}</h2>
        {p.headline && <b>{p.headline}</b>}
        <p>{p.email}</p>
        {p.careerGoal && <p>Target role &middot; {p.careerGoal}</p>}
        {p.workMode && (
          <p>Preferred work mode &middot; {p.workMode.toLowerCase()}</p>
        )}
        {p.bio && <p className="whitespace-pre-line">{p.bio}</p>}
        {education(p) && (
          <>
            <h3>Education</h3>
            <p>{education(p)}</p>
          </>
        )}
        {include && roll && <p>Roll number &middot; {roll}</p>}
        {!!p.skills.length && (
          <>
            <h3>Technical skills</h3>
            {p.skills.map((s) => (
              <p key={s.name}>
                <b>{s.name}</b> &middot; {s.level}/5{" "}
                {s.evidenceType.replaceAll("_", " ").toLowerCase()}
                {s.evidenceType === "ASSESSED" && s.declaredLevel
                  ? " (self-declared " + s.declaredLevel + "/5)"
                  : ""}
              </p>
            ))}
          </>
        )}
        {!!p.projects.length && (
          <>
            <h3>Projects</h3>
            {p.projects.map((r, i) => (
              <div key={i}>
                <b>{r.title}</b>
                <p>{r.description}</p>
                <Reference url={r.link} />
              </div>
            ))}
          </>
        )}
        {!!p.certifications.length && (
          <>
            <h3>Certifications</h3>
            {p.certifications.map((r, i) => (
              <div key={i}>
                <b>{r.title}</b>
                <p>
                  {r.issuer} / {r.issuedOn}
                </p>
                <Reference url={r.link} />
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
import UploadResume from "./UploadResume";
export function ResumeSection({
  data,
  roll,
}: {
  data: ResumeData;
  roll?: string;
}) {
  const [visible, set] = useState(() => window.location.hash === "#resume");
  return (
    <section id="resume">
      <div className="flex justify-between flex-wrap items-center gap-3">
        <h2>Resume</h2>
        <button aria-expanded={visible} onClick={() => set(!visible)}>
          <FileText size={17} />
          {visible ? "Hide preview" : "Preview resume"}
        </button>
      </div>
      <UploadResume />
      <h3>Profile resume</h3>
      <p className="mt-3">
        Generated from your saved profile. Choose whether to attach a copy when
        you apply. Earlier applications keep their original copy.
      </p>
      {visible && <Resume data={data} roll={roll} />}
    </section>
  );
}
