import { type Screen, shortNameSchema } from "@codual/constellation-core";
import { type ReactNode, useRef, useState } from "react";
import { ChevronIcon } from "./icons.js";
import type { MapModel } from "./map-model.js";
import { useMapSetup } from "./map-setup.js";
import { Menu, MenuItem } from "./menu.js";
import { NameField } from "./name-field.js";

/** What a screen with no module says. */
const NO_MODULE = "Unknown";

/** What's being named: a new module, or the one the screen was in when renaming began, even if it has moved since. */
type Naming = { kind: "new" } | { kind: "rename"; module: string };

/**
 * The module a screen is in, such as "Settings". When the app showing the map can save a choice, it's a button whose
 * menu lists the app's modules, renames this one, and has "New module…"; both ask for a name in place.
 */
export function ModuleChoice({ model, screen }: { model: MapModel; screen: Screen }) {
  const { setModule, renameModule } = useMapSetup();
  const module = model.modules.get(screen.id);
  const label = module ?? NO_MODULE;
  const [naming, setNaming] = useState<Naming>();
  // Takes focus back from a name field, as the button that opened it isn't there meanwhile.
  const choice = useRef<HTMLDivElement>(null);
  if (setModule === undefined) return <p className="text-sm">{label}</p>;
  const choose = (name: string) => setModule(screen.id, name);
  // A module worked out from a screen's long name can be too long to keep, so it isn't offered.
  const choosable = model.moduleChoices.filter((name) => shortNameSchema.safeParse(name).success);
  const canRename = renameModule !== undefined && module !== undefined;
  const save = (name: string) => {
    setNaming(undefined);
    if (naming?.kind === "rename") renameModule?.(naming.module, name);
    else choose(name);
  };
  return (
    <div ref={choice} tabIndex={-1} className="outline-none">
      {naming !== undefined ? (
        <NameField
          label={naming.kind === "rename" ? "Module's name" : "New module's name"}
          placeholder="Module name"
          {...(naming.kind === "rename" && { current: naming.module })}
          onSave={save}
          onCancel={() => setNaming(undefined)}
          returnTo={choice}
        />
      ) : (
        <ModuleMenu label={label}>
          {choosable.map((name) => (
            <MenuItem key={name} isCurrent={name === module} onChoose={() => choose(name)}>
              {name}
            </MenuItem>
          ))}
          {choosable.length > 0 && <hr className="my-1 border-border" />}
          {canRename && (
            <MenuItem onChoose={() => setNaming({ kind: "rename", module })}>Rename “{module}”…</MenuItem>
          )}
          <MenuItem onChoose={() => setNaming({ kind: "new" })}>New module…</MenuItem>
        </ModuleMenu>
      )}
    </div>
  );
}

/** A pill button naming the screen's module, with a menu under it. */
function ModuleMenu({ label, children }: { label: string; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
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
        <Menu
          opener={button}
          onClose={() => setOpen(false)}
          className="absolute top-full left-0 mt-1 max-w-full min-w-[200px]"
        >
          {children}
        </Menu>
      )}
    </div>
  );
}
