import { useList } from "../../components/ui/useList";
import { Skeleton } from "../../components/ui/Kit";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  FileText,
  Layers,
  Folder,
  Award,
} from "lucide-react";
import ProfileCards, { panels, type Basics } from "./ProfileCards";
import { ResumeSection, type ResumeData } from "./Resume";
import { api } from "../../api/client";

type Entry = {
  id?: number;
  skillId?: number;
  level?: number;
  evidenceType?: string;
  declaredLevel?: number | null;
  title?: string;
  link?: string;
  description?: string;
  issuer?: string;
  issuedOn?: string;
  department?: string;
  year?: number;
  rollNo?: string;
  headline?: string;
  careerGoal?: string;
  bio?: string;
};
type Skill = { id: number; name: string };
const sections = {
  skills: { title: "Technical Skills", icon: Layers },
  projects: { title: "Projects", icon: Folder },
  certifications: { title: "Certifications", icon: Award },
};
type Section = keyof typeof sections;
const keys = Object.keys(sections) as Section[];
const root = "/students/me/";
async function catalog() {
  const rows: Skill[] = [];
  for (let page = 0; ; page++) {
    const { data } = await api.get<{ items: Skill[]; totalElements: number }>(
      "/skills",
      { params: { page, size: 100 } },
    );
    rows.push(...data.items);
    if (!data.items.length || rows.length >= data.totalElements) return rows;
  }
}
function Editor({
  section,
  row,
  options,
  pending,
  save,
  cancel,
}: {
  section: Section;
  row: Entry;
  options: Skill[];
  pending: boolean;
  save: (values: Entry) => void;
  cancel: () => void;
}) {
  const { register, handleSubmit } = useForm<Entry>({ defaultValues: row });

  return (
    <form className="edit" onSubmit={handleSubmit((values) => save(values))}>
      <fieldset disabled={pending}>
        {section === "skills" ? (
          <>
            <label>
              Skill
              <select
                required
                {...register("skillId", { valueAsNumber: true })}
                defaultValue={row.skillId ?? ""}
              >
                <option disabled value="">
                  Choose a skill
                </option>
                {options.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Level
              <select {...register("level", { valueAsNumber: true })}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
            </label>
            <p>Saved as self-declared until verified.</p>
          </>
        ) : (
          <>
            <label>
              Title
              <input
                required
                maxLength={150}
                pattern=".*\S.*"
                {...register("title")}
              />
            </label>
            {section === "projects" ? (
              <label>
                Description
                <textarea maxLength={2000} {...register("description")} />
              </label>
            ) : (
              <>
                <label>
                  Issuer
                  <input
                    required
                    maxLength={150}
                    pattern=".*\S.*"
                    {...register("issuer")}
                  />
                </label>
                <label>
                  Issue date
                  <input type="date" required {...register("issuedOn")} />
                </label>
              </>
            )}
            <label>
              Link (optional)
              <input
                type="url"
                pattern="https?://.+"
                placeholder="https://"
                maxLength={500}
                {...register("link")}
              />
            </label>
          </>
        )}
        <div className="flex gap-5 mt-5">
          <button className="primary">{pending ? "Saving..." : "Save"}</button>
          <button type="button" onClick={cancel}>
            Cancel
          </button>
        </div>
      </fieldset>
    </form>
  );
}
export default function Profile({ id }: { id: number }) {
  const cache = useQueryClient();
  const queryKey = ["student-profile", id];
  const [edit, setEdit] = useState<{ section: Section; row: Entry }>();
  const [notice, notify] = useState("");
  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const [
        profile,
        skills,
        projects,
        certifications,
        options,
        roles,
        resume,
      ] = await Promise.all([
        api.get<Basics>(root + "profile"),
        api.get<Entry[]>(root + "skills"),
        api.get<Entry[]>(root + "projects"),
        api.get<Entry[]>(root + "certifications"),
        catalog(),
        api.get<Skill[]>("/roles"),
        api.get<ResumeData>(root + "cv"),
      ]);
      return {
        profile: profile.data,
        roles: roles.data,
        resume: resume.data,
        skills: skills.data,
        projects: projects.data,
        certifications: certifications.data,
        options,
      };
    },
  });
  const mutation = useMutation({
    mutationFn: async ({
      section,
      row,
      remove,
    }: {
      section: Section | "profile";
      row: Entry | Basics;
      remove?: boolean;
    }) => {
      if (section === "profile") return api.put(root + "profile", row);
      const url = root + section + ("id" in row && row.id ? "/" + row.id : "");
      if (remove) return api.delete(url);
      if ("id" in row && row.id) return api.put(url, row);
      return api.post(url, row);
    },
    onSuccess: async (_, action) => {
      setEdit(undefined);
      notify(action.remove ? "Removed" : "Saved");
      if (action.section === "profile") localStorage.removeItem("goal-" + id);
      await Promise.all(
        [
          queryKey,
          ["overview"],
          ["gap-report"],
          ["hiring"],
          ["quiz-catalog"],
          ["student-preferences"],
        ].map((queryKey) => cache.invalidateQueries({ queryKey })),
      );
    },
    onError: (e) =>
      notify(
        isAxiosError(e) && e.response?.status === 409
          ? "This skill already exists or is verified."
          : "Could not save. Check the fields, dates and links and try again.",
      ),
  });
  const pages = {
    skills: useList(),
    projects: useList(),
    certifications: useList(),
  };
  const data = query.data;
  if (!data)
    return (
      <main className="py-12">
        {query.isError ? (
          <button onClick={() => query.refetch()}>
            Unable to load profile. Retry
          </button>
        ) : (
          <Skeleton />
        )}
      </main>
    );
  const p = data.profile;
  const percent = Math.round(
    ([
      p.department,
      p.year,
      p.degree,
      p.institution,
      p.graduationYear,
      p.headline,
      p.targetRoleId,
      p.bio,
      data.skills.length,
      data.projects.length,
      data.certifications.length,
    ].filter(Boolean).length *
      100) /
      11,
  );
  const busy = mutation.isPending;
  function open(section: Section, row: Entry) {
    notify("");
    setEdit({ section, row });
  }
  return (
    <main className="portfolio">
      <Link to="/student" className="flex items-center gap-2 my-7">
        <ArrowLeft size={18} /> Dashboard
      </Link>
      <div className="grid md:grid-cols-[250px_1fr] gap-6 items-start">
        <aside>
          <small>STUDENT</small>
          <h1>My profile</h1>
          <p>{percent}% complete</p>
          <progress max={100} value={percent} />
          {panels.map(({ key, name, Icon }) => (
            <a href={"#" + key} key={key}>
              <Icon size={18} />
              {name}
            </a>
          ))}
          {keys.map((k) => {
            const Icon = sections[k].icon;
            return (
              <a href={"#" + k} key={k}>
                <Icon size={18} />
                {sections[k].title}
              </a>
            );
          })}
          <a href="#resume">
            <FileText size={18} />
            Resume
          </a>
          <div role="status">{notice}</div>
        </aside>
        <div className="grid gap-5 min-w-0">
          <ProfileCards
            p={p}
            roles={data.roles}
            identity={data.resume}
            busy={busy}
            locked={!!edit}
            notice={notice}
            save={(row) => mutation.mutateAsync({ section: "profile", row })}
          />
          {keys.map((k) => {
            const info = sections[k];
            const list = data[k];
            const records = pages[k](
              list,
              k,
              (row) =>
                [
                  row.title,
                  row.description,
                  row.issuer,
                  data.options.find((s) => s.id === row.skillId)?.name,
                ].join(" "),
              (row) =>
                row.evidenceType ||
                row.issuer ||
                (row.link ? "Linked" : "Without link"),
            );
            const available = data.options.filter(
              (o) => !data.skills.some((s) => s.skillId === o.id),
            );
            return (
              <section id={k} key={k}>
                <div className="flex justify-between items-center gap-3">
                  <h2>{info.title}</h2>
                  {!edit && !(k === "skills" && !available.length) && (
                    <button disabled={busy} onClick={() => open(k, {})}>
                      <Plus size={18} /> Add
                    </button>
                  )}
                </div>
                {!edit && list.length > 3 && records.tools}
                {edit?.section === k ? (
                  <>
                    <Editor
                      key={k}
                      section={k}
                      row={edit.row}
                      pending={busy}
                      save={(row) => {
                        notify("");
                        mutation.mutate({ section: k, row });
                      }}
                      cancel={() => {
                        setEdit(undefined);
                        notify("");
                      }}
                      options={
                        edit.row.id
                          ? data.options.filter(
                              (o) => o.id === edit.row.skillId,
                            )
                          : available
                      }
                    />
                    {notice && <em>{notice}</em>}
                  </>
                ) : !list.length ? (
                  <p className="mt-4">No {k} added yet.</p>
                ) : (
                  (list.length > 3 ? records.items : list).map((row) => {
                    const title =
                      row.title ||
                      data.options.find((o) => o.id === row.skillId)?.name ||
                      "Skill";
                    return (
                      <div key={row.id} className="entry">
                        <div className="min-w-0">
                          <h3>{title}</h3>
                          {k === "skills" ? (
                            <p>
                              <b>{row.level} / 5</b>{" "}
                              <span>
                                {row.evidenceType === "SELF_DECLARED"
                                  ? "Self-declared"
                                  : row.evidenceType}
                              </span>
                              {row.evidenceType === "ASSESSED" &&
                                row.declaredLevel && (
                                  <span>
                                    Self-declared {row.declaredLevel} / 5
                                  </span>
                                )}
                            </p>
                          ) : (
                            <>
                              <p>
                                {row.description ||
                                  [row.issuer, row.issuedOn]
                                    .filter(Boolean)
                                    .join(" / ")}
                              </p>
                              {row.link && /^https?:\/\//.test(row.link) && (
                                <a
                                  target="_blank"
                                  rel="noreferrer"
                                  href={row.link}
                                >
                                  Open link
                                </a>
                              )}
                            </>
                          )}
                        </div>
                        {!edit &&
                          (!row.evidenceType ||
                            row.evidenceType === "SELF_DECLARED") && (
                            <div className="flex gap-4">
                              <button
                                aria-label={"Edit " + title}
                                disabled={busy}
                                onClick={() => open(k, row)}
                              >
                                <Pencil size={18} />
                              </button>
                              <button
                                aria-label={"Remove " + title}
                                disabled={busy}
                                onClick={() => {
                                  if (confirm("Remove " + title + "?"))
                                    mutation.mutate({
                                      section: k,
                                      row,
                                      remove: true,
                                    });
                                }}
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          )}
                      </div>
                    );
                  })
                )}
              </section>
            );
          })}
          <ResumeSection data={data.resume} roll={p.rollNo} />
        </div>
      </div>
    </main>
  );
}
