import { useState } from "react";
import { Pencil, UserRound, GraduationCap, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { education, type ResumeData } from "./Resume";

export type Basics = Pick<
  ResumeData,
  | "headline"
  | "bio"
  | "institution"
  | "degree"
  | "department"
  | "year"
  | "graduationYear"
  | "careerGoal"
  | "workMode"
> & {
  rollNo?: string;
  targetRoleId?: number;
  cgpa?: number;
  tenthPercent?: number;
  twelfthPercent?: number;
  backlogs?: number;
};
type Role = { id: number; name: string };
export const panels = [
  { key: "personal", name: "Personal Information", Icon: UserRound },
  { key: "education", name: "Education Details", Icon: GraduationCap },
  { key: "preferences", name: "Career Preferences", Icon: Compass },
];
export default function ProfileCards({
  p,
  identity,
  roles,
  save,
  busy,
  locked,
  notice,
}: {
  p: Basics;
  identity: ResumeData;
  roles: Role[];
  save: (next: Basics) => Promise<unknown>;
  busy: boolean;
  locked: boolean;
  notice: string;
}) {
  const [active, edit] = useState("");
  return (
    <>
      {panels.map(({ key, name, Icon }) => {
        const personal = key === "personal",
          academic = key === "education";
        return (
          <section id={key} key={key}>
            <div className="cardHeading">
              <h2>
                <Icon size={21} />
                {name}
              </h2>
              {!active && !locked && (
                <button
                  disabled={busy}
                  aria-label={"Edit " + name}
                  onClick={() => edit(key)}
                >
                  <Pencil size={16} />
                  Edit
                </button>
              )}
            </div>
            {active === key ? (
              <form
                className="edit"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const str = (k: string) => String(f.get(k) ?? "").trim();
                  const num = (k: string) =>
                    str(k) === "" ? undefined : Number(str(k));
                  const updated = personal
                    ? { headline: str("headline"), bio: str("bio") }
                    : academic
                      ? {
                          degree: str("degree"),
                          institution: str("institution"),
                          year: num("year"),
                          graduationYear: num("graduationYear"),
                          department: str("department"),
                          rollNo: str("rollNo"),
                          cgpa: num("cgpa"),
                          tenthPercent: num("tenthPercent"),
                          twelfthPercent: num("twelfthPercent"),
                          backlogs: num("backlogs"),
                        }
                      : {
                          targetRoleId: num("targetRoleId"),
                          careerGoal: roles.find(
                            (r) => r.id === num("targetRoleId"),
                          )?.name,
                          workMode: str("workMode") || undefined,
                        };
                  try {
                    await save({ ...p, ...updated });
                    edit("");
                  } catch {
                    /* The mutation renders its error below. */
                  }
                }}
              >
                <fieldset disabled={busy}>
                  {personal ? (
                    <>
                      <p>
                        {identity.name} / {identity.email}
                      </p>
                      <label>
                        Headline
                        <input
                          name="headline"
                          defaultValue={p.headline ?? ""}
                          maxLength={150}
                          placeholder="Backend developer"
                        />
                      </label>
                      <label>
                        About me
                        <textarea
                          name="bio"
                          defaultValue={p.bio ?? ""}
                          rows={4}
                          maxLength={2000}
                          placeholder="What have you built and what are you interested in?"
                        />
                      </label>
                    </>
                  ) : academic ? (
                    <>
                      <div className="grid sm:grid-cols-2 gap-x-4">
                        <label>
                          College or university
                          <input
                            name="institution"
                            defaultValue={p.institution ?? ""}
                            maxLength={150}
                          />
                        </label>
                        <label>
                          Degree
                          <input
                            name="degree"
                            defaultValue={p.degree ?? ""}
                            maxLength={100}
                            placeholder="B.Tech"
                          />
                        </label>
                        <label>
                          Department
                          <input
                            name="department"
                            defaultValue={p.department ?? ""}
                            maxLength={100}
                          />
                        </label>
                        <label>
                          Study year
                          <input
                            name="year"
                            type="number"
                            min={1}
                            max={8}
                            defaultValue={p.year ?? ""}
                          />
                        </label>
                        <label>
                          Graduation year
                          <input
                            name="graduationYear"
                            type="number"
                            min={1950}
                            max={2150}
                            defaultValue={p.graduationYear ?? ""}
                          />
                        </label>
                        <label>
                          CGPA / 10
                          <input
                            name="cgpa"
                            type="number"
                            min={0}
                            max={10}
                            step="0.01"
                            defaultValue={p.cgpa ?? ""}
                          />
                        </label>
                        <label>
                          Class 10 (%)
                          <input
                            name="tenthPercent"
                            type="number"
                            min={0}
                            max={100}
                            step="0.01"
                            defaultValue={p.tenthPercent ?? ""}
                          />
                        </label>
                        <label>
                          Class 12 (%)
                          <input
                            name="twelfthPercent"
                            type="number"
                            min={0}
                            max={100}
                            step="0.01"
                            defaultValue={p.twelfthPercent ?? ""}
                          />
                        </label>
                        <label>
                          Active backlogs
                          <input
                            name="backlogs"
                            type="number"
                            min={0}
                            max={100}
                            defaultValue={p.backlogs ?? ""}
                          />
                        </label>
                        <label>
                          Roll number (private)
                          <input
                            name="rollNo"
                            maxLength={50}
                            defaultValue={p.rollNo ?? ""}
                          />
                        </label>
                      </div>
                      <p>
                        Education appears on your resume. Your roll number is
                        excluded from applications. College access is managed
                        through the official roster.
                      </p>
                    </>
                  ) : (
                    <>
                      <label>
                        Target role
                        <select
                          name="targetRoleId"
                          required
                          defaultValue={p.targetRoleId ?? ""}
                        >
                          <option disabled value="">
                            Choose a role
                          </option>
                          {roles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Preferred work mode
                        <select name="workMode" defaultValue={p.workMode ?? ""}>
                          <option value="">Any mode</option>
                          <option value="REMOTE">Remote</option>
                          <option value="HYBRID">Hybrid</option>
                          <option value="ONSITE">On site</option>
                        </select>
                      </label>
                      <p>
                        Your target sets readiness, gap analysis and the
                        learning plan. Work mode sets the initial internship
                        filter. You can still browse all openings.
                      </p>
                    </>
                  )}
                  {notice && notice !== "Saved" && (
                    <em role="alert">{notice}</em>
                  )}
                  <div className="flex gap-5 mt-5">
                    <button className="primary">Save</button>
                    <button type="button" onClick={() => edit("")}>
                      Cancel
                    </button>
                  </div>
                </fieldset>
              </form>
            ) : (
              <div className="mt-4">
                {personal ? (
                  <>
                    <h3>{identity.name}</h3>
                    <p>{identity.email}</p>
                    <b>{p.headline}</b>
                    <p className="whitespace-pre-line">
                      {p.bio || "Add a short introduction for your resume."}
                    </p>
                  </>
                ) : academic ? (
                  <>
                    <p>
                      {education(p) || "Add your education to your resume."}
                    </p>
                    <p>
                      {[
                        p.cgpa != null && "CGPA " + p.cgpa + "/10",
                        p.tenthPercent != null &&
                          "Class 10 " + p.tenthPercent + "%",
                        p.twelfthPercent != null &&
                          "Class 12 " + p.twelfthPercent + "%",
                        p.backlogs != null && "Active backlogs " + p.backlogs,
                      ]
                        .filter(Boolean)
                        .join(" / ")}
                    </p>
                    <p>
                      Marks and active backlogs are used to check internship
                      eligibility.
                    </p>
                    {p.rollNo && <p>Private roll number &middot; {p.rollNo}</p>}
                  </>
                ) : (
                  <>
                    <h3>{p.careerGoal || "Choose your target role"}</h3>
                    <p>
                      {p.workMode ? p.workMode.toLowerCase() : "Any work mode"}
                    </p>
                    {!p.targetRoleId && p.careerGoal && (
                      <p>
                        Choose a catalog role to connect your previous goal to
                        your plan.
                      </p>
                    )}
                    <div className="flex gap-4 flex-wrap mt-3">
                      <Link to="/student/gap-report">Skill gaps</Link>
                      <Link to="/student/gap-report?view=plan">
                        Learning plan
                      </Link>
                      <Link to="/student/internships">Internships</Link>
                    </div>
                  </>
                )}
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
