import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import FlightLayer from "./components/FlightLayer";
import Navbar from "./components/Navbar";
import useFlight, { createFlight } from "./hooks/useFlight";
import useReveal from "./hooks/useReveal";
import useStackedSections from "./hooks/useStackedSections";
import { trackSection } from "./lib/analytics";
import { initSmoothScroll, prefersReducedMotion, scrollToSection } from "./lib/scroll";
import { sectionFromLocation } from "./lib/sections";
import { About, Contact, Hero, Projects } from "./sections";

const App = () => {
  const [active, setActive] = useState("home");
  const containerRef = useRef(null);
  // Analytics waits until a deep link has been honoured, so opening /projects
  // doesn't also count a view of the hero it scrolls past.
  const ready = useRef(false);
  const activeRef = useRef("home");

  const onActive = useCallback((id) => {
    activeRef.current = id;
    setActive(id);
    if (ready.current) trackSection(id);
  }, []);

  useEffect(() => initSmoothScroll(), []);
  useStackedSections(containerRef, onActive);

  // The plane that flies between sections (off under reduced motion).
  const flight = useMemo(createFlight, []);
  const [flying] = useState(() => !prefersReducedMotion());
  useFlight(containerRef, flight, flying);

  // Old routes (/about, /dev/projects, #contact) open at that section.
  useEffect(() => {
    const base = import.meta.env.BASE_URL;
    const target = sectionFromLocation(window.location.pathname, window.location.hash, base);
    let cancelled = false;

    const settle = async () => {
      if (document.readyState !== "complete") {
        await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
      }
      await document.fonts?.ready;
      if (cancelled) return;
      if (target) {
        ScrollTrigger.refresh();
        scrollToSection(target, { immediate: true });
        ScrollTrigger.update();
        activeRef.current = target;
        setActive(target);
      }
      window.history.replaceState(null, "", base);
      ready.current = true;
      trackSection(activeRef.current);
    };
    settle();
    return () => {
      cancelled = true;
    };
  }, []);
  useReveal(containerRef);

  return (
    <>
      <Navbar active={active} />
      {flying && <FlightLayer flight={flight} />}
      <main ref={containerRef}>
        {/* Each panel wraps one section so the pin and the section's own
            tween act on different elements. data-transition picks how the
            panel enters (see useStackedSections). */}
        <div data-panel className="stack-panel"><Hero /></div>
        <div data-panel data-transition="stack" className="stack-panel"><About /></div>
        <div data-panel data-transition="wipe" className="stack-panel"><Projects /></div>
        <div data-panel data-transition="skew" className="stack-panel"><Contact /></div>
      </main>
    </>
  );
};

export default App;
