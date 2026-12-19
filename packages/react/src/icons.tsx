// The small line icons the views draw, in the text's color.

const STROKE = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** A cross: closes. */
export const CloseIcon = () => (
  <svg aria-hidden="true" width={16} height={16} strokeWidth={1.6} {...STROKE}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

/** A pencil: renames. */
export const PencilIcon = () => (
  <svg aria-hidden="true" width={14} height={14} strokeWidth={1.6} {...STROKE}>
    <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z" />
  </svg>
);

/** A small arrow pointing down: opens a menu. */
export const ChevronIcon = () => (
  <svg aria-hidden="true" width={12} height={12} strokeWidth={2} {...STROKE}>
    <path d="M7 10l5 5 5-5" />
  </svg>
);
