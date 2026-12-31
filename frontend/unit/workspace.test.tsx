import { describe, it, expect } from "vitest";
import { render, screen, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Bar, useSave } from "../src/features/workspace/shared";
import React from "react";
describe("College reporting", () => {
  it("distinguishes an empty cohort from zero achievement", () => {
    const { rerender } = render(<Bar value={0} total={0} />);
    expect(screen.getByText("No data")).toBeTruthy();
    rerender(<Bar value={0} total={5} />);
    expect(screen.getByText("0%")).toBeTruthy();
    rerender(<Bar value={2} total={3} />);
    expect(screen.getByText("67%")).toBeTruthy();
  });
  it("starts with an idle mutation", () => {
    const client = new QueryClient();
    const { result } = renderHook(() => useSave(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    expect(result.current.busy).toBe(false);
    expect(result.current.message).toBe("");
  });
});
