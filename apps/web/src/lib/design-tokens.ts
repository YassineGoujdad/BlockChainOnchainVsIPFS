/**
 * Design-system constants shared across all components.
 * Hex values mirror the CSS variables declared in app/globals.css.
 * Tailwind class strings are written out in full so the compiler picks them up.
 */

export type ArchitectureKey = "ONCHAIN" | "IPFS" | "HYBRID";

export const ARCH_COLORS = {
  ONCHAIN: {
    primary: "#3b82f6",
    light: "#93b4fb",
    label: "On-chain",
    fullLabel: "On-chain Storage",
    text: "text-onchain-strong",
    bg: "bg-onchain-soft",
    solid: "bg-onchain",
    border: "border-onchain-line",
    ring: "ring-onchain-line",
    hoverBorder: "hover:border-onchain-line",
  },
  IPFS: {
    primary: "#0d9488",
    light: "#7fd8cc",
    label: "IPFS",
    fullLabel: "IPFS Storage",
    text: "text-ipfs-strong",
    bg: "bg-ipfs-soft",
    solid: "bg-ipfs",
    border: "border-ipfs-line",
    ring: "ring-ipfs-line",
    hoverBorder: "hover:border-ipfs-line",
  },
  HYBRID: {
    primary: "#6d28d9",
    light: "#bba3f8",
    label: "Hybrid",
    fullLabel: "Hybrid Storage",
    text: "text-hybrid-strong",
    bg: "bg-hybrid-soft",
    solid: "bg-hybrid",
    border: "border-hybrid-line",
    ring: "ring-hybrid-line",
    hoverBorder: "hover:border-hybrid-line",
  },
} as const;

/** Normalise "onchain" / "ONCHAIN" style keys to an ArchitectureKey. */
export function toArchKey(value: string): ArchitectureKey | null {
  const key = value.toUpperCase();
  return key === "ONCHAIN" || key === "IPFS" || key === "HYBRID" ? key : null;
}

/**
 * Recharts colours. Validated as a categorical set (light surface, all pairs pass CVD).
 * Upload / write = solid line, retrieval / read = dashed line of the SAME hue.
 */
export const CHART_COLORS = {
  onchain: "#3b82f6",
  onchainLight: "#6d97f5",
  ipfs: "#0d9488",
  ipfsLight: "#4fbfb1",
  hybrid: "#6d28d9",
  hybridLight: "#a585f3",
  neutral: "#8a98ab",
};

export const DASHED = "6 4";

export const TOOLTIP_STYLE = {
  backgroundColor: "#ffffff",
  border: "1px solid #e3e8ef",
  borderRadius: "10px",
  color: "#0f1b2d",
  fontSize: "12px",
  padding: "10px 12px",
  boxShadow: "0 4px 12px rgba(15,27,45,0.08), 0 16px 40px rgba(15,27,45,0.08)",
};

export const TOOLTIP_LABEL_STYLE = {
  color: "#0f1b2d",
  fontWeight: 600,
  marginBottom: 4,
};

export const TOOLTIP_CURSOR = { fill: "rgba(37,99,235,0.05)" };
export const TOOLTIP_LINE_CURSOR = { stroke: "#cfd7e2", strokeWidth: 1 };

export const GRID_STYLE = { stroke: "#edf1f6", strokeDasharray: "0", vertical: false };

export const AXIS_PROPS = {
  stroke: "#cfd7e2",
  tick: { fill: "#5b6b80", fontSize: 12 },
  tickLine: false,
  axisLine: { stroke: "#e3e8ef" },
} as const;

export const LEGEND_PROPS = {
  iconType: "circle" as const,
  iconSize: 8,
  wrapperStyle: { fontSize: 12, color: "#334155", paddingTop: 12 },
};
