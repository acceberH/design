export type GalleryItem = {
  slug: string;
  title: string;
  note: string;
  gradient: string;
  accent: string;
};

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    slug: "cold-front",
    title: "Cold Front",
    note: "Low pressure, high humidity — the air itself feels held.",
    gradient: "radial-gradient(120% 120% at 20% 20%, #bfe3f7 0%, #4c7ea3 45%, #16283a 100%)",
    accent: "#dff1fb",
  },
  {
    slug: "ember-drift",
    title: "Ember Drift",
    note: "Heat rising off asphalt, caught mid-shimmer.",
    gradient: "radial-gradient(120% 120% at 80% 20%, #ffd9a0 0%, #e2793f 45%, #401d12 100%)",
    accent: "#ffe8cc",
  },
  {
    slug: "night-tide",
    title: "Night Tide",
    note: "The moment the sky and the sea stop being two different colors.",
    gradient: "radial-gradient(130% 130% at 50% 80%, #4d5fae 0%, #1c2454 50%, #05061a 100%)",
    accent: "#dfe3ff",
  },
  {
    slug: "glass-bloom",
    title: "Glass Bloom",
    note: "Something soft, refracted through something hard.",
    gradient: "radial-gradient(120% 120% at 30% 70%, #f6d6f0 0%, #c98bc0 45%, #45264a 100%)",
    accent: "#fbe6f7",
  },
  {
    slug: "static-field",
    title: "Static Field",
    note: "Signal, mostly noise — a texture with no message.",
    gradient: "radial-gradient(120% 120% at 70% 30%, #d7e4d1 0%, #7c9a7a 45%, #1f2b1e 100%)",
    accent: "#e9f2e5",
  },
  {
    slug: "low-pressure",
    title: "Low Pressure",
    note: "The quiet right before weather changes its mind.",
    gradient: "radial-gradient(130% 130% at 50% 20%, #cfe8e6 0%, #4f8481 45%, #0f1f1e 100%)",
    accent: "#e3f5f3",
  },
];

export function getGalleryItem(slug: string) {
  return GALLERY_ITEMS.find((item) => item.slug === slug);
}

/**
 * A 1:1 intrinsic SVG of concentric rings, used as the "artwork" in the
 * shared-element demo. Geometric content (rather than a plain gradient)
 * makes the object-fit fix legible: rings stay circular when the box
 * animates from a square thumbnail to a wide hero; without object-fit,
 * a non-uniform transform would visibly stretch them into ellipses.
 */
export function gallerySvgDataUri(item: GalleryItem) {
  const rings = [0, 1, 2, 3, 4]
    .map(
      (i) =>
        `<circle cx="200" cy="200" r="${40 + i * 34}" fill="none" stroke="${item.accent}" stroke-opacity="${(0.6 - i * 0.09).toFixed(2)}" stroke-width="10" />`
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="none"/>${rings}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
