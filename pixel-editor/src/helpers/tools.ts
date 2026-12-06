import { TRANSPARENT } from "./colors";
import type { EditHistory } from "./history";
import { getIndex, isInside, type PixelImage } from "./image";

type ToolContext = {
  image: PixelImage;
  history: EditHistory;
  color: number;
  pickColor: (color: number) => void;
};

type Tool = {
  onDown: (ctx: ToolContext, x: number, y: number) => void;
  onMove: (ctx: ToolContext, x: number, y: number) => void;
  onUp: (ctx: ToolContext) => void;
};

type ToolName = "pencil" | "eraser" | "bucket" | "eyedropper";

const drawLine = (
  ctx: ToolContext,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  color: number,
) => {
  const { image, history } = ctx;
  const dx = Math.abs(toX - fromX);
  const dy = -Math.abs(toY - fromY);
  const stepX = fromX < toX ? 1 : -1;
  const stepY = fromY < toY ? 1 : -1;
  let error = dx + dy;
  let x = fromX;
  let y = fromY;

  while (true) {
    if (isInside(x, y, image.size)) {
      history.setPixel(image, getIndex(x, y, image.size), color);
    }

    if (x === toX && y === toY) {
      return;
    }

    const doubledError = 2 * error;

    if (doubledError >= dy) {
      error += dy;
      x += stepX;
    }

    if (doubledError <= dx) {
      error += dx;
      y += stepY;
    }
  }
};

const floodFill = (ctx: ToolContext, x: number, y: number) => {
  const { image, history, color } = ctx;

  if (!isInside(x, y, image.size)) {
    return;
  }

  const targetColor = image.pixels[getIndex(x, y, image.size)];

  if (targetColor === color) {
    return;
  }

  const stack = [getIndex(x, y, image.size)];
  let index = stack.pop();

  while (index !== undefined) {
    if (image.pixels[index] === targetColor) {
      history.setPixel(image, index, color);
      const pixelX = index % image.size;
      const pixelY = Math.floor(index / image.size);

      [
        [pixelX - 1, pixelY],
        [pixelX + 1, pixelY],
        [pixelX, pixelY - 1],
        [pixelX, pixelY + 1],
      ]
        .filter(([nextX, nextY]) => isInside(nextX, nextY, image.size))
        .forEach(([nextX, nextY]) => {
          stack.push(getIndex(nextX, nextY, image.size));
        });
    }

    index = stack.pop();
  }
};

const pickColor = (ctx: ToolContext, x: number, y: number) => {
  const { image } = ctx;

  if (!isInside(x, y, image.size)) {
    return;
  }

  const color = image.pixels[getIndex(x, y, image.size)];

  if (color !== TRANSPARENT) {
    ctx.pickColor(color);
  }
};

const createLineTool = (getColor: (ctx: ToolContext) => number): Tool => {
  let lastX = 0;
  let lastY = 0;

  return {
    onDown: (ctx, x, y) => {
      drawLine(ctx, x, y, x, y, getColor(ctx));
      lastX = x;
      lastY = y;
    },
    onMove: (ctx, x, y) => {
      drawLine(ctx, lastX, lastY, x, y, getColor(ctx));
      lastX = x;
      lastY = y;
    },
    onUp: () => {},
  };
};

const pencil = createLineTool((ctx) => ctx.color);

const eraser = createLineTool(() => TRANSPARENT);

const bucket: Tool = {
  onDown: floodFill,
  onMove: () => {},
  onUp: () => {},
};

const eyedropper: Tool = {
  onDown: pickColor,
  onMove: pickColor,
  onUp: () => {},
};

const tools: Record<ToolName, Tool> = {
  pencil,
  eraser,
  bucket,
  eyedropper,
};

export type { Tool, ToolContext, ToolName };
export default tools;
