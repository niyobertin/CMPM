"use client";

import { useCallback, useEffect, useState } from "react";

type Store = "local" | "session";

/**
 * State kept in the browser so it survives a reload or a trip to another page.
 * It starts as `initial` (so the server and first client render match), then picks up what was saved.
 */
export function usePersistedState<T>(key: string, initial: T, store: Store = "local"): [T, (next: T) => void, boolean] {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  const area = () => (store === "local" ? window.localStorage : window.sessionStorage);

  useEffect(() => {
    try {
      const saved = area().getItem(key);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser storage can only happen after mount
      if (saved) setValue({ ...initial, ...JSON.parse(saved) });
    } catch {
      /* private mode or corrupt value: keep the default */
    }
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read once on mount
  }, [key]);

  const update = useCallback((next: T) => {
    setValue(next);
    try {
      area().setItem(key, JSON.stringify(next));
    } catch {
      /* storage full or blocked: the choice still applies for this visit */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return [value, update, ready];
}
