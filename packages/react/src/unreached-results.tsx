import type { Source } from "@codual/constellation-core";
import { codeLine } from "./map-facts.js";
import type { UnreachedMatch } from "./search.js";

interface UnreachedResultsProps {
  screens: readonly UnreachedMatch[];
  /** Opens a screen's code where it's declared; without it, the rows have no button for it. */
  onOpenCode?: ((source: Source) => void) | undefined;
}

/** The screens not found yet that a search matches, under its results: each one's name, where it is, and its code. */
export function UnreachedResults({ screens, onOpenCode }: UnreachedResultsProps) {
  return (
    <section aria-labelledby="unreached-title" className="mt-10">
      <h3 id="unreached-title" className="mb-3 text-sm font-medium">
        Not found yet · <span className="text-muted-foreground">{screens.length} match</span>
      </h3>
      <ul className="max-w-2xl divide-y divide-border rounded-lg border border-border">
        {screens.map(({ title, view }) => (
          <li
            key={`${view.view} ${view.source.file}:${view.source.line}`}
            className="flex items-center gap-3 px-3 py-2.5"
          >
            <span
              aria-hidden="true"
              className="h-10 w-5 shrink-0 rounded border border-dashed border-border"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{title}</span>
              <span
                className="block truncate font-mono text-[11px] text-muted-foreground"
                title={`${view.source.file}:${view.source.line}`}
              >
                {codeLine(view.source)}
              </span>
            </span>
            {onOpenCode && (
              <button
                type="button"
                aria-label={`Open code for ${title}, ${view.source.file}:${view.source.line}`}
                onClick={() => onOpenCode(view.source)}
                className="shrink-0 rounded-full border border-border px-3 py-1 text-xs hover:bg-accent"
              >
                Open code
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
