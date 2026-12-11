import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

let lenis = null;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Smooth wheel scrolling (Lenis) driven by GSAP's ticker so ScrollTrigger
 * stays in sync. Skipped entirely under prefers-reduced-motion.
 * Returns a cleanup function.
 */
export function initSmoothScroll() {
  if (prefersReducedMotion()) return () => {};

  lenis = new Lenis({ autoRaf: false, lerp: 0.1 });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
    lenis = null;
  };
}

/** Scroll so the section's top meets the top of the viewport. */
export function scrollToSection(id, { immediate = false } = {}) {
  const el = document.getElementById(id);
  if (!el) return;
  // A pinned panel is position: fixed, so its rect says nothing about where it
  // lives in the page. ScrollTrigger's pin-spacer stays in the flow; measure that.
  const panel = el.closest("[data-panel]") || el;
  const target = panel.parentElement?.classList.contains("pin-spacer") ? panel.parentElement : panel;
  const y = target.getBoundingClientRect().top + window.scrollY;
  if (lenis) {
    lenis.scrollTo(y, { immediate, duration: 1.4 });
  } else {
    window.scrollTo({ top: y, behavior: immediate || prefersReducedMotion() ? "auto" : "smooth" });
  }
}
