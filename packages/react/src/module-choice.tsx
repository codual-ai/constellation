import { MODULE_NAME_MAX_LENGTH, moduleNameSchema, type Screen } from "@codual/constellation-core";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { ChevronIcon } from "./icons.js";
import type { MapModel } from "./map-model.js";
import { useMapSetup } from "./map-setup.js";

/** What a screen with no module says. */
const NO_MODULE = "Unknown";

/**
 * The module a screen is in, such as "Settings". When the app showing the map can save a choice, it's a button whose
 * menu lists the app's modules and "New module…", which asks for a name in place.
 */
export function ModuleChoice({ model, screen }: { model: MapModel; screen: Screen }) {
  const { setModule } = useMapSetup();
  const module = model.modules.get(screen.id);
  const label = module ?? NO_MODULE;
  const [isNaming, setNaming] = useState(false);
  if (setModule === undefined) return <p className="text-sm">{label}</p>;
  const choose = (name: string) => setModule(screen.id, name);
  // A module worked out from a screen's long name can be too long to keep, so it isn't offered.
  const choosable = model.moduleNames.filter((name) => moduleNameSchema.safeParse(name).success);
  if (isNaming) {
    const finishNaming = (name: string | undefined) => {
      setNaming(false);
      if (name !== undefined) choose(name);
    };
    return <NewModule onDone={finishNaming} />;
  }
  return (
    <ModuleMenu label={label}>
      {choosable.map((name) => (
        <MenuItem key={name} isCurrent={name === module} onChoose={() => choose(name)}>
          {name}
        </MenuItem>
      ))}
      {choosable.length > 0 && <hr className="my-1 border-border" />}
      <MenuItem onChoose={() => setNaming(true)}>New module…</MenuItem>
    </ModuleMenu>
  );
}

/**
 * A pill button naming the screen's module, with a menu under it that opens on the current module. Arrow keys move
 * through the menu, and Escape, a click outside or a choice closes it, back to the button.
 */
function ModuleMenu({ label, children }: { label: string; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  useEffect(() => {
    if (!isOpen) return;
    const items = menu.current;
    const current =
      items?.querySelector<HTMLElement>('[aria-current="true"]') ??
      items?.querySelector<HTMLElement>('[role="menuitem"]');
    current?.focus();
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menu.current?.contains(target) && !button.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [isOpen]);
  return (
    <div className="relative">
      <button
        ref={button}
        type="button"
        aria-label={`Module: ${label}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setOpen((open) => !open)}
        className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border border-border bg-background pr-2.5 pl-3 text-sm hover:bg-accent"
      >
        <span className="truncate">{label}</span>
        <ChevronIcon />
      </button>
      {isOpen && (
        <div
          ref={menu}
          role="menu"
          tabIndex={-1}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest('[role="menuitem"]')) close();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              // Escape closes the menu, not the whole panel.
              event.stopPropagation();
              close();
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              moveFocus(event.currentTarget, event.key === "ArrowDown" ? 1 : -1);
            }
          }}
          className="absolute top-full left-0 z-20 mt-1 max-h-80 min-w-[200px] overflow-y-auto rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
        >
          {children}
        </div>
      )}
    </div>
  );
}

function MenuItem({
  isCurrent = false,
  onChoose,
  children,
}: {
  isCurrent?: boolean;
  onChoose: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      aria-current={isCurrent}
      onClick={onChoose}
      className="flex h-8 w-full items-center justify-between gap-4 rounded-md px-2.5 text-left text-sm outline-none hover:bg-accent focus-visible:bg-accent"
    >
      <span className="truncate">{children}</span>
      <span className="w-3 text-center text-muted-foreground">{isCurrent ? "✓" : ""}</span>
    </button>
  );
}

/** Moves focus to the next item of `menu` in `step`'s direction, round from the last to the first. */
function moveFocus(menu: HTMLElement, step: 1 | -1) {
  const items = [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const at = items.indexOf(document.activeElement as HTMLElement);
  items[(at + step + items.length) % items.length]?.focus();
}

/** A field for a new module's name: Enter keeps a valid name, Escape or leaving it keeps none. */
function NewModule({ onDone }: { onDone: (name: string | undefined) => void }) {
  const [name, setName] = useState("");
  const parsed = moduleNameSchema.safeParse(name);
  return (
    <input
      aria-label="New module's name"
      // biome-ignore lint/a11y/noAutofocus: it opens because the person asked to name a module, so typing goes here.
      autoFocus
      value={name}
      placeholder="Module name"
      maxLength={MODULE_NAME_MAX_LENGTH}
      onChange={(event) => setName(event.target.value)}
      onKeyDown={(event) => {
        // Enter and Escape here may be choosing a word while typing in another script.
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Enter" && parsed.success) onDone(parsed.data);
        if (event.key === "Escape") {
          // Escape here cancels the name, not the whole panel.
          event.stopPropagation();
          onDone(undefined);
        }
      }}
      onBlur={() => onDone(undefined)}
      className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm"
    />
  );
}
