export function clamp(value: number, max = 100) {
  return Number.isFinite(value)
    ? Math.min(Math.max(0, max), Math.max(0, value))
    : 0;
}
export function percent(value: number, total: number) {
  return total > 0 ? clamp((100 * value) / total) : 0;
}
export const readinessBand = (value: number) =>
  clamp(value) >= 75
    ? "Strong"
    : clamp(value) >= 50
      ? "Moderate"
      : "Developing";
export const matchScore = (match: { score: number }) => clamp(match.score);
export function point(index: number, count: number, radius: number) {
  const angle = (2 * Math.PI * index) / Math.max(1, count);
  return [160 + radius * Math.sin(angle), 117 - radius * Math.cos(angle)];
}
export function sparkPoints(values: number[]) {
  const clean = values.map((v) => (Number.isFinite(v) ? v : 0));
  const low = Math.min(...clean),
    span = Math.max(...clean) - low;
  return clean.map((v, i) => [
    clean.length === 1 ? 60 : 3 + (114 * i) / (clean.length - 1),
    span ? 34 - (30 * (v - low)) / span : 19,
  ]);
}
export function segments(values: number[]) {
  const safe = values.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const total = safe.reduce((a, b) => a + b, 0);
  let start = 0;
  return safe.map((v) => {
    const width = percent(v, total);
    const x = start;
    start += width;
    return { x, width };
  });
}
