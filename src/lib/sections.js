// Section ids in page order. `path` is the legacy route that still deep-links here.
export const SECTIONS = [
  { id: "home", label: "Home", path: "/" },
  { id: "about", label: "About", path: "/about" },
  { id: "projects", label: "Projects", path: "/projects" },
  { id: "contact", label: "Contact", path: "/contact" },
];

/**
 * Which section a URL points at, or null for the top of the page.
 * A #hash wins over the path. `base` is Vite's BASE_URL ("/" or "/dev/").
 */
export function sectionFromLocation(pathname, hash, base) {
  const known = (id) => (SECTIONS.some((s) => s.id === id && id !== "home") ? id : null);

  const fromHash = (hash || "").replace(/^#/, "");
  if (fromHash) return known(fromHash);

  const prefix = base.endsWith("/") ? base : `${base}/`;
  if (!pathname.startsWith(prefix)) return null;
  const rest = pathname.slice(prefix.length).replace(/\/+$/, "");
  return rest ? known(rest) : null;
}
