import { useEffect, useRef } from "react";

/**
 * Calls `follow` after each render where `value` differs from the one last followed, but not for the value it starts
 * with: the map canvas first fits that one itself, since both start together once its layout is ready.
 */
export function useOnChange<T>(value: T, follow: (value: T) => void) {
  const followed = useRef(value);
  useEffect(() => {
    if (value === followed.current) return;
    followed.current = value;
    follow(value);
  });
}
