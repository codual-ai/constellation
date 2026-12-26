import type { ControllerName, Screen } from "@codual/constellation-core";

/** A map screen with one plain state, named `name`, shown by `controller` when given. */
export const mapScreen = (id: string, name: string, controller?: ControllerName): Screen => ({
  id,
  name,
  states: [
    { kind: "default", key: "", image: `images/${"a".repeat(64)}.webp`, seenAt: "2026-11-29T10:00:00.000Z" },
  ],
  tappables: [],
  ...(controller === undefined ? {} : { controller }),
});

/** A view controller's name as the running app gives it. */
export const viewController = (name: string, typeArgument?: string): ControllerName => ({
  kind: "viewController",
  name,
  ...(typeArgument === undefined ? {} : { typeArgument }),
});
