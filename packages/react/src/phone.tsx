import { useState } from "react";
import { useMapSetup } from "./map-setup.js";

/** Width over height of a phone screenshot, close enough for every current phone. */
export const PHONE_ASPECT_RATIO = 9 / 19.5;

interface PhoneProps {
  /** The image's path in the map, such as `images/<sha-256>.webp`. */
  image: string;
  /** Empty when a nearby label already names the screen. */
  alt: string;
  isSelected?: boolean;
  /** Loads at once rather than when scrolled near: a panel jumps straight to any of its few pictures. */
  isEager?: boolean;
}

/** A screenshot in a phone's shape, with corners that round the same at any size; a blank phone when it's missing. */
export function Phone({ image, alt, isSelected = false, isEager = false }: PhoneProps) {
  const setup = useMapSetup();
  const url = setup.pictureUrl(image);
  // The address that failed to load, so another picture, or the same one at another address, gets its own try.
  const [missing, setMissing] = useState<string>();
  const frameClass = `block w-full rounded-[14%/6.5%] border bg-muted object-cover object-top ${
    isSelected ? "border-foreground ring-2 ring-foreground/40" : "border-border"
  }`;
  if (missing === url) {
    const named = alt === "" ? { "aria-hidden": true } : { role: "img", "aria-label": alt };
    return <div {...named} style={{ aspectRatio: PHONE_ASPECT_RATIO }} className={frameClass} />;
  }
  return (
    <img
      src={url}
      alt={alt}
      loading={isEager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onError={() => setMissing(url)}
      style={{ aspectRatio: PHONE_ASPECT_RATIO }}
      className={frameClass}
    />
  );
}
