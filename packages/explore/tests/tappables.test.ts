import { findElement } from "@codual/runner";
import { describe, expect, it } from "vitest";
import {
  controlAround,
  isRisky,
  markTried,
  pointTapTrigger,
  tappableAt,
  tappableKey,
  tappablesOn,
  withNewTappables,
} from "../src/tappables.js";
import { element } from "./helpers/elements.js";
import { recorded } from "./helpers/recorded.js";
import { tappable } from "./helpers/tappables.js";

describe("the untried list", () => {
  it("lists each tappable element once, by role and label", () => {
    const screen = [
      element("application", "Notes", {
        children: [
          element("text", "Hello"),
          element("button", "Add"),
          element("button", "Add"),
          element("cell", "Milk"),
        ],
      }),
    ];
    expect([...tappablesOn(screen).values()].map((each) => `${each.role}:${each.label}`)).toEqual([
      "button:Add",
      "cell:Milk",
    ]);
  });

  it("adds new elements as untried, skips risky ones, and keeps what is known", () => {
    const known = [tappable("button:Add", "tried")];
    const screen = [element("button", "Add"), element("button", "Rename"), element("button", "Delete note")];
    expect(withNewTappables(known, screen)).toEqual([
      tappable("button:Add", "tried"),
      { key: "button:Rename", name: "Rename", state: "untried", action: "tap" },
      { key: "button:Delete note", name: "Delete note", state: "skipped-risky", action: "tap" },
    ]);
  });

  it("ignores numbers in a label's key, so a count changing keeps its state", () => {
    const [first] = withNewTappables([], [element("button", "3 players")]);
    expect(withNewTappables(markTried([first!], first!.key), [element("button", "4 players")])).toEqual([
      { key: "button:# players", name: "3 players", state: "tried", action: "tap" },
    ]);
  });

  it("keeps an element's id whole, so numbered ids stay apart", () => {
    const options = [
      element("button", "Option", { id: "option-1" }),
      element("button", "Option", { id: "option-2" }),
    ];
    expect(withNewTappables([], options).map((each) => each.key)).toEqual([
      "button:option-1",
      "button:option-2",
    ]);
  });

  it("marks only the tapped element tried", () => {
    expect(markTried([tappable("a"), tappable("b")], "b")).toEqual([tappable("a"), tappable("b", "tried")]);
  });

  it("finds the innermost tappable under a point, not the text inside it", () => {
    const button = element("button", "Settings", { children: [element("text", "Settings")] });
    expect(tappableAt([element("application", "Notes", { children: [button] })], { x: 5, y: 5 })).toBe(
      button,
    );
    expect(tappableAt([button], { x: 50, y: 50 })).toBeUndefined();
  });

  it("finds a repeated control under a point, not only the first of its kind", () => {
    const second = element("button", "Delete", { frame: [0, 50, 10, 10] });
    expect(tappableAt([element("button", "Delete"), second], { x: 5, y: 55 })).toBe(second);
  });

  it("finds the control inside, or drawn over, the others under a point", () => {
    const save = element("button", "Save", { frame: [10, 10, 40, 20] });
    const row = element("cell", "Moon landing", { frame: [0, 0, 300, 50], children: [save] });
    expect(tappableAt([row], { x: 20, y: 20 })).toBe(save);
    expect(tappableAt([row], { x: 200, y: 20 })).toBe(row);
    const cover = element("button", "Delete", { frame: [0, 0, 300, 50] });
    expect(tappableAt([row, cover], { x: 20, y: 20 })).toBe(cover);
  });

  it("presses the control around a text, or the element itself when nothing around it is tappable", () => {
    const text = element("text", "Sure?", { id: "confirmationText" });
    const button = element("button", undefined, { id: "deleteAccountButton", children: [text] });
    expect(controlAround([element("application", "Notes", { children: [button] })], text)).toBe(button);
    expect(controlAround([text], text)).toBe(text);
  });
});

describe("isRisky", () => {
  it("treats whole risky words as risky, not words that contain them", () => {
    const risky = [
      "Delete",
      "Pay now",
      "Sign out",
      "Log out",
      "Send",
      "Report user",
      "Unsubscribe",
      "Buy",
      "Share",
    ];
    for (const name of [
      ...risky,
      "Post",
      "Submit",
      "Order",
      "Checkout",
      "Reset",
      "Leave group",
      "Transfer",
    ]) {
      expect(isRisky(element("button", name)), name).toBe(true);
    }
    for (const name of ["Display", "Blocks", "Sender", "Settings", "Repost history", "Reorder"]) {
      expect(isRisky(element("button", name)), name).toBe(false);
    }
  });

  it("reads the whole label and the id, not only the name a person sees first", () => {
    const confirm = element("button", "Confirm, Pay $5", {
      children: [element("text", "Confirm"), element("text", "Pay $5")],
    });
    expect(isRisky(confirm)).toBe(true);
    expect(isRisky(element("button", "Go", { id: "deleteAccountButton" }))).toBe(true);
    expect(isRisky(element("button", "Go", { id: "action-sign-out" }))).toBe(true);
    expect(isRisky(element("button", "Go", { id: "signOutline" }))).toBe(false);
  });
});

