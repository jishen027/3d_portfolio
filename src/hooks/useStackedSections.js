import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Each boundary has its own transition, chosen by the incoming panel's
// data-transition attribute:
//   stack  — outgoing shrinks and dims; incoming card with rounded corners
//   circle — incoming revealed through a circle growing from the bottom centre;
//            outgoing pushes in slightly (zoom) and dims
//   skew   — outgoing is pushed up (parallax) and fades; incoming slides in
//            skewed and straightens
const SETTINGS = {
  desktop: { stackScale: 0.92, dim: 0.5, zoom: 1.08, push: -30, skew: 6 },
  mobile: { stackScale: 0.96, dim: 0, zoom: 1.04, push: -20, skew: 4 },
};
const RADIUS = 32;

// Incoming section, scrubbed while its panel travels from the bottom of the
// viewport to the top.
function enter(type, section, panel, v) {
  const scrollTrigger = { trigger: panel, start: "top bottom", end: "top top", scrub: true };
  if (type === "circle") {
    // Centre the circle on the bottom edge of the screen as it will be when the
    // section lands (one viewport below its top), not on the section's own
    // bottom, which for a tall section is far off screen. Sizes are in px so
    // they don't depend on the section's height.
    const at = () => `at 50% ${window.innerHeight}px`;
    const full = () => Math.ceil(Math.hypot(window.innerWidth / 2, window.innerHeight));
    // The circle only spans two screens; drop the clip once the section has
    // landed so the rest of a tall section shows (scrolling back restores it).
    return gsap
      .timeline({ scrollTrigger })
      .fromTo(
        section,
        { clipPath: () => `circle(0px ${at()})` },
        { clipPath: () => `circle(${full()}px ${at()})`, ease: "none" }
      )
      .set(section, { clipPath: "none" });
  }
  if (type === "skew") {
    return gsap.fromTo(
      section,
      { skewY: v.skew, transformOrigin: "0% 0%" },
      { skewY: 0, ease: "power2.out", scrollTrigger }
    );
  }
  return gsap.fromTo(
    section,
    { borderTopLeftRadius: RADIUS, borderTopRightRadius: RADIUS },
    { borderTopLeftRadius: 0, borderTopRightRadius: 0, ease: "none", scrollTrigger }
  );
}

// Outgoing section, while its pinned panel is covered by the next one.
function leave(type, section, v) {
  if (type === "circle") {
    // Zoom around the centre of what is on screen: a pinned tall section only
    // shows its last viewport-height.
    return {
      scale: v.zoom,
      "--dim": v.dim * 0.6,
      transformOrigin: () => `50% ${section.offsetHeight - window.innerHeight / 2}px`,
      ease: "none",
    };
  }
  if (type === "skew") {
    return { yPercent: v.push, opacity: 0.4, ease: "none" };
  }
  return { scale: v.stackScale, "--dim": v.dim, transformOrigin: "50% 100%", ease: "none" };
}

/**
 * Section transitions. Each [data-panel] wraps one section. When a panel's
 * bottom reaches the bottom of the viewport it pins while the next panel
 * scrolls up over it; the pair animates according to the next panel's
 * data-transition. Also reports which section is in the middle of the viewport.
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
          const v = ctx.conditions.desktop ? SETTINGS.desktop : SETTINGS.mobile;
          panels.forEach((panel, i) => {
            const section = panel.querySelector("[data-section]");
            const next = panels[i + 1];
            if (i > 0) enter(panel.dataset.transition, section, panel, v);
            if (!next) return;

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
              .to(section, leave(next.dataset.transition, section, v), 0);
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
