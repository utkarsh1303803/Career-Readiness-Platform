import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import type { Job } from "./shared";
import "./company.css";
const web = z.url({ protocol: /^https?$/ });
import { useForm } from "react-hook-form";
import { Building2, MapPin, Users, ExternalLink, Mail } from "lucide-react";
import { api } from "../../api/client";
import { type Company, useHiringAction } from "./shared";

export function CompanyInfo({ company: c }: { company: Company }) {
  return (
    <div className="companyInfo">
      <div className="flex items-center gap-3">
        <Building2 size={25} />
        <div>
          <h3>{c.name || "Company name"}</h3>
          <p>{c.domain || "Industry"}</p>
        </div>
      </div>
      <div className="companyFacts">
        {c.headquarters && (
          <span>
            <MapPin size={16} />
            HQ in {c.headquarters}
          </span>
        )}
        {c.companySize && (
          <span>
            <Users size={16} />
            {c.companySize} employees
          </span>
        )}
      </div>
      <p className="whitespace-pre-line">
        {c.description || "Your company description will appear here."}
      </p>
      <div className="companyFacts">
        {[
          ["Company website", c.website],
          ["Careers page", c.careersUrl],
        ].map(
          ([title, url]) =>
            url &&
            /^https?:\/\//i.test(url) && (
              <a key={title} href={url} target="_blank" rel="noreferrer">
                {title}
                <ExternalLink size={15} />
              </a>
            ),
        )}
        {c.hiringEmail && (
          <a
            href={
              "mailto:" + encodeURIComponent(c.hiringEmail).replace("%40", "@")
            }
          >
            <Mail size={16} />
            {c.hiringEmail}
          </a>
        )}
      </div>
    </div>
  );
}

