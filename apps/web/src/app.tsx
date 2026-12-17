import {
  Gallery,
  MapMessage,
  type MapModel,
  type MapSetup,
  MapSetupProvider,
  MapView,
  ScreenPanel,
} from "@codual/constellation-react";
import { mapFileUrl } from "@codual/constellation-server/routes";
import { useState } from "react";
import { startLayoutEngine } from "./layout-engine.js";
import { TopBar, type View } from "./top-bar.js";
import { type MapFile, useMapFile } from "./use-map-file.js";
import { useScreenAnchor } from "./use-screen-anchor.js";

/** The map page's pictures come from its server, and each layout runs in a worker of its own. */
const SETUP: MapSetup = { pictureUrl: mapFileUrl, startLayoutEngine };

export function App() {
  const file = useMapFile();
  const [view, setView] = useState<View>("gallery");
  return (
    <MapSetupProvider setup={SETUP}>
      <div className="flex h-dvh flex-col bg-background text-foreground">
        <TopBar model={file.kind === "ready" ? file.model : undefined} view={view} onViewChange={setView} />
        <main className="relative flex min-h-0 flex-1">
          {file.kind === "ready" ? (
            <>
              <Explorer model={file.model} view={view} onViewChange={setView} />
              {file.isStale && <StaleNotice />}
            </>
          ) : (
            <FileMessage file={file} />
          )}
        </main>
      </div>
    </MapSetupProvider>
  );
}

interface ExplorerProps {
  model: MapModel;
  view: View;
  onViewChange: (view: View) => void;
}

/** The chosen view of the map, the path picked out on it, and the panel of the screen the address names. */
function Explorer({ model, view, onViewChange }: ExplorerProps) {
  const [selectedId, select] = useScreenAnchor();
  const [pathId, setPathId] = useState<string>();
  const showPath = (id: string) => {
    setPathId(id);
    onViewChange("map");
  };
  const selected = model.map.screens.find((screen) => screen.id === selectedId);
  return (
    <>
      {view === "gallery" ? (
        <Gallery model={model} selectedId={selected?.id} onShowPath={showPath} onSelect={select} />
      ) : (
        <MapView
          model={model}
          pathId={pathId}
          onPathChange={setPathId}
          selectedId={selected?.id}
          onSelect={select}
        />
      )}
      {selected && (
        <ScreenPanel
          key={selected.id}
          model={model}
          screen={selected}
          onSelect={select}
          onClose={() => select(undefined)}
        />
      )}
    </>
  );
}

/** A quiet note that the map showing is the last one that loaded, with a way to try loading the newest again. */
function StaleNotice() {
  return (
    <p
      role="status"
      className="fixed bottom-4 left-4 z-20 rounded-lg border border-border bg-background px-3 py-2 text-xs text-muted-foreground"
    >
      Couldn't refresh the map ·{" "}
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="font-medium text-foreground underline"
      >
        Try again
      </button>
    </p>
  );
}

function FileMessage({ file }: { file: Exclude<MapFile, { kind: "ready" }> }) {
  switch (file.kind) {
    case "loading":
      return <MapMessage title="Loading the map…" />;
    case "missing":
      return (
        <MapMessage title="No map yet">
          Run <code className="font-mono text-foreground">constellation explore</code> first. The map shows up
          here as soon as it's written.
        </MapMessage>
      );
    case "failed":
      return (
        <MapMessage title="The map can't be shown">
          <p>{file.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-md border border-border px-3 py-1.5 text-foreground hover:bg-accent"
          >
            Try again
          </button>
        </MapMessage>
      );
  }
}
