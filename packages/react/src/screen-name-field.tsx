import { type Screen, screenLabel } from "@codual/constellation-core";
import type { RefObject } from "react";
import { NameField } from "./name-field.js";

interface ScreenNameFieldProps {
  screen: Screen;
  onRename: (screenId: string, name: string | undefined) => void;
  onDone: () => void;
  returnTo: RefObject<HTMLElement | null>;
}

/** Renames a screen in place; left empty, the screen gets its own name back. */
export function ScreenNameField({ screen, onRename, onDone, returnTo }: ScreenNameFieldProps) {
  const rename = (name: string | undefined) => {
    onDone();
    onRename(screen.id, name);
  };
  return (
    <NameField
      label="Screen's name"
      placeholder="Its own name"
      current={screenLabel(screen)}
      onSave={rename}
      onClear={() => rename(undefined)}
      onCancel={onDone}
      returnTo={returnTo}
    />
  );
}
