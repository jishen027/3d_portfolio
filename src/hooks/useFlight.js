import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Mutable state shared by the scroll driver and the plane (no re-renders). */
export const createFlight = () => ({ progress: [0, 0, 0], bp: "desktop" });

/**
 * Feeds the plane with the scroll progress of each section boundary, over the
 * same ranges as the section transitions.
 */
export default function useFlight(containerRef, flight, enabled = true) {
  useGSAP(
    () => {
      if (!enabled) return undefined;
      // Boundary k spans the incoming panel k+1 travelling from the bottom of
      // the viewport to the top. (Measuring the outgoing panel instead is off
      // by a viewport: it is the pinned element of another trigger.)
      const incoming = gsap.utils.toArray("[data-panel]").slice(1);
      incoming.forEach((panel, k) => {
        ScrollTrigger.create({
          trigger: panel,
          start: "top bottom",
          end: "top top",
          invalidateOnRefresh: true,
          // Measure after the pins in useStackedSections.
          refreshPriority: -1,
          onUpdate: (self) => {
            flight.progress[k] = self.progress;
          },
          onRefresh: (self) => {
            flight.progress[k] = self.progress;
          },
        });
      });

      const mq = window.matchMedia("(min-width: 768px)");
      const setBp = () => {
        flight.bp = mq.matches ? "desktop" : "mobile";
      };
      setBp();
      mq.addEventListener("change", setBp);
      return () => mq.removeEventListener("change", setBp);
    },
    { scope: containerRef, dependencies: [enabled] }
  );
}
