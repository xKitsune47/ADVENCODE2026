type PixelImage = {
  size: number;
  pixels: Uint32Array<ArrayBuffer>;
};

const createImage = (size: number): PixelImage => {
  return { size, pixels: new Uint32Array(size * size) };
};

const getIndex = (x: number, y: number, size: number) => {
  return y * size + x;
};

const isInside = (x: number, y: number, size: number) => {
  return x >= 0 && y >= 0 && x < size && y < size;
};

export type { PixelImage };
export { createImage, getIndex, isInside };
