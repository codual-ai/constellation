import {
  Background,
  BackgroundVariant,
  Controls,
  type FitViewOptions,
  MarkerType,
  MiniMap,
  type NodeChange,
  Panel,
  ReactFlow,
  useReactFlow,
} from "@xyflow/react";
import type { ELK } from "elkjs/lib/elk-api.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { type MapGraph, mapGraph, type ScreenNode } from "./graph.js";
import {
  gridPlacement,
  type PlacedGraph,
  type Placement,
  placedGraph,
  placeShape,
  shapeOf,
} from "./layout.js";
import { LinkArrow } from "./link-arrow.js";
import { MapMessage } from "./map-message.js";
import type { MapModel } from "./map-model.js";
import { useMapSetup } from "./map-setup.js";
import { ScreenThumb } from "./screen-thumb.js";
import { useKept } from "./use-kept.js";

const NODE_TYPES = { screen: ScreenThumb };
const EDGE_TYPES = { link: LinkArrow };
const EDGE_OPTIONS = { markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12 } };
const MIN_ZOOM = 0.05;
const PAN_MS = 300;
const FIT_OPTIONS = { padding: 0.1 };
const MINIMAP_SIZE = { width: 160, height: 110 };
// Long enough for a few hundred screens; past it the map is shown on a plain grid instead.
const LAYOUT_TIMEOUT_MS = 15_000;

/** The layout so far: none yet, or a placement, which is a plain grid when the full layout failed or took too long. */
type Layout = { kind: "placing" } | { kind: "placed"; placement: Placement; isGrid: boolean };

/** The screens and arrows to pick out, by id; the rest of the map fades. */
export interface Highlight {
  screens: ReadonlySet<string>;
  edges: ReadonlySet<string>;
}

interface MapCanvasProps {
  model: MapModel;
  highlight: Highlight | undefined;
  selectedId: string | undefined;
  onSelect: (screenId: string | undefined) => void;
}

/** The map as a tree of screens and arrows from the start screen down. */
export function MapCanvas({ model, highlight, selectedId, onSelect }: MapCanvasProps) {
  const mapped = useMemo(() => mapGraph(model), [model]);
  const layout = useLayout(mapped);
  const graph = useMemo(
    () =>
      layout.kind === "placed"
        ? pickOut(placedGraph(mapped, layout.placement), highlight, selectedId)
        : undefined,
    [mapped, layout, highlight, selectedId],
  );
  // Opened on a picked screen, the map starts there; otherwise on the path picked out, or the whole map.
  const [firstFit] = useState(() => fitOn(selectedId, highlight));
  if (layout.kind === "placing" || graph === undefined) return <MapMessage title="Laying out the map…" />;
  return (
    <ReactFlow
      aria-label="Map of the app's screens"
      nodes={graph.nodes}
      edges={graph.edges}
      nodeTypes={NODE_TYPES}
      edgeTypes={EDGE_TYPES}
      defaultEdgeOptions={EDGE_OPTIONS}
      defaultMarkerColor="var(--constellation-edge)"
      onNodesChange={(changes) => onSelect(selectionAfter(selectedId, changes))}
      onPaneClick={() => onSelect(undefined)}
      nodesDraggable={false}
      nodesConnectable={false}
      edgesFocusable={false}
      deleteKeyCode={null}
      panOnScroll
      zoomOnScroll={false}
      minZoom={MIN_ZOOM}
      colorMode="system"
      proOptions={{ hideAttribution: true }}
      fitView
      fitViewOptions={firstFit}
    >
      <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
      <Controls position="top-left" orientation="horizontal" showInteractive={false} />
      <MiniMap pannable zoomable ariaLabel="Overview of the map" style={MINIMAP_SIZE} />
      <FollowFocus highlight={highlight} screenId={selectedId} />
      {model.map.code && <CodeLegend />}
      {layout.isGrid && (
        <Panel
          position="top-center"
          className="rounded-md border border-border bg-background px-2.5 py-1 text-xs"
        >
          The full layout couldn't be made, so the screens are shown on a grid.
        </Panel>
      )}
    </ReactFlow>
  );
}

/** What each arrow's line means, once the map has been checked against the code. */
function CodeLegend() {
  return (
    <Panel
      position="bottom-left"
      className="flex flex-wrap gap-x-4 gap-y-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground"
    >
      <LegendItem label="In code" />
      <LegendItem label="Not found in code" dashes="4 3" />
      <LegendItem label="Can't be checked" dashes="1 3" />
    </Panel>
  );
}

