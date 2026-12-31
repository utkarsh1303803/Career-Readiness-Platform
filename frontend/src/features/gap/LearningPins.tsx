import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { z } from "zod";
const pin = z.object({ term: z.string(), skillId: z.number().nullable() });
type Pin = z.infer<typeof pin>;
function usePins(userId: number) {
  const key = "learning-pins-" + userId;
  const cache = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: [key],
    queryFn: () => {
      try {
        return pin.array().parse(JSON.parse(localStorage.getItem(key) ?? "[]"));
      } catch {
        return [];
      }
    },
  });
  function update(next: Pin[]) {
    localStorage.setItem(key, JSON.stringify(next));
    cache.setQueryData([key], next);
  }
  return { data, update };
}
export function LearningPin({ userId, ...item }: Pin & { userId: number }) {
  const { data, update } = usePins(userId);
  return data.some((p) => p.term === item.term) ? (
    <Link to="/student/gap-report?view=plan">View learning plan</Link>
  ) : (
    <button onClick={() => update([...data, item])}>
      Add to learning plan
    </button>
  );
}
export function LearningPins({ userId }: { userId: number }) {
  const { data, update } = usePins(userId);
  return data.length ? (
    <section className="sheet">
      <h2>Skills saved from openings</h2>
      <small>Saved on this device</small>
      {data.map((p) => (
        <div className="spread" key={p.term}>
          <strong>{p.term}</strong>
          {p.skillId && (
            <Link to={"/student/assessments?skillId=" + p.skillId}>
              Take assessment
            </Link>
          )}
          <button onClick={() => update(data.filter((x) => x.term !== p.term))}>
            Remove {p.term}
          </button>
        </div>
      ))}
    </section>
  ) : null;
}
