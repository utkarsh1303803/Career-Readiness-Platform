import { useList } from "../../components/ui/useList";
import { Skeleton } from "../../components/ui/Kit";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { useFieldArray, useForm } from "react-hook-form";

type Draft = {
  title: string;
  skillId: number;
  durationMinutes: number;
  questions: {
    text: string;
    options: string[];
    correctIndex: number;
    marks: number;
    level: number;
  }[];
};
type Version = { id: number; quiz: Draft };
const url = "/admin/assessments";
const blank = () => ({
  text: "",
  options: ["", "", ""],
  correctIndex: 0,
  marks: 1,
  level: 1,
});
export default function QuestionBank() {
  const [edit, select] = useState<number | null>(null);
  const [error, report] = useState("");
  const [busy, wait] = useState(false);
  const { register, control, handleSubmit, reset } = useForm<Draft>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "questions",
  });
  const query = useQuery({
    queryKey: ["question-bank"],
    queryFn: async () => {
      const versions = (await api.get<Version[]>(url)).data;
      const skills: { id: number; name: string }[] = [];
      for (let page = 0; ; page++) {
        const { data } = await api.get("/skills", {
          params: { size: 100, page },
        });
        skills.push(...data.items);
        if (!data.items.length || skills.length >= data.totalElements) break;
      }
      return { versions, skills };
    },
  });
  async function save(value?: Draft, archive?: number) {
    wait(true);
    report("");
    try {
      if (archive) await api.delete(url + "/" + archive);
      else if (edit) await api.put(url + "/" + edit, value);
      else await api.post(url, value);
      select(null);
      await query.refetch();
    } catch {
      report(
        "Unable to save. Check the fields and use distinct answer options.",
      );
    } finally {
      wait(false);
    }
  }
  const data = query.data;
  const bank = useList()(
    [...(data?.versions ?? [])].sort((a, b) => b.id - a.id),
    "question bank",
    (v) => v.quiz.title,
    (v) => v.quiz.durationMinutes + " minutes",
    "bank:" + (data?.versions.length ?? 0),
  );
  return (
    <main className="quizzes">
      <Link to="/admin">Back to dashboard</Link>
      <h1>Question bank</h1>
      {!data && !query.isError ? (
        <Skeleton />
      ) : !data ? (
        <button onClick={() => query.refetch()}>
          {query.isError ? "Retry" : "Loading..."}
        </button>
      ) : edit === null ? (
        <>
          <button
            className="primary"
            onClick={() => {
              reset({
                title: "",
                skillId: data.skills[0].id,
                durationMinutes: 10,
                questions: [blank()],
              });
              select(0);
            }}
          >
            New assessment
          </button>
          {bank.tools}
          {bank.items.map(({ id, quiz }) => (
            <div className="sheet my-4 flex flex-wrap gap-6" key={id}>
              <h3 className="mr-auto">{quiz.title}</h3>
              <button
                disabled={busy}
                onClick={() => {
                  reset(quiz);
                  select(id);
                }}
              >
                Edit
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm("Archive this assessment?")) save(undefined, id);
                }}
              >
                Archive
              </button>
            </div>
          ))}
        </>
      ) : (
        <form className="sheet bank" onSubmit={handleSubmit((v) => save(v))}>
          <p>Publishing a revision keeps previous attempts intact.</p>
          <label>
            Assessment title
            <input required maxLength={120} {...register("title")} />
          </label>
          <label>
            Skill
            <select {...register("skillId", { valueAsNumber: true })}>
              {data.skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Minutes
            <input
              type="number"
              min={1}
              max={180}
              required
              {...register("durationMinutes", { valueAsNumber: true })}
            />
          </label>
          {fields.map((q, i) => (
            <fieldset key={q.id} className="mt-6 border-t">
              <label>
                Question {i + 1}
                <input
                  required
                  maxLength={1000}
                  {...register(`questions.${i}.text`)}
                />
              </label>
              {q.options.map((_, j) => (
                <label key={j}>
                  Option {j + 1}
                  <input
                    required
                    maxLength={500}
                    {...register(`questions.${i}.options.${j}`)}
                  />
                </label>
              ))}
              <div className="grid sm:grid-cols-3 gap-4">
                <label>
                  Correct option
                  <select
                    {...register(`questions.${i}.correctIndex`, {
                      valueAsNumber: true,
                    })}
                  >
                    {q.options.map((_, j) => (
                      <option value={j} key={j}>
                        {j + 1}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Marks
                  <input
                    required
                    type="number"
                    min={1}
                    max={100}
                    {...register(`questions.${i}.marks`, {
                      valueAsNumber: true,
                    })}
                  />
                </label>
                <label>
                  Difficulty
                  <input
                    required
                    type="number"
                    min={1}
                    max={5}
                    {...register(`questions.${i}.level`, {
                      valueAsNumber: true,
                    })}
                  />
                </label>
              </div>
              <button
                type="button"
                disabled={fields.length === 1}
                onClick={() => remove(i)}
              >
                Remove question
              </button>
            </fieldset>
          ))}
          <div className="flex gap-6 flex-wrap mt-5">
            <button
              type="button"
              disabled={fields.length === 100}
              onClick={() => append(blank())}
            >
              Add question
            </button>
            <button type="button" onClick={() => select(null)}>
              Cancel
            </button>
            <button className="primary" disabled={busy}>
              Publish
            </button>
          </div>
        </form>
      )}
      {error && <em role="alert">{error}</em>}
    </main>
  );
}