export default function CompanyForm({
  company,
  done,
  jobs,
  onSaved,
}: {
  company: Company;
  done: () => void;
  jobs: Job[];
  onSaved: () => void;
}) {
  const { run, busy, error } = useHiringAction();
  const {
    register,
    watch,
    handleSubmit,
    formState: { isDirty, touchedFields },
  } = useForm<Company>({
    defaultValues: company,
  });
  const values = watch();
  const [logo, setLogo] = useState("");
  const [social, setSocial] = useState("");
  const [warning, warn] = useState("");
  function preview(file?: File) {
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 2097152
    ) {
      warn("Choose a PNG, JPEG or WebP up to 2 MB.");
      return;
    }
    warn("");
    setLogo(URL.createObjectURL(file));
  }
  useEffect(
    () => () => {
      if (logo) URL.revokeObjectURL(logo);
    },
    [logo],
  );
  useEffect(() => {
    if (!isDirty) return;
    function leave(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    function guard(e: MouseEvent) {
      if (
        e.target instanceof Element &&
        e.target.closest("a[href],.hireTabs button,form button[type=button]") &&
        !confirm("Discard unsaved company changes?")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", leave);
    document.addEventListener("click", guard, true);
    return () => {
      window.removeEventListener("beforeunload", leave);
      document.removeEventListener("click", guard, true);
    };
  }, [isDirty]);
  const fields = [
    "name",
    "domain",
    "description",
    "headquarters",
    "companySize",
    "website",
    "careersUrl",
    "hiringEmail",
  ] as const;
  const complete = Math.round(
    (100 * fields.filter((k) => values[k]?.trim()).length) / fields.length,
  );
  const errors = {
    name: !values.name?.trim() && "Enter a company name.",
    domain: !values.domain?.trim() && "Choose or enter an industry.",
    description:
      !values.description?.trim() && "Tell students about your company.",
    website:
      values.website &&
      !web.safeParse(values.website).success &&
      "Enter a full http or https website URL.",
    careersUrl:
      values.careersUrl &&
      !web.safeParse(values.careersUrl).success &&
      "Enter a full http or https careers URL.",
    hiringEmail:
      values.hiringEmail &&
      !z.email().safeParse(values.hiringEmail).success &&
      "Enter a valid hiring email.",
  };
  const hint = (key: keyof typeof errors) =>
    touchedFields[key] && errors[key] ? (
      <em role="alert">{errors[key]}</em>
    ) : null;
  const safe = {
    ...values,
    website: errors.website ? "" : values.website,
    careersUrl: errors.careersUrl ? "" : values.careersUrl,
    hiringEmail: errors.hiringEmail ? "" : values.hiringEmail,
  };

  return (
    <div className="companyLayout">
      <form
        className="sheet"
        onSubmit={handleSubmit((v) =>
          run(
            () => api.put("/companies/me", v),
            () => {
              onSaved();
              done();
            },
          ),
        )}
      >
        <h2>Company profile</h2>
        <p>
          Students see these details on all your postings, including existing
          ones.
        </p>
        <fieldset disabled={busy}>
          <legend>Company details</legend>
          <label>
            Company name
            <input
              required
              pattern=".*\S.*"
              maxLength={120}
              {...register("name")}
            />
          </label>
          {hint("name")}
          <label>
            Industry
            <input
              required
              pattern=".*\S.*"
              list="industries"
              maxLength={100}
              {...register("domain")}
            />
          </label>
          {hint("domain")}
          <datalist id="industries">
            {[
              "Software",
              "Education",
              "Finance",
              "Healthcare",
              "Manufacturing",
              "Retail",
              "Consulting",
              "Media",
              "Energy",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </datalist>
          <label>
            Headquarters (optional)
            <input
              placeholder="City, country"
              maxLength={120}
              {...register("headquarters")}
            />
          </label>
          <label>
            Company size (optional)
            <select {...register("companySize")}>
              <option value="">Choose employee range</option>
              {[
                "1-10",
                "11-50",
                "51-200",
                "201-500",
                "501-1000",
                "1001-5000",
                "5001+",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            About the company
            <textarea
              required
              rows={5}
              maxLength={3000}
              {...register("description")}
              onInput={(e) =>
                e.currentTarget.setCustomValidity(
                  e.currentTarget.value.trim()
                    ? ""
                    : "Enter a company description.",
                )
              }
            />
          </label>
          {hint("description")}
          <p>{values.description?.length || 0} / 3000 characters</p>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Public links and contact</legend>
          <label>
            Website (optional)
            <input
              type="url"
              pattern="https?://.+"
              placeholder="https://example.com"
              maxLength={500}
              {...register("website")}
            />
          </label>
          {hint("website")}
          <label>
            Careers page (optional)
            <input
              type="url"
              pattern="https?://.+"
              placeholder="https://example.com/careers"
              maxLength={500}
              {...register("careersUrl")}
            />
          </label>
          {hint("careersUrl")}
          <label>
            Public hiring email (optional)
            <input
              type="email"
              placeholder="careers@example.com"
              maxLength={254}
              {...register("hiringEmail")}
            />
          </label>
          {hint("hiringEmail")}
          <p>Use an inbox you want applicants to contact.</p>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Brand preview</legend>
          <p>
            Logo and social link are for this preview only. They are not saved
            or published.
          </p>
          <label
            className="brandDrop"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              preview(e.dataTransfer.files[0]);
            }}
          >
            Drop a logo here or choose a file
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => preview(e.target.files?.[0])}
            />
          </label>
          {warning && <em role="alert">{warning}</em>}
          <label>
            Social profile URL
            <input
              value={social}
              onChange={(e) => setSocial(e.target.value)}
              placeholder="https://www.linkedin.com/company/..."
            />
          </label>
        </fieldset>
        {isDirty && <p role="status">Unsaved changes</p>}
        {error && <em role="alert">{error}</em>}
        <div className="flex items-baseline gap-5">
          <button
            className="primary"
            disabled={busy || !isDirty || Object.values(errors).some(Boolean)}
          >
            {busy ? "Saving..." : "Save company"}
          </button>
          {company.id && (
            <button type="button" disabled={busy} onClick={done}>
              Cancel
            </button>
          )}
        </div>
      </form>
      <aside className="sheet companyPreview">
        <small>Student preview</small>
        <h2>How students see your postings</h2>
        {logo && <img src={logo} alt="Company logo preview" width={72} />}
        <CompanyInfo company={safe} />
        {web.safeParse(social).success && (
          <a href={social} target="_blank" rel="noreferrer">
            Social profile preview
          </a>
        )}
        <section>
          <h3>Profile completeness &middot; {complete}%</h3>
          <progress
            aria-label="Profile completeness"
            max="100"
            value={complete}
          />
          <p>Includes optional fields.</p>
        </section>
        <section>
          <h3>Profile tips</h3>
          <p>
            {!values.careersUrl
              ? "Add a careers link so students can explore your team."
              : "Describe a real project an intern could contribute to."}
          </p>
        </section>
        <section>
          <h3>Open postings ({jobs.length})</h3>
          {jobs.map((j) => (
            <Link
              key={j.id}
              to={"/company/internships?view=candidates&job=" + j.id}
            >
              {j.title} &rarr;
            </Link>
          ))}
          {!jobs.length && <p>Published openings will appear here.</p>}
        </section>
      </aside>
    </div>
  );
}
