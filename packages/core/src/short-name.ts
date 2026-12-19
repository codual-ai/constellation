import { z } from "zod";

/** The most characters a name a person gives can have. */
export const NAME_MAX_LENGTH = 60;

/** A name a person gives a screen or a module, such as "Settings": short, on one line. */
export const shortNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(NAME_MAX_LENGTH)
  .regex(/^[^\n\r]+$/);
