import { useEffect, useRef } from 'react';

// Calls `fn` now and then every `intervalMs`, skipping ticks while the tab is hidden.
export default function usePolling(fn, intervalMs, deps = []) {
  const fnRef = useRef(fn);
  useEffect(() => { fnRef.current = fn; });

  useEffect(() => {
    let cancelled = false;
    const tick = () => { if (!cancelled && !document.hidden) fnRef.current(); };
    fnRef.current();
    const id = setInterval(tick, intervalMs);
    const onVisible = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMs, ...deps]);
}
