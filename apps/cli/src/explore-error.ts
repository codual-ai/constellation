import type { RunnerErrorKind } from "@codual/constellation-explore";

/** Why a run couldn't go on, as a kind that stays the same whatever the message says, for a host to show. */
export type ExploreErrorKind = RunnerErrorKind | "agent-missing" | "stopped" | "other";

/** What `exploreApp` throws: the error's message, with its kind; the error it came from, if any, is its cause. */
export class ExploreError extends Error {
  override readonly name = "ExploreError";

  constructor(
    readonly kind: ExploreErrorKind,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
}

/**
 * What `work` gives, or its error as an `ExploreError`: of the kind `kindOf` reads from its message, else `other`, or
 * `stopped` once `signal` has stopped the run. One that is already an `ExploreError` keeps its kind.
 */
export async function classified<T>(
  work: Promise<T>,
  kindOf: (message: string) => RunnerErrorKind | undefined,
  signal: AbortSignal | undefined,
): Promise<T> {
  try {
    return await work;
  } catch (error) {
    if (error instanceof ExploreError) throw error;
    const message = error instanceof Error ? error.message : String(error);
    const kind = signal?.aborted === true ? "stopped" : (kindOf(message) ?? "other");
    throw new ExploreError(kind, message, { cause: error });
  }
}
