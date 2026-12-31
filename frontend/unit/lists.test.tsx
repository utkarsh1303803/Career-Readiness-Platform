import { it, expect } from "vitest";
import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { useList } from "../src/components/ui/useList";
function Sample({ index = 0 }) {
  const page = useList()(
    ["Java", "Python", "React", "SQL"],
    "skills",
    (s) => s,
    (s) => (s === "React" ? "Web" : "Other"),
    "skills",
    2,
    false,
    index,
  );
  return (
    <>
      {page.tools}
      <output>{page.items.join(",")}</output>
    </>
  );
}
it("starts at a linked item, filters and searches from page one", () => {
  render(<Sample index={3} />);
  expect(screen.getByText("React,SQL")).toBeTruthy();
  fireEvent.click(screen.getByLabelText("Previous skills"));
  expect(screen.getByText("Java,Python")).toBeTruthy();
  fireEvent.click(screen.getByLabelText("Next skills"));
  fireEvent.change(screen.getByLabelText("Search skills"), {
    target: { value: "java" },
  });
  expect(screen.getByText("Java")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Filter skills"), {
    target: { value: "Web" },
  });
  expect(screen.getByText("No matches")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Search skills"), {
    target: { value: "" },
  });
  expect(screen.getByText("React")).toBeTruthy();
  cleanup();
});
