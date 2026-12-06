import type { PixelImage } from "./image";

type Change = {
  index: number;
  oldColor: number;
  newColor: number;
};

const createHistory = (limit = 100) => {
  let undoStack: Change[][] = [];
  let redoStack: Change[][] = [];
  let stroke = new Map<number, Change>();

  const beginStroke = () => {
    stroke = new Map<number, Change>();
  };

  const setPixel = (image: PixelImage, index: number, color: number) => {
    const oldColor = image.pixels[index];

    if (oldColor === color) {
      return;
    }

    const change = stroke.get(index);

    if (change) {
      change.newColor = color;
    } else {
      stroke.set(index, { index, oldColor, newColor: color });
    }

    image.pixels[index] = color;
  };

  const endStroke = () => {
    const changes = [...stroke.values()].filter(
      (change) => change.oldColor !== change.newColor,
    );
    stroke = new Map<number, Change>();

    if (!changes.length) {
      return;
    }

    undoStack.push(changes);
    redoStack = [];

    if (undoStack.length > limit) {
      undoStack = undoStack.slice(-limit);
    }
  };

  const undo = (image: PixelImage) => {
    const changes = undoStack.pop();

    if (!changes) {
      return false;
    }

    changes.forEach((change) => {
      image.pixels[change.index] = change.oldColor;
    });
    redoStack.push(changes);

    return true;
  };

  const redo = (image: PixelImage) => {
    const changes = redoStack.pop();

    if (!changes) {
      return false;
    }

    changes.forEach((change) => {
      image.pixels[change.index] = change.newColor;
    });
    undoStack.push(changes);

    return true;
  };

  const canUndo = () => {
    return undoStack.length > 0;
  };

  const canRedo = () => {
    return redoStack.length > 0;
  };

  const clear = () => {
    undoStack = [];
    redoStack = [];
    stroke = new Map<number, Change>();
  };

  return {
    beginStroke,
    setPixel,
    endStroke,
    undo,
    redo,
    canUndo,
    canRedo,
    clear,
  };
};

type EditHistory = ReturnType<typeof createHistory>;

export type { EditHistory };
export default createHistory;
