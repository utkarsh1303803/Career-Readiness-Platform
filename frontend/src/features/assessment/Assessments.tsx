import { useList } from "../../components/ui/useList";
import { Skeleton } from "../../components/ui/Kit";
import { useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowLeft, Clock, BookOpen, Trophy } from "lucide-react";
import { api } from "../../api/client";
import "./quiz.css";

type Quiz = {
  id: number;
  skillId: number;
  title: string;
  count: number;
  durationMinutes: number;
};
type Result = {
  id: number;
  assessmentId: number;
  skillId: number;
  title: string;
  deadline: string;
  submittedAt: string | null;
  score: number | null;
  levelAwarded: number | null;
};
type Question = {
  text: string;
  options: string[];
  marks: number;
  level: number;
};
type Player = {
  attempt: Result;
  questions: Question[];
  answers: number[];
  serverTime: string;
};
type Skill = { skillId: number; level: number; evidenceType: string };
const percent = (r: Result) => Number(r.score?.toFixed(2)) + "%";
export default function Assessments() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState("");
  const skillId = Number(params.get("skillId"));
  const matches = (q: Quiz) =>
    skillId
      ? q.skillId === skillId
      : q.title.toLowerCase().includes(search.trim().toLowerCase());
  const cache = useQueryClient();
  const [player, play] = useState<Player>();
  const [result, show] = useState<Result>();
  const [busy, wait] = useState(false);
  const [error, report] = useState("");
  const [up, levelUp] = useState(false);
  const query = useQuery({
    queryKey: ["quiz-catalog"],
    queryFn: async () => {
      const [catalog, history, skills, profile] = await Promise.all([
        api.get<Quiz[]>("/assessments"),
        api.get<Result[]>("/students/me/attempts"),
        api.get<Skill[]>("/students/me/skills"),
        api.get<{ targetRoleId?: number; careerGoal?: string }>(
          "/students/me/profile",
        ),
      ]);
      return {
        suggested: profile.data.targetRoleId
          ? (
              await api.get<{ items: { skillId: number; status: string }[] }>(
                "/students/me/gap-report",
                { params: { roleId: profile.data.targetRoleId } },
              )
            ).data.items
              .filter((i) => i.status !== "MET")
              .map((i) => i.skillId)
          : [],
        target: profile.data.careerGoal,
        catalog: catalog.data,
        history: history.data,
        skills: skills.data,
      };
    },
    refetchInterval: player ? false : 15000,
  });
  const data = query.data;
  const exams = useList()(
    (data?.catalog ?? [])
      .filter(matches)
      .sort(
        (a, b) =>
          Number(data?.suggested.includes(b.skillId)) -
          Number(data?.suggested.includes(a.skillId)),
      ),
    "assessments",
    (q) => q.title,
    (q) =>
      data?.history.some((r) => r.skillId === q.skillId && !r.submittedAt)
        ? "In progress"
        : data?.suggested.includes(q.skillId)
          ? "Suggested"
          : data?.history.some((r) => r.skillId === q.skillId)
            ? "Completed"
            : "Available",
    search + ":" + skillId,
    18,
    true,
  );
  const attempts = useList()(
    data?.history ?? [],
    "attempts",
    (r) => r.title,
    (r) => (r.submittedAt ? "Completed" : "In progress"),
  );
  async function start(id: number, resume = false) {
    wait(true);
    report("");
    try {
      const { data } = resume
        ? await api.get<Player>("/attempts/" + id)
        : await api.post<Player>("/assessments/" + id + "/attempts");
      if (data.attempt.submittedAt) finish(data.attempt);
      else play(data);
    } catch {
      report(
        "Could not open this quiz. Refresh the list or resume your active attempt.",
      );
      query.refetch();
    } finally {
      wait(false);
    }
  }
  function finish(r: Result) {
    const previous = data?.skills.find((s) => s.skillId === r.skillId);
    levelUp(!!previous && previous.level < (r.levelAwarded ?? 0));
    play(undefined);
    show(r);
    cache.invalidateQueries({ queryKey: ["student-profile"] });
    cache.invalidateQueries({ queryKey: ["gap-report"] });
    cache.invalidateQueries({ queryKey: ["quiz-catalog"] });
  }
  return (
    <main className="quizzes">
      <Link className="flex gap-2 items-center my-7" to="/student">
        <ArrowLeft size={18} />
        Dashboard
      </Link>
      {player ? (
        <PlayerView initial={player} finish={finish} />
      ) : result ? (
        <section className="sheet text-center resultPanel">
          {up && (
            <div className="celebrate">
              {Array.from({ length: 12 }, (_, i) => (
                <i
                  key={i}
                  aria-hidden
                  style={{
                    transform: "rotate(" + i * 30 + "deg) translateY(-52px)",
                  }}
                />
              ))}
              Level up!
            </div>
          )}
          <Trophy className="mx-auto" size={42} />
          <small>Assessment complete</small>
          <h2>{result.title}</h2>
          <h1>{percent(result)}</h1>
          <h3>Level {result.levelAwarded} / 5</h3>
          <p>Your profile now shows the latest assessed level.</p>
          <div className="flex flex-wrap justify-center gap-6 mt-6">
            <Link to="/student/profile">My profile</Link>
            <Link to="/student/gap-report">View skill gaps</Link>
            <button className="primary" onClick={() => show(undefined)}>
              All assessments
            </button>
          </div>
        </section>
      ) : (
        <>
          <small>Student workspace</small>
          <h1>Assessments</h1>
          {!skillId && (
            <label className="block my-5">
              Find an assessment
              <input
                type="search"
                className="block w-full border rounded-xl p-3 mt-2"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by skill, e.g. Redis"
              />
            </label>
          )}
          {!!skillId && (
            <div className="flex gap-5 flex-wrap my-4">
              <Link to="/student/gap-report">Skill gaps</Link>
              <Link to="/student/assessments">All quizzes</Link>
            </div>
          )}
          <p>
            Answers save as you go. The timer continues if you leave. Unanswered
            questions earn zero marks.
          </p>
          {error && <em role="alert">{error}</em>}
          {!data ? (
            query.isError ? (
              <button onClick={() => query.refetch()}>
                Unable to load. Retry
              </button>
            ) : (
              <Skeleton />
            )
          ) : (
            <>
              {!data.catalog.some(matches) && (
                <p>No assessments found. Try another skill.</p>
              )}
              {exams.tools}
              <section className="examGrid grid sm:grid-cols-2 lg:grid-cols-3 gap-5 my-8">
                {exams.items.map((q) => {
                  const skill = data.skills.find(
                    (s) => s.skillId === q.skillId,
                  );
                  const open = data.history.find(
                    (r) => r.skillId === q.skillId && !r.submittedAt,
                  );
                  return (
                    <div key={q.id} className="sheet">
                      <BookOpen />
                      <h3>{q.title}</h3>
                      {data.suggested.includes(q.skillId) && (
                        <p className="text-sm">Suggested for {data.target}</p>
                      )}
                      <p>
                        {q.count} questions &middot; {q.durationMinutes} min
                      </p>
                      <p>
                        {skill
                          ? "Level " +
                            skill.level +
                            " / 5 / " +
                            (skill.evidenceType === "SELF_DECLARED"
                              ? "Self-declared"
                              : skill.evidenceType)
                          : "No level recorded"}
                      </p>
                      <button
                        className="primary mt-5"
                        disabled={busy || !!open}
                        onClick={() => start(q.id)}
                      >
                        {open
                          ? "Attempt in progress"
                          : data.history.some((r) => r.assessmentId === q.id)
                            ? "Retake"
                            : "Start quiz"}
                      </button>
                    </div>
                  );
                })}
              </section>
              <h2>Attempt history</h2>
              {!data.history.length && <p>No attempts yet.</p>}
              {attempts.tools}
              {attempts.items.map((r) => (
                <div
                  className="sheet flex justify-between items-center gap-3 flex-wrap my-3"
                  key={r.id}
                >
                  <div>
                    <h3>{r.title}</h3>
                    <p>
                      {r.submittedAt
                        ? new Date(r.submittedAt).toLocaleString()
                        : "In progress"}
                    </p>
                  </div>
                  {r.submittedAt ? (
                    <b>
                      {percent(r)} &middot; Level {r.levelAwarded}
                    </b>
                  ) : (
                    <button disabled={busy} onClick={() => start(r.id, true)}>
                      Resume
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
        </>
      )}
    </main>
  );
}

function PlayerView({
  initial,
  finish,
}: {
  initial: Player;
  finish: (r: Result) => void;
}) {
  const { questions, attempt } = initial;
  const [answers, set] = useState(initial.answers);
  const [index, go] = useState(0);
  const [busy, wait] = useState(false);
  const [error, report] = useState("");
  const [auto, tried] = useState(false);
  const [end] = useState(
    () =>
      performance.now() +
      Date.parse(attempt.deadline) -
      Date.parse(initial.serverTime),
  );
  const remaining = () =>
    Math.max(0, Math.ceil((end - performance.now()) / 1000));
  const [seconds, tick] = useState(remaining);
  const path = "/attempts/" + attempt.id;
  const q = questions[index];
  const answered = answers.filter((a) => a >= 0).length;
  useEffect(() => {
    const interval = setInterval(() => tick(remaining()), 250);
    return () => clearInterval(interval);
  }, [end]);
  async function submit() {
    wait(true);
    report("");
    try {
      finish((await api.put<Result>(path + "/submit")).data);
    } catch {
      report("Unable to confirm submission. Retry to retrieve your result.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (!seconds && !busy && !auto) {
      tried(true);
      void submit();
    }
  }, [seconds, busy, auto]);
  async function choose(choice: number) {
    wait(true);
    report("");
    try {
      await api.put(path + "/answers", { question: index, choice });
      set(answers.map((v, i) => (i === index ? choice : v)));
    } catch {
      report("Answer not saved. Check your connection and try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="sheet player">
      <div className="flex gap-4 items-center flex-wrap justify-between">
        <h2>{attempt.title}</h2>
        <b
          role="timer"
          data-urgent={seconds < 60}
          className="flex gap-2 items-center"
        >
          <Clock />
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </b>
      </div>
      <p aria-live="polite">
        {busy
          ? "Saving..."
          : answered + " of " + answers.length + " answers saved"}
      </p>
      <progress
        aria-label="Saved answers"
        value={answered}
        max={answers.length}
      />
      <div className="flex gap-2 flex-wrap my-6">
        {answers.map((a, i) => (
          <button
            className="num"
            aria-current={index === i}
            data-done={a >= 0}
            key={i}
            disabled={busy}
            onClick={() => go(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      {error && <em role="alert">{error}</em>}
      {q && seconds > 0 ? (
        <>
          <small>
            Question {index + 1} / {questions.length} &middot; {q.marks} pts
          </small>
          <h3>{q.text}</h3>
          {q.options.map((o, i) => (
            <button
              className="choice"
              key={i}
              aria-pressed={answers[index] === i}
              disabled={busy}
              onClick={() => choose(i)}
            >
              {o}
            </button>
          ))}
          <div className="flex justify-between mt-6">
            <button disabled={busy || !index} onClick={() => go(index - 1)}>
              Previous
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => go(index + 1)}
            >
              {index + 1 === questions.length ? "Review" : "Next"}
            </button>
          </div>
          {index + 1 !== questions.length && (
            <button
              className="mt-5"
              disabled={busy}
              onClick={() => go(questions.length)}
            >
              Review answers
            </button>
          )}
        </>
      ) : (
        <>
          <h3>{seconds ? "Review your answers" : "Time is up"}</h3>
          {seconds > 0 &&
            questions.map((item, i) => (
              <button
                className="choice"
                key={i}
                disabled={busy}
                onClick={() => go(i)}
              >
                {i + 1}. {item.options[answers[i]] ?? "Unanswered"}
              </button>
            ))}
          <p>{answers.length - answered} unanswered. Submission is final.</p>
          <button className="primary mt-4" disabled={busy} onClick={submit}>
            {seconds ? "Submit assessment" : "Get result"}
          </button>
        </>
      )}
    </section>
  );
}
