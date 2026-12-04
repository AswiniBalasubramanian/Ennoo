import { useCallback, useState } from "react";

/* How Home looks, picked in Profile. The goal card stays dark in every style so its white text keeps
   at least 4.5:1 contrast, whatever photo sits under it. */
export type HomeStyle = "blue" | "white" | "gradient" | "navy";

export const homeStyles: { id: HomeStyle; name: string; note: string }[] = [
  { id: "blue", name: "Blue", note: "Photo card on a blue page" },
  { id: "white", name: "White", note: "Navy photo card, stat strip" },
  { id: "gradient", name: "Gradient", note: "No photo, glowing colour" },
  { id: "navy", name: "Navy", note: "Like White, no photo" },
];

/* Soft colour blobs, blurred into each other; placed by the card edges they hug */
export type Blob = { color: string; w: number; h: number; opacity: number; left?: number; right?: number; top?: number; bottom?: number };

const KEY = "ennoo.homeStyle";
const read = (): HomeStyle => {
  try {
    const v = localStorage.getItem(KEY);
    return homeStyles.some((s) => s.id === v) ? (v as HomeStyle) : "blue";
  } catch { return "blue"; }
};

export function useHomeStyle() {
  const [style, set] = useState<HomeStyle>(read);
  const setStyle = useCallback((s: HomeStyle) => {
    set(s);
    try { localStorage.setItem(KEY, s); } catch { /* private mode: keep it for this session only */ }
  }, []);
  return [style, setStyle] as const;
}

/* The goal card's layers per style. Overlays are dark enough at their lightest point (the top) that
   a white photo pixel underneath still leaves white text above 4.5:1. */
/* photoBlend: when set, the photo sits above the colour as a black-and-white texture blended in
   (a duotone), instead of under a dark scrim; that keeps the colour clean rather than muddy. */
/* White and Navy share the white page, black wordmark and the stat strip; Navy drops the photo */
export const onWhitePage = (s: HomeStyle) => s === "white" || s === "navy";

export const cardSkin: Record<HomeStyle, { base: string; photo: boolean; photoFilter: string; photoBlend?: { mode: "soft-light" | "overlay" | "luminosity"; opacity: number }; blobs?: Blob[]; grain?: boolean; overlay: string; border: string; shadow: string }> = {
  /* brand-blue duotone: saturated blue, the photo as light and shadow inside it, a cyan lift top-right */
  blue: {
    base: "#052AA6",
    photo: true,
    // the photo shows through as bright, punchy light and shade: high contrast black-and-white, soft-light blended
    photoFilter: "grayscale(1) contrast(1.35) brightness(1.3)",
    photoBlend: { mode: "soft-light", opacity: 0.85 },
    overlay: "radial-gradient(70% 45% at 100% 0%, rgba(92,155,255,0.3), transparent 70%), linear-gradient(170deg, #0B3ED6 0%, #062DB4 48%, #042186 100%)",
    border: "1px solid rgba(255,255,255,0.22)",
    shadow: "inset 0 1px 0 rgba(255,255,255,0.28), 0 24px 44px -22px rgba(0,30,140,0.85)",
  },
  white: {
    base: "#02123F",
    photo: true,
    photoFilter: "saturate(1.05) contrast(1.05)",
    overlay: "linear-gradient(180deg, rgba(2,18,63,0.35) 0%, rgba(0,40,140,0.55) 38%, rgba(2,18,63,0.92) 78%, #02123F 100%), radial-gradient(90% 50% at 90% 0%, rgba(47,212,236,0.3), transparent 70%)",
    border: "1px solid rgba(2,18,63,0.08)",
    shadow: "0 1px 2px rgba(2,18,63,0.06), 0 14px 30px -18px rgba(2,18,63,0.35)",
  },
  /* premium midnight mesh: deep navy and saturated royal blue melted into each other, no pale tints,
     so the card reads as blue on dark blue and stands clear of the bright page. A barely-there grain
     stops banding without hazing it. The middle stays deep, so every line of text reads easily. */
  gradient: {
    base: "#061041",
    photo: false,
    photoFilter: "",
    grain: true,
    overlay: [
      "radial-gradient(60% 45% at 100% 0%, rgba(22,78,255,0.95) 0%, rgba(22,78,255,0) 100%)",
      "radial-gradient(55% 45% at 0% 20%, rgba(14,52,205,0.8) 0%, rgba(14,52,205,0) 100%)",
      "radial-gradient(65% 50% at 100% 100%, rgba(18,60,225,0.7) 0%, rgba(18,60,225,0) 100%)",
      "radial-gradient(75% 55% at 0% 100%, #040B33 0%, rgba(4,11,51,0) 100%)",
      "radial-gradient(60% 45% at 50% 50%, #081754 0%, rgba(8,23,84,0) 100%)",
      "linear-gradient(165deg, #0B1E6E 0%, #081650 55%, #050E3A 100%)",
    ].join(", "),
    border: "1px solid rgba(60,110,255,0.35)",
    shadow: "inset 0 1px 0 rgba(120,160,255,0.18), 0 28px 50px -24px rgba(2,8,48,0.85)",
  },
  /* White's card without the photo: the same navy, deepening toward the foot, with a faint blue lift top-right */
  navy: {
    base: "#02123F",
    photo: false,
    photoFilter: "",
    overlay: "radial-gradient(70% 45% at 100% 0%, rgba(26,72,220,0.45), transparent 70%), linear-gradient(180deg, #0A2470 0%, #061A58 45%, #02123F 100%)",
    border: "1px solid rgba(2,18,63,0.08)",
    shadow: "0 1px 2px rgba(2,18,63,0.06), 0 14px 30px -18px rgba(2,18,63,0.35)",
  },
};

/* fine film grain as an SVG noise tile, laid over gradients so they don't band */
export const grainUrl = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.55 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>')}")`;
