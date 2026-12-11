import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

// A gradient span (bg-clip-text) can't paint through split, transformed words,
// so each word inside one carries the gradient itself.
function keepGradient(words) {
  words.forEach((word) => {
    const gradient = word.parentElement?.closest(".bg-clip-text");
    if (!gradient) return;
    const keep = gradient.className
      .split(/\s+/)
      .filter((c) => /^(text-transparent|bg-clip-text|bg-gradient-|from-|via-|to-)/.test(c));
    word.classList.add(...keep);
  });
}

/**
 * Content entrance: [data-reveal-title] slides up word by word from a mask;
 * [data-reveal] items fade/rise in, staggered, as they come into view.
 * Nothing is hidden under prefers-reduced-motion.
 */
export default function useReveal(containerRef) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray("[data-reveal-title]").forEach((title) => {
          SplitText.create(title, {
            type: "words",
            mask: "words",
            wordsClass: "word",
            autoSplit: true,
            onSplit: (self) => {
              keepGradient(self.words);
              return gsap.from(self.words, {
                yPercent: 110,
                duration: 0.9,
                ease: "power4.out",
                stagger: 0.08,
                scrollTrigger: { trigger: title, start: "top 85%", once: true },
              });
            },
          });
        });

        gsap.set("[data-reveal]", { autoAlpha: 0, y: 40 });
        ScrollTrigger.batch("[data-reveal]", {
          start: "top 88%",
          once: true,
          onEnter: (els) =>
            gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.07, overwrite: true }),
        });
      });
      return () => mm.revert();
    },
    { scope: containerRef }
  );
}
