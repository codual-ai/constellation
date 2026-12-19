import {
  type Link,
  linkInCode,
  type Screen,
  type ScreenState,
  screenLabel,
  viewTitle,
} from "@codual/constellation-core";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { CloseIcon, PencilIcon } from "./icons.js";
import {
  codeLine,
  LINK_IN_CODE_WORDS,
  labelOf,
  linksInto,
  linksOutOf,
  overlays,
  screenStates,
  type UntriedElement,
  untriedElements,
} from "./map-facts.js";
import { firstShown, type MapModel } from "./map-model.js";
import { useMapSetup } from "./map-setup.js";
import { ModuleChoice } from "./module-choice.js";
import { pathTitle } from "./paths.js";
import { Phone } from "./phone.js";
import { ScreenActions } from "./screen-actions.js";
import { ScreenNameField } from "./screen-name-field.js";

interface ScreenPanelProps {
  model: MapModel;
  screen: Screen;
  onSelect: (screenId: string) => void;
  onClose: () => void;
  /**
   * "all" shows everything the map knows, as on the map's own page; "essentials" shows what someone working on the
   * screen needs: its module, its states and overlays, where it is in the code and the APIs it calls.
   */
  details?: "all" | "essentials";
}

/**
 * What the map knows about one screen, along the right edge of the area holding it. Escape closes it, unless it's
 * pressed while typing, as in a chat box beside the map, where it belongs to that field.
 */
