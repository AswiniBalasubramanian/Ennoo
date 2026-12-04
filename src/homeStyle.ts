import { useCallback, useState } from "react";

/* How Home looks, picked in Profile. The goal card stays dark in every style so its white text keeps
   at least 4.5:1 contrast, whatever photo sits under it. */
export type HomeStyle = "blue" | "white" | "gradient";

export const homeStyles: { id: HomeStyle; name: string; note: string }[] = [
  { id: "blue", name: "Blue", note: "Photo card on a blue page" },
  { id: "white", name: "White", note: "Photo card on a white page" },
  { id: "gradient", name: "Gradient", note: "No photo, blended colour" },
];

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
export const cardSkin: Record<HomeStyle, { base: string; photo: boolean; photoFilter: string; overlay: string; border: string; shadow: string }> = {
  blue: {
    base: "#0B2C8F",
    photo: true,
    photoFilter: "saturate(0.55) contrast(1.05)",
    overlay: "linear-gradient(180deg, rgba(6,34,128,0.74) 0%, rgba(4,30,118,0.8) 40%, rgba(2,24,100,0.9) 72%, rgba(1,20,84,0.96) 100%), radial-gradient(90% 50% at 90% 0%, rgba(47,212,236,0.22), transparent 70%)",
    border: "1px solid rgba(255,255,255,0.18)",
    shadow: "0 24px 44px -26px rgba(4,24,100,0.7)",
  },
  white: {
    base: "#02123F",
    photo: true,
    photoFilter: "saturate(1.05) contrast(1.05)",
    overlay: "linear-gradient(180deg, rgba(2,18,63,0.72) 0%, rgba(0,30,110,0.78) 38%, rgba(2,18,63,0.93) 78%, #02123F 100%), radial-gradient(90% 50% at 90% 0%, rgba(47,212,236,0.22), transparent 70%)",
    border: "1px solid rgba(2,18,63,0.08)",
    shadow: "0 1px 2px rgba(2,18,63,0.06), 0 14px 30px -18px rgba(2,18,63,0.35)",
  },
  gradient: {
    base: "#001A57",
    photo: false,
    photoFilter: "",
    overlay: "radial-gradient(110% 70% at 100% 0%, rgba(47,212,236,0.34), transparent 62%), radial-gradient(80% 60% at 0% 100%, rgba(22,224,160,0.16), transparent 70%), radial-gradient(120% 90% at 10% 30%, rgba(0,84,251,0.55), transparent 70%), linear-gradient(165deg, #0A2E96 0%, #04227A 45%, #001A57 75%, #00113D 100%)",
    border: "1px solid rgba(255,255,255,0.14)",
    shadow: "0 24px 44px -26px rgba(0,20,80,0.7)",
  },
};
