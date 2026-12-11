// Scrolling helpers. Task 3 swaps the body of scrollToSection for Lenis.
export function scrollToSection(id, { immediate = false } = {}) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: immediate ? "auto" : "smooth", block: "start" });
}
