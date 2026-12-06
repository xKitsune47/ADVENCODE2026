const TRANSPARENT = 0;

const PALETTE = [
  "#000000",
  "#ffffff",
  "#9ca3af",
  "#4b5563",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#14b8a6",
  "#3b82f6",
  "#6366f1",
  "#a855f7",
  "#ec4899",
  "#92400e",
  "#fca5a5",
  "#86efac",
];

const hexToColor = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);

  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
};

const colorToHex = (color: number) => {
  const r = color & 255;
  const g = (color >>> 8) & 255;
  const b = (color >>> 16) & 255;
  const hex = [r, g, b].map((value) => value.toString(16).padStart(2, "0"));

  return `#${hex.join("")}`;
};

export { TRANSPARENT, PALETTE, hexToColor, colorToHex };
