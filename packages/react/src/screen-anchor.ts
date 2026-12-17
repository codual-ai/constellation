/** What starts the id of each screen's element in the gallery. */
export const SCREEN_ANCHOR_PREFIX = "screen-";

/** The id of a screen's element in the gallery, so the page can scroll to it, or link straight to it. */
export const screenAnchor = (screenId: string) => `${SCREEN_ANCHOR_PREFIX}${screenId}`;
