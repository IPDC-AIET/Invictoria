import { useCallback, useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import { useAutoRefresh, type UseAutoRefreshOptions } from "./useAutoRefresh";

export interface AutoRefreshKey {
  refreshKey: number;
  setRefreshKey: Dispatch<SetStateAction<number>>;
  /**
   * True while an auto-refresh is pending. Pages that show a loading spinner
   * can read and reset this to keep background refreshes silent.
   */
  autoRefreshRef: MutableRefObject<boolean>;
}

/**
 * Drop-in replacement for `const [refreshKey, setRefreshKey] = useState(0)`.
 * It automatically polls in the background every 10 seconds and when the tab
 * regains focus, without touching the page's loading/error state.
 */
export function useAutoRefreshKey(
  options: UseAutoRefreshOptions = {},
): AutoRefreshKey {
  const [refreshKey, setRefreshKeyState] = useState(0);
  const autoRefreshRef = useRef(false);

  const setRefreshKey = useCallback<Dispatch<SetStateAction<number>>>((action) => {
    autoRefreshRef.current = false;
    setRefreshKeyState(action);
  }, []);

  const silentRefresh = useCallback(() => {
    autoRefreshRef.current = true;
    setRefreshKeyState((key) => key + 1);
  }, []);

  useAutoRefresh(silentRefresh, options);

  return { refreshKey, setRefreshKey, autoRefreshRef };
}
