import { useCallback, useState } from "react";

/* How Home looks, picked in Profile. The goal card stays dark in every style so its white text keeps
   at least 4.5:1 contrast, whatever photo sits under it. */
export type HomeStyle = "blue" | "white" | "gradient";

export const homeStyles: { id: HomeStyle; name: string; note: string }[] = [
  { id: "blue", name: "Blue", note: "Photo card on a blue page" },
  { id: "white", name: "White", note: "Navy photo card, stat strip" },
  { id: "gradient", name: "Gradient", note: "No photo, glowing colour" },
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
export const cardSkin: Record<HomeStyle, { base: string; photo: boolean; photoFilter: string; photoBlend?: { mode: "soft-light" | "overlay" | "luminosity"; opacity: number }; blobs?: Blob[]; overlay: string; border: string; shadow: string }> = {
  /* brand-blue duotone: saturated blue, the photo as light and shadow inside it, a cyan lift top-right */
  blue: {
    base: "#052AAE",
    photo: true,
    photoFilter: "grayscale(1) contrast(1.15) brightness(0.9)",
    photoBlend: { mode: "soft-light", opacity: 0.34 },
    overlay: "radial-gradient(70% 45% at 100% 0%, rgba(92,155,255,0.32), transparent 70%), linear-gradient(170deg, #0939D2 0%, #052BB0 48%, #031F86 100%)",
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
  /* one blue family, one direction: light comes in from the top-right and settles into deep navy
     bottom-left; two soft glows of the same hue keep it alive without fighting each other */
  gradient: {
    base: "#081A5C",
    photo: false,
    photoFilter: "",
    blobs: [
      { color: "#3D7BFF", w: 300, h: 260, opacity: 0.6, right: -130, top: -130 },
      { color: "#1747E6", w: 280, h: 240, opacity: 0.45, right: -120, bottom: -110 },
    ],
    overlay: "linear-gradient(200deg, #1440CC 0%, #0E2E9E 32%, #0A2276 62%, #071857 100%)",
    border: "1px solid rgba(255,255,255,0.14)",
    shadow: "inset 0 1px 0 rgba(255,255,255,0.16), 0 24px 44px -26px rgba(0,16,70,0.75)",
  },
};
