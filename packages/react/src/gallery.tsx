import {
  LOOKS_NEXT_TIME,
  missingText,
  type Screen,
  type Source,
  screenLabel,
} from "@codual/constellation-core";
import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { CappedNote } from "./capped-note.js";
import { coverState, exploredAt } from "./map-facts.js";
import type { MapModel } from "./map-model.js";
import { useMapSetup } from "./map-setup.js";
import { Menu, MenuItem } from "./menu.js";
import { NotReached } from "./not-reached.js";
import { PathCard } from "./path-card.js";
import { Phone } from "./phone.js";
import { ScreenActions } from "./screen-actions.js";
import { screenAnchor } from "./screen-anchor.js";
import { ScreenNameField } from "./screen-name-field.js";
import { isSearch, noMatchingPaths, shownPaths, shownScreens, shownUnreached } from "./search.js";
import { UnreachedResults } from "./unreached-results.js";
import { counted, timeAgo } from "./words.js";

/** How many of the missing screens' areas the closed line names; opening it lists every screen. */
const SHOWN_AREAS = 5;

interface GalleryProps {
  model: MapModel;
  selectedId: string | undefined;
  onShowPath: (pathId: string) => void;
  /** Opens a screen, from its picture or a path's steps. */
  onSelect: (screenId: string) => void;
  /** Shows only this module's screens, and no paths, which run across modules; undefined shows the whole app. */
  module?: string | undefined;
  /**
   * Shows only the screens and paths it matches, by a screen's name or module; empty shows them all. Searching the
   * whole app, with no module, also lists the screens not found yet it matches, under the results.
   */
  query?: string;
  /** Opens the code of a screen not found yet, from the search's results; without it, they have no button for it. */
  onOpenCode?: ((source: Source) => void) | undefined;
}

/**
 * The screens of the app, or of one module, that match the search, as large pictures nearest the start first; then,
 * for the whole app, the paths through them.
 */
export function Gallery({
  model,
  selectedId,
  onShowPath,
  onSelect,
  module,
  query = "",
  onOpenCode,
}: GalleryProps) {
  const { map, total } = model;
  const isSearching = isSearch(query);
  const isWholeApp = module === undefined && !isSearching;
  const screens = shownScreens(model, module, query);
  const unreached = module === undefined ? shownUnreached(map.code?.unreached ?? [], query) : [];
  const paths = shownPaths(model, query);
  const noPathsMessage = isSearching
    ? noMatchingPaths(query)
    : "No paths yet: nothing leads on from the start screen.";
  const explored = exploredAt(map);

  // A screen opened from elsewhere, such as the panel or the page's address, scrolls into view.
  useEffect(() => {
    if (selectedId !== undefined) scrollToScreen(selectedId);
  }, [selectedId]);
  // A path's step scrolls to its screen even when that screen is already the one open.
  const openStep = (screenId: string) => {
    onSelect(screenId);
    scrollToScreen(screenId);
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-[1320px] space-y-16 px-8 py-10">
        <section aria-labelledby="screens-title">
          <SectionTitle id="screens-title" title="Screens">
            {isSearching
              ? matchesText(screens.length, unreached.length, query)
              : `${counted(screens.length, "screen")} found in ${module ?? map.app.name}`}
            {!isSearching && explored && ` · updated ${timeAgo(explored)}`}
          </SectionTitle>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(184px,1fr))] gap-x-6 gap-y-10">
            {screens.map((screen) => (
              <li key={screen.id} id={screenAnchor(screen.id)} className="scroll-m-6">
                <ScreenTile
                  screen={screen}
                  isSelected={screen.id === selectedId}
                  onSelect={() => onSelect(screen.id)}
                />
              </li>
            ))}
          </ul>
          {unreached.length > 0 && <UnreachedResults screens={unreached} onOpenCode={onOpenCode} />}
        </section>
        {isWholeApp && map.code && map.code.unreached.length > 0 && (
          <section aria-label="Not on the map yet">
            <details className="rounded-lg border border-dashed border-border p-4">
              <summary className="cursor-pointer text-sm font-medium">
                {missingText(map.code, SHOWN_AREAS)} {LOOKS_NEXT_TIME}
              </summary>
              <div className="mt-4">
                <NotReached views={map.code.unreached} />
                <p className="mt-3 text-xs text-muted-foreground">Counts SwiftUI screens so far.</p>
              </div>
            </details>
          </section>
        )}
        {module === undefined && (
          <section aria-labelledby="paths-title">
            <SectionTitle id="paths-title" title="Paths">
              Ways from the start screen to where each part of the app ends, shortest first.
            </SectionTitle>
            {paths.length === 0 ? (
              <p className="text-sm text-muted-foreground">{noPathsMessage}</p>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-4">
                {paths.map((path) => (
                  <PathCard
                    key={path.id}
                    path={path}
                    modules={model.modules}
                    onShow={() => onShowPath(path.id)}
                    onSelect={openStep}
                  />
                ))}
              </div>
            )}
            <CappedNote listed={model.paths.length} total={total} isSearching={isSearching} />
          </section>
        )}
      </div>
    </div>
  );
}

