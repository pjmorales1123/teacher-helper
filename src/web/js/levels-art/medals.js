// Flat medal and trophy art (inline SVG, no gradients) and the short milestone burst.
import { h } from "../ui.js";

const TIER = {
  bronze: { face: "#c98a52", ring: "#a26a37" },
  silver: { face: "#b9c2ce", ring: "#8f99a8" },
  gold: { face: "#e2ad38", ring: "#b98a1d" },
};
const LOCKED = { face: "#e6e9ee", ring: "#cdd3dc", ribbon: "#dde2e9", ribbon2: "#d2d8e0", glyph: "#b3bbc7" };

const GLYPH = {
  check: (c) => `<path d="M24 40 L30 46 L41 33" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  book: (c) => `<path d="M21 33 H30 a2 2 0 0 1 2 2 V48 a2 2 0 0 0-2-1.5 H21 Z M43 33 H34 a2 2 0 0 0-2 2 V48 a2 2 0 0 1 2-1.5 H43 Z" fill="${c}"/>`,
  star: (c) => `<path d="M32 28 L34.9 35.6 L43 36 L36.7 41 L38.8 49 L32 44.5 L25.2 49 L27.3 41 L21 36 L29.1 35.6 Z" fill="${c}"/>`,
  page: (c) => `<path d="M25 29 H35 L40 34 V49 H25 Z" fill="${c}"/><path d="M28 38 H37 M28 42 H37 M28 46 H34" stroke="${TIER.bronze.face}" stroke-width="1.6" stroke-linecap="round"/>`,
  bolt: (c) => `<path d="M35 27 L25 41 H32 L29 51 L40 36 H33 Z" fill="${c}"/>`,
  n3: (c) => num("3", c),
  n5: (c) => num("5", c),
  n7: (c) => num("7", c),
};
function num(n, c) {
  return `<text x="32" y="45.5" text-anchor="middle" font-family="system-ui, sans-serif" font-size="17" font-weight="800" fill="${c}">${n}</text>`;
}

/** A round medal on a ribbon. */
export function medalSvg(tier, glyph, size = 40, locked = false) {
  const t = locked ? LOCKED : TIER[tier] ?? TIER.bronze;
  const r1 = locked ? LOCKED.ribbon : "#2457a6", r2 = locked ? LOCKED.ribbon2 : "#5b80c2";
  const g = (GLYPH[glyph] ?? GLYPH.star)(locked ? LOCKED.glyph : "#ffffff");
  return `<svg class="medal-svg" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
<path d="M20 2 H31 L36 22 H27 Z" fill="${r1}"/><path d="M44 2 H33 L28 22 H37 Z" fill="${r2}"/>
<circle cx="32" cy="40" r="19" fill="${t.ring}"/><circle cx="32" cy="40" r="15.5" fill="${t.face}"/>${g}</svg>`;
}

/** A plain cup trophy. */
export function trophySvg(size = 40, locked = false) {
  const f = locked ? LOCKED.face : TIER.gold.face, d = locked ? LOCKED.ring : TIER.gold.ring;
  return `<svg class="medal-svg" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
<path d="M18 12 H10 V18 a10 10 0 0 0 10 10" fill="none" stroke="${d}" stroke-width="4"/><path d="M46 12 H54 V18 a10 10 0 0 1-10 10" fill="none" stroke="${d}" stroke-width="4"/>
<path d="M17 8 H47 V22 a15 15 0 0 1-30 0 Z" fill="${f}"/><rect x="29" y="36" width="6" height="10" fill="${d}"/>
<rect x="21" y="46" width="22" height="6" rx="1.5" fill="${d}"/><rect x="17" y="52" width="30" height="6" rx="1.5" fill="${f}"/>
${locked ? "" : `<path d="M32 13 L33.9 18 L39 18.2 L35 21.4 L36.4 26.5 L32 23.6 L27.6 26.5 L29 21.4 L25 18.2 L30.1 18 Z" fill="#ffffff"/>`}</svg>`;
}

export const awardSvg = (m, size, locked) => (m.kind === "trophy" ? trophySvg(size, locked) : medalSvg(m.tier, m.glyph, size, locked));
export const awardEl = (m, size = 40, locked = false) => h("span", { class: "art award", html: awardSvg(m, size, locked) });

const COLORS = ["#2457a6", "#e2ad38", "#2e9e6b", "#d0594a", "#7f93b3"];
const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** About one second of flat dots from an element, once it is on screen. No sound. Skipped when the device asks for less motion. */
export function celebrate(anchor) {
  if (!anchor || still()) return;
  let tries = 0;
  const go = () => {
    if (!anchor.isConnected) { if (++tries < 120) requestAnimationFrame(go); return; }
    const r = anchor.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const layer = h("div", { class: "burst", "aria-hidden": "true" });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.35, d = 55 + Math.random() * 55;
      const p = h("i", { style: `left:${x}px;top:${y}px;background:${COLORS[i % COLORS.length]};--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d - 18)}px;${i % 3 === 0 ? "border-radius:2px;" : ""}` });
      layer.append(p);
    }
    document.body.append(layer);
    anchor.classList.add("pop");
    setTimeout(() => { layer.remove(); anchor.classList.remove("pop"); }, 1100);
  };
  requestAnimationFrame(go);
}
