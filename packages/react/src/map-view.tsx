import { CappedNote } from "./capped-note.js";
import { edgeId } from "./graph.js";
import { type Highlight, MapCanvas } from "./map-canvas.js";
import type { MapModel } from "./map-model.js";
import { type MapPath, pathDetail, pathEnd, pathTitle, sharedStart } from "./paths.js";
import { isSearch, noMatchingPaths, shownPaths } from "./search.js";
import { useKept } from "./use-kept.js";
import { counted } from "./words.js";

interface MapViewProps extends PathMapProps {
  onPathChange: (pathId: string | undefined) => void;
}

/** The whole map as a tree, with the paths beside it; choosing a path picks it out on the map. */
export function MapView({ model, pathId, onPathChange, selectedId, onSelect }: MapViewProps) {
  return (
    <>
      <div className="w-72 shrink-0 overflow-y-auto border-r border-border p-3">
        <PathList model={model} pathId={pathId} onPathChange={onPathChange} />
      </div>
      <div className="relative flex min-w-0 flex-1">
        <PathMap model={model} pathId={pathId} selectedId={selectedId} onSelect={onSelect} />
      </div>
    </>
  );
}

interface PathListProps {
  model: MapModel;
  /** The chosen path, or undefined for the whole map. */
  pathId: string | undefined;
  onPathChange: (pathId: string | undefined) => void;
  /** Lists only the paths through a screen it matches, by name or module; empty lists them all. */
  query?: string;
}

/** The whole map and each path through it, to choose from. */
export function PathList({ model, pathId, onPathChange, query = "" }: PathListProps) {
  const isSearching = isSearch(query);
  const shown = shownPaths(model, query);
  const path = model.paths.find((each) => each.id === pathId);
  // When every path starts at the same screen, the heading says so once and each path goes by where it ends.
  const start = sharedStart(model.paths);
  const title = (each: MapPath) => (start === undefined ? pathTitle(each) : pathEnd(each));
  return (
    <nav aria-label="Paths">
      <p className="px-2 pt-1 pb-3 text-xs text-muted-foreground">
        {start === undefined ? "Paths" : `Paths from ${start}`} · {model.total}
      </p>
      <ul className="space-y-1">
        <li>
          <PathChoice
            isChosen={path === undefined}
            onChoose={() => onPathChange(undefined)}
            title="Whole map"
            detail={counted(model.map.screens.length, "screen")}
          />
        </li>
        {shown.map((each) => (
          <li key={each.id}>
            <PathChoice
              isChosen={each === path}
              onChoose={() => onPathChange(each.id)}
              title={title(each)}
              detail={pathDetail(each)}
            />
          </li>
        ))}
      </ul>
      {isSearching && shown.length === 0 && (
        <p className="px-2 pt-2 text-xs text-muted-foreground">{noMatchingPaths(query)}</p>
      )}
      <CappedNote listed={model.paths.length} total={model.total} isSearching={isSearching} />
    </nav>
  );
}

interface PathMapProps {
  model: MapModel;
  /** The path to pick out, or undefined for the whole map. */
  pathId: string | undefined;
  selectedId: string | undefined;
  onSelect: (screenId: string | undefined) => void;
}

/** The map, with the chosen path picked out on it. */
export function PathMap({ model, pathId, selectedId, onSelect }: PathMapProps) {
  const path = model.paths.find((each) => each.id === pathId);
  // The same while the path is, so a live update doesn't fit the view to it again.
  const highlight = useKept(
    path && pathHighlight(path, model.launch),
    `${path?.id}|${model.launch?.screen.id}`,
  );
  return <MapCanvas model={model} highlight={highlight} selectedId={selectedId} onSelect={onSelect} />;
}

interface PathChoiceProps {
  isChosen: boolean;
  onChoose: () => void;
  title: string;
  detail: string;
}

function PathChoice({ isChosen, onChoose, title, detail }: PathChoiceProps) {
  return (
    <button
      type="button"
      aria-pressed={isChosen}
      onClick={onChoose}
      className={`w-full rounded-lg border px-3 py-2.5 text-left ${
        isChosen ? "border-border bg-accent" : "border-transparent hover:bg-accent/60"
      }`}
    >
      <span className="block text-sm leading-snug">{title}</span>
      <span className="mt-0.5 block text-xs text-muted-foreground">{detail}</span>
    </button>
  );
}

/** A path's screens and arrows, led into by the launch screen when there is one, as on the map they start there. */
function pathHighlight(path: MapPath, launch: MapModel["launch"]): Highlight {
  const screens = path.screens.map((screen) => screen.id);
  const links = launch === undefined ? path.links : [launch.link, ...path.links];
  return {
    screens: new Set(launch === undefined ? screens : [launch.screen.id, ...screens]),
    edges: new Set(links.map(edgeId)),
  };
}
