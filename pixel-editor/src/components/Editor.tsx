import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import { hexToColor } from "../helpers/colors";
import type { EditHistory } from "../helpers/history";
import { getIndex, isInside, type PixelImage } from "../helpers/image";
import renderImage from "../helpers/renderer";
import tools, {
  type Tool,
  type ToolContext,
  type ToolName,
} from "../helpers/tools";

type Props = {
  imageRef: RefObject<PixelImage>;
  historyRef: RefObject<EditHistory>;
  dirtyRef: RefObject<boolean>;
  size: number;
  tool: ToolName;
  primaryColor: string;
  secondaryColor: string;
  showGrid: boolean;
  onPickColor: (color: number) => void;
  onStrokeEnd: () => void;
};

type Stroke = {
  pointerId: number;
  tool: Tool;
  context: ToolContext;
};

const Editor = ({
  imageRef,
  historyRef,
  dirtyRef,
  size,
  tool,
  primaryColor,
  secondaryColor,
  showGrid,
  onPickColor,
  onStrokeEnd,
}: Props) => {
  const [scale, setScale] = useState<number>(1);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoverIndexRef = useRef<number | null>(null);
  const strokeRef = useRef<Stroke | null>(null);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setScale(Math.max(1, Math.floor(Math.min(width, height) / size)));
    });

    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, [size]);

  useEffect(() => {
    let frame = 0;

    const render = () => {
      const canvas = canvasRef.current;

      if (canvas && dirtyRef.current) {
        renderImage(canvas, imageRef.current, {
          showGrid,
          hoverIndex: hoverIndexRef.current,
        });
        dirtyRef.current = false;
      }

      frame = requestAnimationFrame(render);
    };

    dirtyRef.current = true;
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [dirtyRef, imageRef, showGrid, size, scale]);

  const getPixel = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * size);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * size);

    return { x, y };
  };

  const updateHover = (x: number, y: number) => {
    const hoverIndex = isInside(x, y, size) ? getIndex(x, y, size) : null;

    if (hoverIndex !== hoverIndexRef.current) {
      hoverIndexRef.current = hoverIndex;
      dirtyRef.current = true;
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (strokeRef.current || (e.button !== 0 && e.button !== 2)) {
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getPixel(e);
    const stroke: Stroke = {
      pointerId: e.pointerId,
      tool: tools[tool],
      context: {
        image: imageRef.current,
        history: historyRef.current,
        color: hexToColor(e.button === 2 ? secondaryColor : primaryColor),
        pickColor: onPickColor,
      },
    };
    strokeRef.current = stroke;
    historyRef.current.beginStroke();
    stroke.tool.onDown(stroke.context, x, y);
    updateHover(x, y);
    dirtyRef.current = true;
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getPixel(e);
    const stroke = strokeRef.current;
    updateHover(x, y);

    if (!stroke || stroke.pointerId !== e.pointerId) {
      return;
    }

    stroke.tool.onMove(stroke.context, x, y);
    dirtyRef.current = true;
  };

  const onPointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    const stroke = strokeRef.current;

    if (!stroke || stroke.pointerId !== e.pointerId) {
      return;
    }

    stroke.tool.onUp(stroke.context);
    historyRef.current.endStroke();
    strokeRef.current = null;
    dirtyRef.current = true;
    onStrokeEnd();
  };

  const onPointerLeave = () => {
    hoverIndexRef.current = null;
    dirtyRef.current = true;
  };

  const onContextMenu = (e: MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
  };

  return (
    <div
      ref={containerRef}
      className="flex-1 min-h-0 p-2 flex items-center justify-center overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        width={size * scale}
        height={size * scale}
        className="[image-rendering:pixelated] shadow-xl touch-none cursor-crosshair"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerLeave}
        onContextMenu={onContextMenu}
      />
    </div>
  );
};

export default Editor;
