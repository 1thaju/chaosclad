import { useEffect, useState } from 'react';

/**
 * useReducedMotion
 * Tracks the `prefers-reduced-motion` media query live, so the hero can
 * switch strategies (scroll-scrub vs static poster) if the user changes
 * their OS setting mid-session, not just on first load.
 */
export function useReducedMotion() {
  const [prefersReduced, setPrefersReduced] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e) => setPrefersReduced(e.matches);

    // Safari < 14 only supports addListener/removeListener.
    if (mql.addEventListener) {
      mql.addEventListener('change', handleChange);
      return () => mql.removeEventListener('change', handleChange);
    }
    mql.addListener(handleChange);
    return () => mql.removeListener(handleChange);
  }, []);

  return prefersReduced;
}
