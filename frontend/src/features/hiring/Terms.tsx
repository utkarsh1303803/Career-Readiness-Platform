import type { UseFormRegister } from "react-hook-form";
import type { Draft } from "./shared";
const fields = [
  ["monthlyStipend", "Monthly stipend (INR)", 0, 10000000, 1],
  ["durationMonths", "Duration (months)", 1, 60, 1],
  ["vacancies", "Vacancies", 1, 100000, 1],
  ["minCgpa", "Minimum CGPA / 10", 0, 10, 0.01],
  ["minTenth", "Minimum Class 10 (%)", 0, 100, 0.01],
  ["minTwelfth", "Minimum Class 12 (%)", 0, 100, 0.01],
  ["maxBacklogs", "Maximum active backlogs", 0, 100, 1],
  ["graduationYear", "Graduation year", 1950, 2150, 1],
] as const;
export type Terms = Partial<Record<(typeof fields)[number][0], number>> & {
  branches?: string;
};
export function TermFields({ register }: { register: UseFormRegister<Draft> }) {
  const controls = fields.map(([key, label, min, max, step]) => (
    <label key={key}>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        {...register(`terms.${key}`, {
          setValueAs: (v) => (v === "" || v == null ? undefined : Number(v)),
        })}
      />
    </label>
  ));
  return (
    <>
      <h3>Internship details</h3>
      <p>
        Optional. Enter 0 for unpaid or leave the stipend blank if undecided.
      </p>
      <div className="filters">{controls.slice(0, 3)}</div>
      <h3>Academic eligibility</h3>
      <p>
        Leave a field blank for no restriction. Students must meet all specified
        criteria to apply.
      </p>
      <div className="filters">{controls.slice(3, 6)}</div>
      <div className="filters">{controls.slice(6)}</div>
      <label>
        Eligible branches
        <input
          placeholder="CSE, Computer Science, IT"
          maxLength={500}
          {...register("terms.branches")}
          onInput={(e) => {
            const v = e.currentTarget.value;
            e.currentTarget.setCustomValidity(
              v.trim() &&
                v.split(",").some((s) => !s.trim() || s.trim().length > 100)
                ? "Enter branch names separated by commas, up to 100 characters each."
                : "",
            );
          }}
        />
      </label>
      <p>
        Include alternate spellings separated by commas. Branch names must match
        the student's department, ignoring case.
      </p>
    </>
  );
}
export function termLines(t?: Terms) {
  const offer: string[] = [],
    rules: string[] = [];
  if (t?.monthlyStipend != null)
    offer.push(
      t.monthlyStipend === 0
        ? "Unpaid"
        : "INR " + t.monthlyStipend.toLocaleString("en-IN") + " / month",
    );
  if (t?.durationMonths)
    offer.push(
      t.durationMonths + (t.durationMonths === 1 ? " month" : " months"),
    );
  if (t?.vacancies)
    offer.push(t.vacancies + (t.vacancies === 1 ? " vacancy" : " vacancies"));
  if (t?.minCgpa != null) rules.push("Min CGPA " + t.minCgpa + "/10");
  if (t?.minTenth != null) rules.push("Class 10 min " + t.minTenth + "%");
  if (t?.minTwelfth != null) rules.push("Class 12 min " + t.minTwelfth + "%");
  if (t?.maxBacklogs != null)
    rules.push("Max active backlogs " + t.maxBacklogs);
  if (t?.graduationYear) rules.push("Class of " + t.graduationYear);
  if (t?.branches?.trim()) rules.push("Branches: " + t.branches);
  return { offer, rules };
}
export function TermSummary({ terms }: { terms?: Terms }) {
  const { offer, rules } = termLines(terms);
  return (
    <>
      {offer.length > 0 && (
        <p>
          <b>Internship details</b> &middot; {offer.join(" / ")}
        </p>
      )}
      <p>
        <b>Academic eligibility</b> &middot;{" "}
        {rules.join(" / ") || "No academic restrictions"}
      </p>
    </>
  );
}
