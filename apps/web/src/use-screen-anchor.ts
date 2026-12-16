import { SCREEN_ANCHOR_PREFIX as PREFIX } from "@codual/constellation-react";
import { useCallback, useEffect, useState } from "react";

/** The page's address for a screen, `#screen-<id>`, which links straight to its picture in the gallery. */
const screenHref = (screenId: string) => `#${PREFIX}${encodeURIComponent(screenId)}`;

/** The screen the page's address names, and the call that opens another (or none); Back returns to the last. */
export function useScreenAnchor(): [string | undefined, (screenId: string | undefined) => void] {
  const [screenId, setScreenId] = useState(screenInAddress);
  useEffect(() => {
    const follow = () => setScreenId(screenInAddress());
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  const open = useCallback((next: string | undefined) => {
    // The canvas reports its selection on every change, often the same one; only a new one is a step to go back to.
    if (next === screenInAddress()) return;
    if (next === undefined) {
      history.pushState(null, "", `${location.pathname}${location.search}`);
    } else {
      history.pushState(null, "", screenHref(next));
    }
    setScreenId(next);
  }, []);
  return [screenId, open];
}

function screenInAddress(): string | undefined {
  if (!location.hash.startsWith(`#${PREFIX}`)) return undefined;
  try {
    return decodeURIComponent(location.hash.slice(PREFIX.length + 1));
  } catch {
    return undefined;
  }
}
