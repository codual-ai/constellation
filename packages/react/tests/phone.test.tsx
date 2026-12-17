import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Phone } from "../src/phone.js";
import { withSetup } from "./helpers/setup.js";

describe("Phone", () => {
  it("shows a blank phone when its picture is missing, not a broken image", () => {
    const { container } = render(<Phone image="images/gone.webp" alt="" />, { wrapper: withSetup() });
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).toBeNull();
    expect(container.firstElementChild).toHaveClass("bg-muted");
  });
});
