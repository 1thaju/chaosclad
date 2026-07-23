import { useEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import HeroCanvas from './components/HeroCanvas.jsx';
import NextSection from './components/NextSection.jsx';
import { useLenis } from './hooks/useLenis.js';
import { useReducedMotion } from './hooks/useReducedMotion.js';
import './App.css';

export default function App() {
  const prefersReducedMotion = useReducedMotion();

  // Smooth scrolling is disabled entirely under reduced-motion — the
  // browser's native (instant) scroll takes over, which is both more
  // accessible and cheaper on low-power devices.
  useLenis({ enabled: !prefersReducedMotion });

  // ScrollTrigger keeps internal cached measurements; a full page
  // refresh on mount guarantees they're correct after fonts/images
  // settle, and cleanup on unmount avoids leaking triggers if App
  // itself is ever unmounted (e.g. in tests or route changes).
  useEffect(() => {
    ScrollTrigger.refresh();
    return () => ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  }, []);

  return (
    <main>
      <HeroCanvas />
      <NextSection />
    </main>
  );
}