describe("what counts as untried on a real app", () => {
  it("lists one tap per option group, skips the chosen option and the sheet's handle", () => {
    const keys = [...tappablesOn(recorded("settings")).keys()];
    expect(keys.sort()).toEqual([
      "button:Done",
      "button:hand-size-10",
      "button:hand-size-13",
      "button:score-mode-points",
      "button:score-mode-rounds",
      "button:wild-cards",
      "options:deck",
    ]);
    expect(tappablesOn(recorded("settings")).get("options:deck")?.label).toMatch(/^Painted/);
  });

  it("marks an option group tried whichever option is tapped", () => {
    const settings = recorded("settings");
    const vintage = findElement(settings, "deck-vintage");
    expect(tappableKey(settings, vintage)).toBe("options:deck");
    expect(tappableKey(settings, findElement(settings, "wild-cards"))).toBe("button:wild-cards");
  });

  it("never groups the buttons of a navigation or tab bar", () => {
    const bar = [
      element("tabBar", undefined, {
        children: [
          element("button", "Home", { id: "tab-home" }),
          element("button", "Profile", { id: "tab-profile" }),
        ],
      }),
    ];
    expect([...tappablesOn(bar).keys()]).toEqual(["button:tab-home", "button:tab-profile"]);
  });

  it("keeps look-alike ids apart unless they show they are a choice", () => {
    const actions = (role: string) => [
      element(role, undefined, {
        children: [
          element("button", "Help", { id: "action-help" }),
          element("button", "Settings", { id: "action-settings" }),
        ],
      }),
    ];
    expect([...tappablesOn(actions("other")).keys()]).toEqual([
      "button:action-help",
      "button:action-settings",
    ]);
    expect([...tappablesOn(actions("segmentedControl")).keys()]).toEqual(["options:action"]);
  });

  it("tries a group by a harmless option, so a risky one doesn't hide the rest", () => {
    const actions = [
      element("picker", undefined, {
        children: [
          element("button", "Delete", { id: "action-delete" }),
          element("button", "Preview", { id: "action-preview" }),
        ],
      }),
    ];
    expect(withNewTappables([], actions)).toEqual([
      { key: "options:action", name: "Preview", state: "untried", action: "tap" },
    ]);
  });

  it("finds chosen options in one pass, however deep the controls nest", () => {
    let nested = element("image", "Selected");
    let childReads = 0;
    for (let depth = 0; depth < 1_500; depth += 1) {
      const node = element("cell", `Row ${depth}`, { children: [nested] });
      const children = node.children;
      Object.defineProperty(node, "children", {
        get() {
          childReads += 1;
          return children;
        },
      });
      nested = node;
    }
    expect(tappablesOn([nested]).size).toBe(0);
    expect(childReads).toBeLessThan(1_500 * 10);
  });

  it("doesn't group look-alike ids that differ before the last dash", () => {
    const keys = [...tappablesOn(recorded("tables-empty")).keys()];
    expect(keys.sort()).toEqual([
      "button:action-create-a-table",
      "button:action-join-a-table",
      "button:home-settings",
    ]);
  });

  it("counts a text field once, as something to type into", () => {
    expect([...tappablesOn(recorded("join")).keys()]).toEqual([
      "textField:code-field",
      "button:sheet-primary",
    ]);
    expect(withNewTappables([], recorded("join")).map((each) => each.action)).toEqual(["type", "tap"]);
  });
});

describe("saving a tap at a point", () => {
  const at = { x: 5, y: 5 };
  const below = (index: number) => ({ frame: [0, 20 * index, 10, 10] as const });

  it("saves the control's name when no other control has it", () => {
    const save = element("button", "Save");
    expect(pointTapTrigger([save, element("button", "Cancel", below(1))], save, at)).toBe("Tap Save");
  });

  it("saves a control known only by its id by that id", () => {
    const close = element("button", undefined, { id: "close-button" });
    expect(pointTapTrigger([close], close, at)).toBe("Tap close-button");
  });

  it("saves the control's own id when another control has the same name", () => {
    const save = element("button", "Save", { id: "save-draft" });
    const other = element("button", "Save", { id: "save-note", ...below(1) });
    expect(pointTapTrigger([save, other], save, at)).toBe("Tap save-draft");
  });

  it("saves by id when another control's id is the name, and by name when both are unique", () => {
    const help = element("button", "Help", { id: "help-sheet" });
    expect(pointTapTrigger([help, element("button", "?", { id: "Help", ...below(1) })], help, at)).toBe(
      "Tap help-sheet",
    );
    expect(pointTapTrigger([help], help, at)).toBe("Tap Help");
  });

  it("doesn't save by an id another control is named", () => {
    const open = element("button", "Open", { id: "Details" });
    const screen = [open, element("button", "Open", below(1)), element("button", "Details", below(2))];
    expect(pointTapTrigger(screen, open, at)).toBe("Tap at 5,5");
  });

  it("compares names and ids with numbers ignored, as the map does", () => {
    const first = element("button", "Item 1", { id: "item-1" });
    const second = element("button", "Item 2", { id: "item-2", ...below(1) });
    expect(pointTapTrigger([first, second], first, at)).toBe("Tap at 5,5");
  });

  it("stays a point when another control has the same name and no id tells them apart", () => {
    const save = element("button", "Save");
    expect(pointTapTrigger([save, element("button", "Save", below(1))], save, at)).toBe("Tap at 5,5");
    const sameId = element("button", "Save", { id: "save" });
    const twin = element("button", "Save", { id: "save", ...below(1) });
    expect(pointTapTrigger([sameId, twin], sameId, at)).toBe("Tap at 5,5");
  });

  it("stays a point on plain text or background", () => {
    const screen = [element("text", "Welcome"), element("button", "Start", below(1))];
    expect(pointTapTrigger(screen, tappableAt(screen, at), at)).toBe("Tap at 5,5");
    expect(pointTapTrigger(screen, tappableAt(screen, { x: 200, y: 200 }), { x: 200, y: 200 })).toBe(
      "Tap at 200,200",
    );
  });
});