export function ScreenPanel({ model, screen, onSelect, onClose, details = "all" }: ScreenPanelProps) {
  const { map } = model;
  const { renameScreen } = useMapSetup();
  const [isRenaming, setRenaming] = useState(false);
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const screenOverlays = overlays(screen);
  const isChecked = map.code !== undefined;

  // Mounted once per screen (the page keys it by screen), so focus moves here each time a screen opens, and back to
  // what opened it (a screen on the map or in the gallery) when it closes.
  useEffect(() => {
    const opener = document.activeElement;
    heading.current?.focus();
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      // The first in its path, so a field inside another component's shadow root counts too.
      if (event.key === "Escape" && !isTypingIn(event.composedPath()[0])) onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <section
      aria-labelledby={headingId}
      className="absolute inset-y-0 right-0 z-10 flex w-[420px] max-w-full flex-col border-l border-border bg-background"
    >
      <header className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h2
              id={headingId}
              ref={heading}
              tabIndex={-1}
              className={isRenaming ? "sr-only" : "truncate text-base font-semibold outline-none"}
            >
              {screenLabel(screen)}
            </h2>
            {renameScreen && !isRenaming && (
              <button
                type="button"
                onClick={() => setRenaming(true)}
                aria-label="Rename screen"
                className="grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <PencilIcon />
              </button>
            )}
          </div>
          {renameScreen && isRenaming && (
            // As tall as the name it stands in for, so nothing below moves.
            <div className="-my-[5px]">
              <ScreenNameField
                screen={screen}
                onRename={renameScreen}
                onDone={() => setRenaming(false)}
                returnTo={heading}
              />
            </div>
          )}
          <div className="mt-3 empty:hidden">
            <ScreenActions screen={screen} look="buttons" />
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mt-0.5 -mr-1.5 grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <CloseIcon />
        </button>
      </header>
      <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
        <Part title="Module">
          <ModuleChoice model={model} screen={screen} />
        </Part>
        <Part title="States">
          <Pictures screen={screen} states={screenStates(screen)} />
        </Part>
        {screenOverlays.length > 0 && (
          <Part title="Overlays">
            <Pictures screen={screen} states={screenOverlays} />
          </Part>
        )}
        {details === "all" && <Connections model={model} screen={screen} onSelect={onSelect} />}
        <Part title="Code">
          <ScreenCode screen={screen} isChecked={isChecked} />
        </Part>
        {details === "essentials" && (
          <Part title="APIs">
            {/* Kept for the APIs exploring will record for each screen; until then, there are none to list. */}
            <p className="text-sm text-muted-foreground">None recorded yet.</p>
          </Part>
        )}
      </div>
    </section>
  );
}

interface ConnectionsProps {
  model: MapModel;
  screen: Screen;
  onSelect: (screenId: string) => void;
}

/** How the screen joins the rest of the app: what leads here and on from here, its paths, and what wasn't tried. */
function Connections({ model, screen, onSelect }: ConnectionsProps) {
  const { map, byId, paths } = model;
  const untried = untriedElements(screen);
  const onPaths = paths.filter((path) => path.screens.some((each) => each.id === screen.id));
  const opensHere = screen.id === firstShown(model)?.id;
  const isChecked = map.code !== undefined;
  return (
    <>
      <Part title="Comes from">
        {opensHere && <p className="mb-1.5 text-sm text-muted-foreground">The app opens here.</p>}
        <LinkList
          links={linksInto(map, screen.id)}
          other={(link) => link.from}
          byId={byId}
          isChecked={isChecked}
          onSelect={onSelect}
          none={opensHere ? undefined : "No link found to here yet."}
        />
      </Part>
      <Part title="Leads to">
        <LinkList
          links={linksOutOf(map, screen.id)}
          other={(link) => link.to}
          byId={byId}
          isChecked={isChecked}
          onSelect={onSelect}
          none="No link found from here yet."
        />
      </Part>
      {onPaths.length > 0 && (
        <Part title="On paths">
          <ul className="space-y-1 text-sm">
            {onPaths.map((path) => (
              <li key={path.id}>{pathTitle(path)}</li>
            ))}
          </ul>
        </Part>
      )}
      {untried.length > 0 && (
        <Part title="Not tried">
          <UntriedList elements={untried} />
        </Part>
      )}
    </>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-2.5 text-xs font-medium text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}

const stateName = (screen: Screen, state: ScreenState) =>
  `${screenLabel(screen)}, ${state.kind}${state.key === "" ? "" : `: ${state.key}`}`;

function Pictures({ screen, states }: { screen: Screen; states: readonly ScreenState[] }) {
  return (
    <ul className="grid grid-cols-2 gap-4">
      {states.map((state) => (
        <li key={`${state.kind} ${state.key} ${state.image}`}>
          <figure>
            <Phone image={state.image} alt={stateName(screen, state)} isEager />
            <figcaption className="mt-2 text-xs">
              <span className="font-medium">{state.kind}</span>
              {state.key !== "" && <span className="block truncate text-muted-foreground">{state.key}</span>}
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}

function ScreenCode({ screen, isChecked }: { screen: Screen; isChecked: boolean }) {
  if (screen.source === undefined || screen.view === undefined) {
    return (
      <p className="text-sm text-muted-foreground">
        {isChecked
          ? "Not sure which view in the code draws this screen."
          : "Not checked against the code yet."}
      </p>
    );
  }
  return (
    <p className="text-sm" title={`${screen.source.file}:${screen.source.line}`}>
      In code: <span className="font-mono text-xs">{codeLine(screen.source)}</span>
      <span className="block text-xs text-muted-foreground">
        {viewTitle(screen.view)} · <span className="font-mono">{screen.view}</span>
      </span>
    </p>
  );
}

/**
 * Where the code opens the link, or that it wasn't found there, once the map has been checked against the code. A
 * link the check can't judge says nothing, so the list stays quiet.
 */
function LinkCode({ link, byId }: { link: Link; byId: MapModel["byId"] }) {
  const inCode = linkInCode(link, byId);
  if (link.source) {
    return (
      <span className="block text-xs text-muted-foreground">
        In code: <span className="font-mono">{codeLine(link.source)}</span>
      </span>
    );
  }
  if (inCode === "not checkable") return null;
  return (
    <span className="block text-xs text-muted-foreground">{upperFirst(LINK_IN_CODE_WORDS[inCode])}</span>
  );
}

const upperFirst = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

interface LinkListProps {
  links: readonly Link[];
  /** The screen at the link's other end. */
  other: (link: Link) => string;
  byId: MapModel["byId"];
  isChecked: boolean;
  onSelect: (screenId: string) => void;
  /** What to say when there are no links; nothing when undefined. */
  none: string | undefined;
}

function LinkList({ links, other, byId, isChecked, onSelect, none }: LinkListProps) {
  if (links.length === 0) return none && <p className="text-sm text-muted-foreground">{none}</p>;
  return (
    <ul className="-mx-2">
      {links.map((link) => (
        <li key={`${link.from} ${link.to} ${link.trigger}`}>
          <button
            type="button"
            onClick={() => onSelect(other(link))}
            className="w-full rounded-md px-2 py-1.5 text-left hover:bg-accent"
          >
            <span className="block text-sm font-medium">{labelOf(byId.get(other(link))) ?? other(link)}</span>
            <span className="block text-xs text-muted-foreground">{link.trigger}</span>
            {isChecked && <LinkCode link={link} byId={byId} />}
          </button>
        </li>
      ))}
    </ul>
  );
}

function UntriedList({ elements }: { elements: readonly UntriedElement[] }) {
  return (
    <ul className="space-y-1.5">
      {elements.map(({ id, name, reason }) => (
        <li key={id} className="text-sm">
          <span className="font-medium">{name}</span>
          <span className="block text-xs text-muted-foreground">{reason}</span>
        </li>
      ))}
    </ul>
  );
}

/** Fields that take typing; checkboxes, buttons and the like don't. */
const TEXT_FIELDS =
  "textarea, input:not([type]), input[type=text], input[type=search], input[type=email], input[type=url], input[type=tel], input[type=password], input[type=number]";

/** Whether `target` is somewhere to type: a text field, a text area or editable text. */
function isTypingIn(target: EventTarget | undefined): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.matches(TEXT_FIELDS);
}
