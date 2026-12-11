import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Values from the design spec (docs/superpowers/specs/2026-12-11-single-page-gsap-design.md).
const DESKTOP = { scale: 0.92, dim: 0.5 };
const MOBILE = { scale: 0.96, dim: 0 };
const RADIUS = 32;

/**
 * Stacked-card transitions. Each [data-panel] wraps one section. When a
 * panel's bottom reaches the bottom of the viewport it pins; the next panel
 * scrolls up over it while the pinned section shrinks and dims.
 * Also reports which section is in the middle of the viewport.
 */
export default function useStackedSections(containerRef, onActive) {
  useGSAP(
    () => {
      const panels = gsap.utils.toArray("[data-panel]");
      panels.forEach((panel, i) => {
        panel.style.zIndex = String(i + 1);
        const section = panel.querySelector("[data-section]");
        ScrollTrigger.create({
          trigger: panel,
          start: "top center",
          end: "bottom center",
          onToggle: (self) => self.isActive && onActive?.(section.id),
        });
      });

      const mm = gsap.matchMedia();
      mm.add(
        {
          desktop: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
          mobile: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
        },
        (ctx) => {
          const v = ctx.conditions.desktop ? DESKTOP : MOBILE;
          panels.forEach((panel, i) => {
            const section = panel.querySelector("[data-section]");
            const next = panels[i + 1];

            if (i > 0) {
              // Entering card: rounded top corners flatten as it reaches the top.
              gsap.fromTo(
                section,
                { borderTopLeftRadius: RADIUS, borderTopRightRadius: RADIUS },
                {
                  borderTopLeftRadius: 0,
                  borderTopRightRadius: 0,
                  ease: "none",
                  scrollTrigger: { trigger: panel, start: "top bottom", end: "top top", scrub: true },
                }
              );
            }
            if (!next) return;

            // Outgoing card: pin, shrink and dim while the next one covers it.
            gsap
              .timeline({
                scrollTrigger: {
                  trigger: panel,
                  start: "bottom bottom",
                  end: "+=100%",
                  pin: true,
                  pinSpacing: false,
                  scrub: true,
                  invalidateOnRefresh: true,
                },
              })
              .to(section, { scale: v.scale, "--dim": v.dim, transformOrigin: "50% 100%", ease: "none" }, 0);
          });
        }
      );

      // Re-measure once 3D models, fonts and images have loaded.
      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("load", refresh);
      document.fonts?.ready.then(refresh);
      return () => {
        window.removeEventListener("load", refresh);
        mm.revert();
      };
    },
    { scope: containerRef }
  );
}
