import type { PixelImage } from "./image";

type RenderOptions = {
  showGrid: boolean;
  hoverIndex: number | null;
};

const LIGHT_SQUARE = "#cbd5e1";
const DARK_SQUARE = "#94a3b8";
const GRID_COLOR = "rgba(15, 23, 42, 0.3)";
const HOVER_COLOR = "#ea580c";

const bufferCanvas = document.createElement("canvas");

const renderImage = (
  canvas: HTMLCanvasElement,
  image: PixelImage,
  { showGrid, hoverIndex }: RenderOptions,
) => {
  const context = canvas.getContext("2d");
  const bufferContext = bufferCanvas.getContext("2d");

  if (!context || !bufferContext) {
    return;
  }

  const { size, pixels } = image;
  const scale = canvas.width / size;

  context.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      context.fillStyle = (x + y) % 2 === 0 ? LIGHT_SQUARE : DARK_SQUARE;
      context.fillRect(x * scale, y * scale, scale, scale);
    }
  }

  if (bufferCanvas.width !== size || bufferCanvas.height !== size) {
    bufferCanvas.width = size;
    bufferCanvas.height = size;
  }

  bufferContext.putImageData(
    new ImageData(new Uint8ClampedArray(pixels.buffer), size, size),
    0,
    0,
  );
  context.imageSmoothingEnabled = false;
  context.drawImage(bufferCanvas, 0, 0, canvas.width, canvas.height);

  if (showGrid) {
    context.strokeStyle = GRID_COLOR;
    context.lineWidth = 1;
    context.beginPath();

    for (let i = 1; i < size; i++) {
      const position = i * scale + 0.5;
      context.moveTo(position, 0);
      context.lineTo(position, canvas.height);
      context.moveTo(0, position);
      context.lineTo(canvas.width, position);
    }

    context.stroke();
  }

  if (hoverIndex !== null) {
    const x = hoverIndex % size;
    const y = Math.floor(hoverIndex / size);
    context.strokeStyle = HOVER_COLOR;
    context.lineWidth = 2;
    context.strokeRect(x * scale + 1, y * scale + 1, scale - 2, scale - 2);
  }
};

export default renderImage;
