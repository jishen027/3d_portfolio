import { useEffect, useRef } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "../lib/scroll";

/**
 * Scroll progress (0…1) and direction (1 down, −1 up) of a range, kept in a
 * ref so 3D models can read it in useFrame without re-rendering.
 * `getTrigger` returns the element; `start`/`end` use ScrollTrigger syntax;
 * `getEndTrigger` optionally returns a different element for `end`.
 * Under reduced motion the progress stays 0.
 */
export default function useScrollProgress(getTrigger, start, end, getEndTrigger) {
  const state = useRef({ progress: 0, direction: 1 });

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const trigger = getTrigger();
    if (!trigger) return undefined;
    const st = ScrollTrigger.create({
      trigger,
      endTrigger: getEndTrigger?.() ?? trigger,
      start,
      end,
      invalidateOnRefresh: true,
      // Measure after the section pins (created by the parent's useGSAP).
      refreshPriority: -1,
      onUpdate: (self) => {
        state.current.progress = self.progress;
        state.current.direction = self.direction;
      },
      onRefresh: (self) => {
        state.current.progress = self.progress;
      },
    });
    return () => st.kill();
    // getTrigger is read once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, end]);

  return state;
}
