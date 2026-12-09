const toNumber = (value: unknown, fallback: number): number => {
  if (typeof value !== "string" || value.trim() === "") return fallback;

  const n: number = Number.parseInt(value, 10);

  if (!Number.isFinite(n)) return fallback;

  return Math.max(n, 0);
};

export default toNumber;
