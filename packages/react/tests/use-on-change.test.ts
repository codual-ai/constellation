import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useOnChange } from "../src/use-on-change.js";

describe("useOnChange", () => {
  it("follows each change, back to the starting value too, but not the start itself", () => {
    const follow = vi.fn();
    const { rerender } = renderHook(({ value }) => useOnChange(value, follow), {
      initialProps: { value: "a" as string | undefined },
    });
    expect(follow).not.toHaveBeenCalled();
    for (const value of ["b", "a", undefined, "a"]) rerender({ value });
    expect(follow.mock.calls).toEqual([["b"], ["a"], [undefined], ["a"]]);
  });

  it("doesn't follow the same value twice", () => {
    const follow = vi.fn();
    const { rerender } = renderHook(({ value }) => useOnChange(value, follow), {
      initialProps: { value: 1 },
    });
    rerender({ value: 2 });
    rerender({ value: 2 });
    expect(follow).toHaveBeenCalledTimes(1);
  });
});
