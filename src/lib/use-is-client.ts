import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** `false` while rendering on the server and hydrating, `true` afterwards. Avoids hydration mismatches. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
