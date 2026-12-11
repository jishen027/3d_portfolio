import { SECTIONS } from "./sections";

const tracked = new Set();

/**
 * One Matomo page view per section, the first time it becomes active, using
 * the old route paths (/, /about, …) so reports stay comparable. The /dev/
 * preview build never tracks.
 */
export function trackSection(id) {
  if (import.meta.env.BASE_URL !== "/" || !window._paq || tracked.has(id)) return;
  const section = SECTIONS.find((s) => s.id === id);
  if (!section) return;
  tracked.add(id);
  window._paq.push(["setCustomUrl", section.path]);
  window._paq.push(["setDocumentTitle", `${section.label} | Jeb Lee`]);
  window._paq.push(["trackPageView"]);
  if (tracked.size === 1) window._paq.push(["enableLinkTracking"]);
}
