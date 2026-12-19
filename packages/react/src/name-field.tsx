import { NAME_MAX_LENGTH, shortNameSchema } from "@codual/constellation-core";
import { type RefObject, useRef, useState } from "react";

interface NameFieldProps {
  label: string;
  placeholder: string;
  /** The name it has now, selected so typing replaces it. */
  current?: string;
  onSave: (name: string) => void;
  /** Leaves the field without saving. */
  onCancel: () => void;
  /** Called instead when it's left empty, where that means something. */
  onClear?: () => void;
  /** Where focus goes after Enter or Escape. */
  returnTo?: RefObject<HTMLElement | null>;
}

/** A field for a name, typed in place: Enter or leaving it saves a new valid name, Escape doesn't. */
export function NameField({
  label,
  placeholder,
  current = "",
  onSave,
  onCancel,
  onClear = onCancel,
  returnTo,
}: NameFieldProps) {
  // The name it opened with: the field can stay open while the map is read again with another.
  const [opened] = useState(current);
  const [name, setName] = useState(opened);
  // Closing the field can also blur it, which isn't a second answer.
  const isDone = useRef(false);
  const finish = (answer: () => void) => {
    if (isDone.current) return;
    isDone.current = true;
    answer();
  };
  const save = () => {
    if (name === opened) return onCancel();
    if (name.trim() === "") return onClear();
    const parsed = shortNameSchema.safeParse(name);
    if (!parsed.success) return onCancel();
    onSave(parsed.data);
  };
  return (
    <input
      aria-label={label}
      // biome-ignore lint/a11y/noAutofocus: it opens because the person asked to type a name, so typing goes here.
      autoFocus
      value={name}
      placeholder={placeholder}
      maxLength={Math.max(NAME_MAX_LENGTH, opened.length)}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => setName(event.target.value)}
      onKeyDown={(event) => {
        // Enter and Escape here may be choosing a word while typing in another script.
        if (event.nativeEvent.isComposing) return;
        if (event.key !== "Enter" && event.key !== "Escape") return;
        // Escape here cancels the name, not the whole panel, and Enter doesn't press what focus returns to.
        event.stopPropagation();
        event.preventDefault();
        finish(event.key === "Enter" ? save : onCancel);
        returnTo?.current?.focus();
      }}
      onBlur={() => finish(save)}
      className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm"
    />
  );
}
