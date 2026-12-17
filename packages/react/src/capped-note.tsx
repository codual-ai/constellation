interface CappedNoteProps {
  /** How many paths are listed: the shortest, up to the page's limit. */
  listed: number;
  /** How many paths there are in all. */
  total: number;
  isSearching?: boolean;
}

/**
 * Says how many paths aren't listed, when there are more than the page shows; while searching, that only the listed
 * ones were searched.
 */
export function CappedNote({ listed, total, isSearching = false }: CappedNoteProps) {
  if (total <= listed) return null;
  return (
    <p className="px-2 pt-3 text-xs text-muted-foreground">
      {isSearching
        ? `Searched the ${listed} shortest of ${total} paths.`
        : `Showing ${listed} of ${total} paths, the shortest first.`}
    </p>
  );
}
