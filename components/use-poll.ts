import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

/** Loads a URL and reloads it every few seconds while the tab is visible. */
export function usePoll<T>(url: string, fallback: T, ms = 4000) {
  const [data, setData] = useState<T>(fallback);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setData(await api<T>(url));
      setError("");
      setLoaded(true);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [url]);

  useEffect(() => {
    refresh();
    const timer = setInterval(() => !document.hidden && refresh(), ms);
    return () => clearInterval(timer);
  }, [refresh, ms]);

  return { data, error, loaded, refresh };
}
