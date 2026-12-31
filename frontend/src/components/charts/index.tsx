import { useId } from "react";
import {
  clamp,
  percent,
  point,
  readinessBand,
  sparkPoints,
  segments,
  matchScore,
} from "./math";
import "./charts.css";

const colors = [
  "var(--viz-good)",
  "var(--viz-mid)",
  "var(--viz-low)",
  "var(--blue)",
];
const tone = (band: string) =>
  colors[["STRONG", "MODERATE", "DEVELOPING"].indexOf(band.toUpperCase())] ??
  "var(--blue)";
type RingProps = { value: number; label: string; band: string; size?: number };
function Ring({ value, label, band, size = 126 }: RingProps) {
  const n = clamp(value);
  return (
    <svg
      className="vx-ring"
      role="img"
      aria-label={label + ", " + n + "%, " + band}
      width={size}
      height={size}
      viewBox="0 0 120 120"
    >
      <circle
        cx="60"
        cy="60"
        r="52"
        stroke="var(--line)"
        strokeWidth="9"
        fill="none"
      />
      <circle
        className="vx-arc"
        cx="60"
        cy="60"
        r="52"
        pathLength="100"
        stroke={tone(band)}
        strokeDasharray="100"
        strokeDashoffset={100 - n}
        strokeLinecap={n ? "round" : "butt"}
        transform="rotate(-90 60 60)"
        strokeWidth="9"
        fill="none"
      />
      <text
        x="60"
        y={size < 100 ? 67 : 60}
        textAnchor="middle"
        fontSize="23"
        fontWeight="750"
        fill="var(--ink)"
      >
        {n}%
      </text>
      {size >= 100 && (
        <text
          x="60"
          y="78"
          textAnchor="middle"
          fontSize="11"
          fontWeight="650"
          fill="var(--sub)"
        >
          {band.toUpperCase()}
        </text>
      )}
    </svg>
  );
}
export function MatchGauge({
  match,
  size,
}: {
  match: { score: number; band: string };
  size?: number;
}) {
  return (
    <Ring
      value={matchScore(match)}
      label="Skill match"
      band={match.band}
      size={size}
    />
  );
}
export function ReadinessRing({
  value,
  size,
}: {
  value: number;
  size?: number;
}) {
  return (
    <Ring
      value={value}
      label="Readiness"
      band={readinessBand(value)}
      size={size}
    />
  );
}
export function Sparkline({
  values,
  label,
}: {
  values: number[];
  label: string;
}) {
  const pts = sparkPoints(values),
    last = pts.at(-1);
  if (!last) return <span>No trend available</span>;
  return (
    <svg
      role="img"
      aria-label={label + " " + values.join(", ")}
      className="vx-spark"
      viewBox="0 0 120 38"
    >
      <polygon
        points={"3,38 " + pts.join(" ") + " 117,38"}
        fill="currentColor"
        opacity=".10"
      />
      <polyline
        points={pts.join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx={last[0]} cy={last[1]} r="3" fill="currentColor" />
    </svg>
  );
}
export type Skill = {
  name: string;
  current: number;
  required: number;
  declared?: boolean;
};
export function SkillBar({ skill: s }: { skill: Skill }) {
  const id = useId(),
    target = percent(s.required, 5);
  return (
    <div className="vx-skill">
      <div>
        <b>{s.name}</b>
        <span>
          {s.declared ? "Self-declared" : "Assessed"} &middot; {s.current}/5
        </span>
      </div>
      <svg
        width="100%"
        height="18"
        role="img"
        aria-label={
          s.name +
          " level " +
          s.current +
          " of 5, target " +
          s.required +
          (s.declared ? ", self-declared" : ", assessed")
        }
      >
        <defs>
          <pattern
            id={id}
            patternUnits="userSpaceOnUse"
            width="7"
            height="7"
            patternTransform="rotate(35)"
          >
            <rect width="4" height="7" fill="var(--blue)" />
          </pattern>
        </defs>
        <rect y="4" width="100%" height="10" rx="5" fill="var(--line)" />
        <rect
          className="vx-bar"
          y="4"
          width={percent(s.current, 5) + "%"}
          height="10"
          rx="5"
          fill={s.declared ? "url(#" + id + ")" : "var(--viz-good)"}
        />
        <line
          x1={target + "%"}
          x2={target + "%"}
          y1="0"
          y2="18"
          strokeWidth="4"
          stroke="var(--viz-low)"
        />
      </svg>
    </div>
  );
}
export function SkillRadar({ skills }: { skills: Skill[] }) {
  if (skills.length < 3)
    return <p>At least three skills are needed to compare levels.</p>;
  const at = (i: number, r: number) => point(i, skills.length, r);
  const outline = (fn: (s: Skill) => number) =>
    skills.map((s, i) => at(i, clamp(fn(s), 5) * 16)).join(" ");
  return (
    <>
      <svg
        className="vx-radar"
        viewBox="0 0 320 234"
        role="img"
        aria-label={
          "Current and required levels out of 5. " +
          skills
            .map((s) => s.name + " " + s.current + " vs " + s.required)
            .join(", ")
        }
      >
        {[1, 2, 3, 4, 5].map((r) => (
          <polygon
            key={r}
            fill="none"
            stroke="var(--line)"
            points={outline(() => r)}
          />
        ))}
        {skills.map((s, i) => {
          const [x, y] = at(i, 80),
            [tx, ty] = at(i, 101);
          return (
            <g key={s.name}>
              <line x1="160" y1="117" x2={x} y2={y} stroke="var(--line)" />
              <text
                x={tx}
                y={ty + 4}
                fill="var(--sub)"
                textAnchor="middle"
                fontSize="13"
              >
                {s.name.length > 13 ? s.name.slice(0, 12) + "..." : s.name}
                <title>{s.name}</title>
              </text>
            </g>
          );
        })}
        <polygon
          points={outline((s) => s.required)}
          fill="var(--blue)"
          fillOpacity=".08"
          stroke="var(--blue)"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        <polygon
          points={outline((s) => s.current)}
          fill="var(--viz-good)"
          fillOpacity=".22"
          stroke="var(--viz-good)"
          strokeWidth="2.5"
        />
        {skills.map((s, i) => {
          const [cx, cy] = at(i, clamp(s.current, 5) * 16);
          return (
            <circle
              key={s.name}
              cx={cx}
              cy={cy}
              r="3.5"
              fill="var(--viz-good)"
            />
          );
        })}
      </svg>
      <div className="vx-key">
        <span>Solid &middot; Current</span>
        <span>Dashed &middot; Required</span>
      </div>
    </>
  );
}
type Datum = { name: string; value: number };
export function FunnelBars({ data }: { data: Datum[] }) {
  if (!data[0]?.value) return <p>No applications yet.</p>;
  return (
    <div className="vx-funnel">
      {data.map(({ name, value }, i) => {
        const pct = percent(value, data[0].value);
        return (
          <div key={name}>
            <div className="vx-key">
              <b>{name}</b>
              <span>
                {value} &middot; {Math.round(pct)}%
              </span>
            </div>
            <svg
              width="100%"
              height="15"
              role="img"
              aria-label={name + " " + value + " of " + data[0].value}
            >
              <rect width="100%" height="15" rx="5" fill="var(--line)" />
              <rect
                className="vx-bar"
                width={pct + "%"}
                height="15"
                rx="5"
                fill={
                  ["var(--blue)", "var(--indigo)", "var(--viz-good)"][i % 3]
                }
              />
            </svg>
          </div>
        );
      })}
    </div>
  );
}
export function StackedBars({ data }: { data: Datum[] }) {
  const parts = segments(data.map((d) => d.value));
  if (!parts.some((p) => p.width)) return <p>No scores available.</p>;
  return (
    <div>
      <svg
        width="100%"
        height="24"
        className="vx-stack"
        role="img"
        aria-label={data.map((d) => d.name + " " + d.value).join(", ")}
      >
        {parts.map(({ x, width }, i) => (
          <rect
            key={i}
            x={x + "%"}
            width={width + "%"}
            height="24"
            fill={colors[i % 4]}
          />
        ))}
      </svg>
      {data.map((d, i) => (
        <div className="vx-key" key={d.name}>
          <span>
            <i style={{ background: colors[i % 4] }} />
            {d.name}
          </span>
          <b>
            {d.value} &middot; {Math.round(parts[i].width)}%
          </b>
        </div>
      ))}
    </div>
  );
}
export function Heatmap({
  columns,
  rows,
}: {
  columns: string[];
  rows: { name: string; values: number[] }[];
}) {
  return (
    <div className="vx-heat" tabIndex={0} role="region" aria-label="Heatmap">
      <table>
        <thead>
          <tr>
            <th scope="col">Group</th>
            {columns.map((c) => (
              <th scope="col" key={c}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <th scope="row">{r.name}</th>
              {columns.map((c, i) => (
                <td key={c}>
                  <svg
                    width="100%"
                    height="40"
                    role="img"
                    aria-label={
                      r.name + " " + c + " " + (r.values[i] ?? "No data")
                    }
                  >
                    <rect
                      width="100%"
                      height="40"
                      rx="7"
                      fill="var(--blue)"
                      opacity={clamp(r.values[i]) / 340}
                    />
                    <text
                      x="50%"
                      y="25"
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="650"
                      fill="var(--ink)"
                    >
                      {r.values[i] == null ? "-" : clamp(r.values[i]) + "%"}
                    </text>
                  </svg>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
