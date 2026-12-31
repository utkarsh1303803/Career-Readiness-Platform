import { describe, it, expect } from "vitest";
import {
  percent,
  readinessBand,
  matchScore,
  point,
  segments,
  sparkPoints,
} from "../src/components/charts/math";
describe("Pathwise chart geometry", () => {
  it("clamps progress and ignores invalid denominators", () => {
    expect([
      percent(3, 4),
      percent(-1, 5),
      percent(9, 5),
      percent(1, 0),
      percent(NaN, 1),
    ]).toEqual([75, 0, 100, 0, 0]);
  });
  it("uses the readiness cutoffs at 50 and 75", () => {
    expect([49.9, 50, 74.9, 75].map(readinessBand)).toEqual([
      "Developing",
      "Moderate",
      "Moderate",
      "Strong",
    ]);
  });
  it("keeps server score precision", () =>
    expect(matchScore({ score: 36.8 })).toBe(36.8));
  it("places radar points clockwise from the top", () => {
    expect(point(0, 4, 80)).toEqual([160, 37]);
    expect(point(1, 4, 80)).toEqual([240, 117]);
    expect(point(3, 6, 0)).toEqual([160, 117]);
  });
  it("handles single, flat and missing sparkline data", () => {
    expect(sparkPoints([])).toEqual([]);
    expect(sparkPoints([1])).toEqual([[60, 19]]);
    expect(sparkPoints([2, 2])).toEqual([
      [3, 19],
      [117, 19],
    ]);
    expect(sparkPoints([-2, 0])).toEqual([
      [3, 34],
      [117, 4],
    ]);
  });
  it("stacks relative shares without gaps", () => {
    expect(segments([2, 1, 1])).toEqual([
      { x: 0, width: 50 },
      { x: 50, width: 25 },
      { x: 75, width: 25 },
    ]);
    expect(segments([-1, 0, NaN]).every((s) => s.width === 0)).toBe(true);
  });
});