/** How many screens on the map `query` matches; when none do but some not found yet do, it says so. */
function matchesText(onMap: number, unreached: number, query: string): string {
  const searched = `“${query.trim()}”`;
  if (onMap === 0 && unreached > 0)
    return `No screens on the map match ${searched}, but some not found yet do.`;
  return `${counted(onMap, "screen")} ${onMap === 1 ? "matches" : "match"} ${searched}`;
}

const scrollToScreen = (screenId: string) =>
  document.getElementById(screenAnchor(screenId))?.scrollIntoView({ block: "center" });

function SectionTitle({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <div className="mb-6">
      <h2 id={id} className="text-xl font-semibold tracking-tight">
        {title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

interface ScreenTileProps {
  screen: Screen;
  isSelected: boolean;
  onSelect: () => void;
}

function ScreenTile({ screen, isSelected, onSelect }: ScreenTileProps) {
  const { renameScreen } = useMapSetup();
  const picture = useRef<HTMLButtonElement>(null);
  const [menuAt, setMenuAt] = useState<{ x: number; y: number }>();
  const [isRenaming, setRenaming] = useState(false);
  const more = screen.states.length - 1;
  const openMenu = (event: MouseEvent) => {
    event.preventDefault();
    setMenuAt({ x: event.clientX, y: event.clientY });
  };
  return (
    <div className="group/tile relative">
      <button
        ref={picture}
        type="button"
        onClick={() => {
          setMenuAt(undefined);
          onSelect();
        }}
        onContextMenu={renameScreen && openMenu}
        aria-label={isRenaming ? screenLabel(screen) : undefined}
        aria-current={isSelected ? "true" : undefined}
        className="group block w-full text-left"
      >
        <Phone image={coverState(screen).image} alt="" isSelected={isSelected} />
        {!isRenaming && (
          <span className="mt-3 flex items-baseline justify-between gap-2">
            <span className="truncate text-sm font-medium group-hover:underline">{screenLabel(screen)}</span>
            {more > 0 && (
              <span className="shrink-0 text-[11px] text-muted-foreground">+{counted(more, "state")}</span>
            )}
          </span>
        )}
      </button>
      {isRenaming && renameScreen && (
        // As tall as the name it stands in for, so nothing below moves.
        <div className="mt-1.5 -mb-2">
          <ScreenNameField
            screen={screen}
            onRename={renameScreen}
            onDone={() => setRenaming(false)}
            returnTo={picture}
          />
        </div>
      )}
      {menuAt && (
        <Menu
          opener={picture}
          onClose={() => setMenuAt(undefined)}
          closesOnScroll
          className="fixed w-40"
          // Kept inside the window when opened near its right or bottom edge.
          style={{ left: `min(${menuAt.x}px, 100vw - 11rem)`, top: `min(${menuAt.y}px, 100vh - 4rem)` }}
        >
          <MenuItem onChoose={() => setRenaming(true)}>Rename</MenuItem>
        </Menu>
      )}
      {/* Beside the tile's button rather than in it, since a button can't hold buttons; over its phone's top corner. */}
      <div className="pointer-events-none absolute top-2.5 right-2.5 opacity-0 transition-opacity group-focus-within/tile:pointer-events-auto group-focus-within/tile:opacity-100 group-hover/tile:pointer-events-auto group-hover/tile:opacity-100">
        <ScreenActions screen={screen} look="icons" />
      </div>
    </div>
  );
}
