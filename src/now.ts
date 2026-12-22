import { createContext, useContext } from "react";

/**
 * Separate context for the wall clock. Only widgets that actually display
 * "now" (the shell's own clock, the Calendar app) subscribe to it, so the
 * once-a-second tick does not re-render every app through the System context.
 */
export const NowContext = createContext<Date>(new Date());

export function useNow(): Date {
  return useContext(NowContext);
}
