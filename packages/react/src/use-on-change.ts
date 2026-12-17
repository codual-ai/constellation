import { useEffect, useRef } from "react";

/** Calls `follow` after each render where `value` differs from the one it last followed, but not for its first value. */
export function useOnChange<T>(value: T, follow: (value: T) => void) {
  const followed = useRef(value);
  useEffect(() => {
    if (value === followed.current) return;
    followed.current = value;
    follow(value);
  });
}
