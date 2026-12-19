import { type CSSProperties, type ReactNode, type RefObject, useEffect, useEffectEvent, useRef } from "react";

interface MenuProps {
  /** What opened it: focus goes back there when it closes, and pressing it isn't a click outside. */
  opener: RefObject<HTMLElement | null>;
  onClose: () => void;
  /** Whether scrolling closes it: for one fixed in the window, which would stay behind as the page moves. */
  closesOnScroll?: boolean;
  className: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * A menu of `MenuItem`s that opens on the current one, or else the first. Arrow keys move through it, and Escape, Tab,
 * a choice or a click outside closes it.
 */
export function Menu({ opener, onClose, closesOnScroll = false, className, style, children }: MenuProps) {
  const menu = useRef<HTMLDivElement>(null);
  const close = () => {
    opener.current?.focus();
    onClose();
  };
  const closeOutside = useEffectEvent((event: Event) => {
    const target = event.target as Node;
    if (!menu.current?.contains(target) && !opener.current?.contains(target)) onClose();
  });
  useEffect(() => {
    const current =
      menu.current?.querySelector<HTMLElement>('[aria-current="true"]') ??
      menu.current?.querySelector<HTMLElement>('[role="menuitem"]');
    current?.focus();
    const onOutside = (event: Event) => closeOutside(event);
    document.addEventListener("pointerdown", onOutside);
    if (closesOnScroll) document.addEventListener("scroll", onOutside, true);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("scroll", onOutside, true);
    };
  }, [closesOnScroll]);
  return (
    <div
      ref={menu}
      role="menu"
      tabIndex={-1}
      // After the item's own click. Closing any earlier, as the click comes down, takes the item away before it gets it.
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('[role="menuitem"]')) close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          // Escape closes the menu, not the whole panel.
          event.stopPropagation();
          close();
        }
        // Moves on from what opened it.
        if (event.key === "Tab") close();
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          moveFocus(event.currentTarget, event.key === "ArrowDown" ? 1 : -1);
        }
      }}
      style={style}
      className={`z-20 max-h-80 overflow-y-auto rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg ${className}`}
    >
      {children}
    </div>
  );
}

interface MenuItemProps {
  isCurrent?: boolean;
  onChoose: () => void;
  children: ReactNode;
}

export function MenuItem({ isCurrent = false, onChoose, children }: MenuItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      aria-current={isCurrent}
      onClick={onChoose}
      className="flex h-8 w-full items-center justify-between gap-4 rounded-md px-2.5 text-left text-sm outline-none hover:bg-accent focus-visible:bg-accent"
    >
      <span className="truncate">{children}</span>
      <span className="w-3 text-center text-muted-foreground">{isCurrent ? "✓" : ""}</span>
    </button>
  );
}

/** Moves focus to the next item of `menu` in `step`'s direction, round from the last to the first. */
function moveFocus(menu: HTMLElement, step: 1 | -1) {
  const items = [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const at = items.indexOf(document.activeElement as HTMLElement);
  items[(at + step + items.length) % items.length]?.focus();
}
