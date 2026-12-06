import type { PixelImage } from "./image";

type ExportFormat = "png" | "jpeg";

const exportImage = (
  image: PixelImage,
  format: ExportFormat,
  scale: number,
) => {
  const { size, pixels } = image;
  const source = document.createElement("canvas");
  const canvas = document.createElement("canvas");
  const sourceContext = source.getContext("2d");
  const context = canvas.getContext("2d");

  if (!sourceContext || !context) {
    return;
  }

  source.width = size;
  source.height = size;
  sourceContext.putImageData(
    new ImageData(new Uint8ClampedArray(pixels.buffer), size, size),
    0,
    0,
  );

  canvas.width = size * scale;
  canvas.height = size * scale;

  if (format === "jpeg") {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  context.imageSmoothingEnabled = false;
  context.drawImage(source, 0, 0, canvas.width, canvas.height);

  canvas.toBlob((blob) => {
    if (!blob) {
      return;
    }

    const extension = format === "jpeg" ? "jpg" : "png";
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pixel-art-${size}x${size}.${extension}`;
    link.click();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }, `image/${format}`);
};

export type { ExportFormat };
export default exportImage;
