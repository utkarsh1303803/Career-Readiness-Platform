import { expect, it } from "vitest";
import { daysLeft, splitDescription } from "../src/features/hiring/description";
it("groups headings, bullets and inline values", () => {
  const blocks = splitDescription(
    "Key responsibilities:\r\n- Build APIs\r\n1. Write tests\r\nBenefits: Remote",
  );
  expect(blocks[0].lines.map((x) => x.bullet)).toEqual([true, true]);
  expect(blocks[1].lines[0].text).toBe("Remote");
});
it("preserves unstructured paragraphs", () => {
  const raw = "First line\n\nNext paragraph";
  expect(splitDescription(raw)[0].lines[0].text).toBe(raw);
});
it("changes dates at midnight in India", () => {
  expect(daysLeft("2026-12-29", new Date("2026-12-28T18:30:00Z"))).toBe(0);
});