function LegendItem({ label, dashes }: { label: string; dashes?: string }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap">
      <svg width="20" height="2" aria-hidden="true">
        <line
          x1="0"
          y1="1"
          x2="20"
          y2="1"
          stroke="var(--constellation-edge)"
          strokeWidth="1.5"
          strokeDasharray={dashes}
        />
      </svg>
      {label}
    </span>
  );
}

/**
 * Lays the map out again only when its shape changes, so a live update that adds a state or a screenshot keeps the
 * screens where they are. Until a new layout is ready, the canvas keeps showing the last one.
 */
function useLayout(graph: MapGraph): Layout {
  const next = shapeOf(graph);
  const shape = useKept(next, next.key);
  const [layout, setLayout] = useState<Layout>({ kind: "placing" });
  const setup = useMapSetup();
  useEffect(() => {
    let isCurrent = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tooLong = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("The layout took too long.")), LAYOUT_TIMEOUT_MS);
    });
    let engine: ELK | undefined;
    // Stops the engine once, whether its layout ends first or the canvas goes away first.
    const stop = () => {
      clearTimeout(timer);
      const running = engine;
      engine = undefined;
      try {
        running?.terminateWorker();
      } catch {
        // An engine laying out without a worker of its own has none to stop.
      }
    };
    const place = async () => {
      engine = setup.startLayoutEngine();
      return placeShape(shape, engine);
    };
    // An engine that can't even start, such as a worker the page may not load, falls back to the grid too.
    Promise.race([place(), tooLong])
      .then(
        (placement) => isCurrent && setLayout({ kind: "placed", placement, isGrid: false }),
        () => isCurrent && setLayout({ kind: "placed", placement: gridPlacement(shape), isGrid: true }),
      )
      .finally(stop);
    return () => {
      isCurrent = false;
      stop();
    };
  }, [shape, setup]);
  return layout;
}

/** The graph with the selected screen marked, and, when something is picked out, everything else faded. */
function pickOut(
  graph: PlacedGraph,
  highlight: Highlight | undefined,
  selectedId: string | undefined,
): PlacedGraph {
  const classOf = (isPicked: boolean | undefined) => {
    if (isPicked === undefined) return "";
    return isPicked ? "is-on-path" : "is-faded";
  };
  return {
    nodes: graph.nodes.map((node) => ({
      ...node,
      selected: node.id === selectedId,
      className: classOf(highlight?.screens.has(node.id)),
    })),
    edges: graph.edges.map((edge) => ({ ...edge, className: classOf(highlight?.edges.has(edge.id)) })),
  };
}

/** The screen selected after the canvas's own clicks and keys: Enter selects a screen, Escape lets it go. */
function selectionAfter(current: string | undefined, changes: readonly NodeChange<ScreenNode>[]) {
  let next = current;
  for (const change of changes) {
    if (change.type !== "select") continue;
    if (change.selected) next = change.id;
    else if (change.id === next) next = undefined;
  }
  return next;
}

/** Fits what is picked out, or the whole map, into view, and brings a selected screen to the middle. */
function FollowFocus({
  highlight,
  screenId,
}: {
  highlight: Highlight | undefined;
  screenId: string | undefined;
}) {
  const flow = useReactFlow<ScreenNode>();
  // The canvas first fits whatever it opened on (see `firstFit`), so this only follows what changes after.
  const opening = useRef({ highlight, screenId });
  useEffect(() => {
    if (highlight === opening.current.highlight) return;
    const nodes = highlight && [...highlight.screens].map((id) => ({ id }));
    flow.fitView({ ...FIT_OPTIONS, duration: PAN_MS, ...(nodes && { nodes }) });
  }, [highlight, flow]);
  useEffect(() => {
    const node = screenId === undefined ? undefined : flow.getNode(screenId);
    if (screenId === opening.current.screenId || node === undefined) return;
    const x = node.position.x + (node.width ?? 0) / 2;
    const y = node.position.y + (node.height ?? 0) / 2;
    flow.setCenter(x, y, { zoom: Math.max(flow.getZoom(), 1), duration: PAN_MS });
  }, [screenId, flow]);
  return null;
}

/** How the canvas first fits its view: on the picked screen, close up, or on the path picked out, or the whole map. */
function fitOn(screenId: string | undefined, highlight: Highlight | undefined): FitViewOptions {
  if (screenId !== undefined) return { ...FIT_OPTIONS, nodes: [{ id: screenId }], maxZoom: 1 };
  if (highlight !== undefined) return { ...FIT_OPTIONS, nodes: [...highlight.screens].map((id) => ({ id })) };
  return FIT_OPTIONS;
}
