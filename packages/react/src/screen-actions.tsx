import type { Screen } from "@codual/constellation-core";
import type { ReactNode } from "react";
import { useMapSetup } from "./map-setup.js";

/**
 * Something the app showing the map can do with a screen, such as open its code: what it does, or why it can't be
 * done for this screen, said in its place.
 */
export type ScreenAction = {
  label: string;
  /** A small picture for it, about 15 points across, drawn in the text's color. */
  icon: ReactNode;
} & ({ run(): void; unavailable?: never } | { unavailable: string; run?: never });

/** Why `action` can't be done, or undefined when it can. */
const unavailableReason = (action: ScreenAction) =>
  "unavailable" in action ? action.unavailable : undefined;

/** Does `action`, when it can be done: one that can't has no `run`. */
const runIfAvailable = (action: ScreenAction) => action.run?.();

/** The app's actions for `screen`: round icons that show over a gallery tile on hover, or labeled buttons. */
export function ScreenActions({ screen, look }: { screen: Screen; look: "icons" | "buttons" }) {
  const actions = useMapSetup().screenActions?.(screen) ?? [];
  if (actions.length === 0) return null;
  const Action = look === "icons" ? IconAction : LabeledAction;
  return (
    <div className="flex gap-2">
      {actions.map((action) => (
        <Action key={action.label} action={action} />
      ))}
    </div>
  );
}

function IconAction({ action }: { action: ScreenAction }) {
  const reason = unavailableReason(action);
  const said = reason ?? action.label;
  return (
    <button
      type="button"
      aria-label={said}
      aria-disabled={reason !== undefined}
      onClick={() => runIfAvailable(action)}
      className="group/action relative grid size-8 place-items-center rounded-full border border-border bg-background/90 text-foreground backdrop-blur aria-disabled:text-muted-foreground"
    >
      {action.icon}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-full right-0 mt-1.5 hidden whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-xs text-popover-foreground group-hover/action:block group-focus-visible/action:block"
      >
        {said}
      </span>
    </button>
  );
}

function LabeledAction({ action }: { action: ScreenAction }) {
  const reason = unavailableReason(action);
  return (
    <button
      type="button"
      title={reason}
      aria-disabled={reason !== undefined}
      onClick={() => runIfAvailable(action)}
      className="flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1.5 text-sm hover:bg-accent aria-disabled:text-muted-foreground aria-disabled:hover:bg-muted"
    >
      {action.icon}
      {action.label}
    </button>
  );
}
