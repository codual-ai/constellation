import { expect, expectTypeOf, it } from "vitest";
import { askForViewControllers } from "../src/explore-app.js";
import type { ControllerName } from "../src/map-file.js";

it("lets a program ask a running app which view controller shows, named as the map names it", async () => {
  const notRunning = { deviceId: "no-such-simulator", appId: "com.acme.notes" };
  expect(await askForViewControllers(notRunning)).toMatchObject({
    kind: "unavailable",
    reason: expect.any(String),
  });
  type Asking = Extract<Awaited<ReturnType<typeof askForViewControllers>>, { kind: "asking" }>;
  expectTypeOf<Awaited<ReturnType<Asking["ask"]>>>().toEqualTypeOf<ControllerName | undefined>();
});
