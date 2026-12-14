import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { HOLD } from "../lib/reactions";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Each boundary has its own transition, chosen by the incoming panel's
// data-transition attribute:
//   stack  — outgoing shrinks and dims; incoming card with rounded corners
//   wipe   — incoming revealed by a curtain drawn left to right; outgoing
//            slides a little to the left and dims
//   skew   — outgoing is pushed up (parallax) and fades; incoming slides in
//            skewed and straightens
const SETTINGS = {
  desktop: { stackScale: 0.92, dim: 0.5, slide: -12, push: -30, skew: 6 },
  mobile: { stackScale: 0.96, dim: 0, slide: -8, push: -20, skew: 4 },
};
const RADIUS = 32;

// Incoming section, scrubbed while its panel travels from the bottom of the
// viewport to the top.
function enter(type, section, panel, v) {
  const scrollTrigger = { trigger: panel, start: "top bottom", end: "top top", scrub: true };
  if (type === "wipe") {
    // A curtain drawn left to right. The clip is dropped once the section has
    // landed (scrolling back restores it).
    return gsap
      .timeline({ scrollTrigger })
      .fromTo(section, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power1.inOut" })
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
  if (type === "wipe") {
    return { xPercent: v.slide, "--dim": v.dim * 0.6, ease: "none" };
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

            // A [data-hold] spacer right after a panel keeps it still for HOLD
            // screens (only its 3D moves) before the next panel slides in.
            const hold = panel.nextElementSibling?.hasAttribute("data-hold") ? HOLD : 0;
            if (hold) gsap.set(panel.nextElementSibling, { height: `${hold * 100}vh` });

            gsap
              .timeline({
                scrollTrigger: {
                  trigger: panel,
                  start: "bottom bottom",
                  end: `+=${(1 + hold) * 100}%`,
                  pin: true,
                  pinSpacing: false,
                  scrub: true,
                  invalidateOnRefresh: true,
                },
              })
              .to(section, { ...leave(next.dataset.transition, section, v), duration: 1 }, hold);
            // (the timeline's first `hold` of duration is the still part)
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
