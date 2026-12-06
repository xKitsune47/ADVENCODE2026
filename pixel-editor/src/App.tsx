import {
  ArrowDownTrayIcon,
  ArrowUturnLeftIcon,
  ArrowUturnRightIcon,
  EyeDropperIcon,
  PencilIcon,
  Squares2X2Icon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import Editor from "./components/Editor";
import { BucketIcon, EraserIcon } from "./components/icons";
import Palette from "./components/Palette";
import ToolButton from "./components/ToolButton";
import { colorToHex, TRANSPARENT } from "./helpers/colors";
import exportImage, { type ExportFormat } from "./helpers/exportImage";
import createHistory, { type EditHistory } from "./helpers/history";
import { createImage, type PixelImage } from "./helpers/image";
import type { ToolName } from "./helpers/tools";

type ToolButtonConfig = {
  name: ToolName;
  key: string;
  title: string;
  icon: ReactNode;
};

const SIZES = [16, 32, 64];
const SCALES = [1, 4, 8, 16];
const DEFAULT_SIZE = 32;

const toolButtons: ToolButtonConfig[] = [
  {
    name: "pencil",
    key: "b",
    title: "Pencil (B)",
    icon: <PencilIcon className="size-6" />,
  },
  {
    name: "eraser",
    key: "e",
    title: "Eraser (E)",
    icon: <EraserIcon className="size-6" />,
  },
  {
    name: "bucket",
    key: "g",
    title: "Fill bucket (G)",
    icon: <BucketIcon className="size-6" />,
  },
  {
    name: "eyedropper",
    key: "i",
    title: "Eyedropper (I)",
    icon: <EyeDropperIcon className="size-6" />,
  },
];

const App = () => {
  const [tool, setTool] = useState<ToolName>("pencil");
  const [primaryColor, setPrimaryColor] = useState<string>("#000000");
  const [secondaryColor, setSecondaryColor] = useState<string>("#ffffff");
  const [size, setSize] = useState<number>(DEFAULT_SIZE);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [canRedo, setCanRedo] = useState<boolean>(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [exportScale, setExportScale] = useState<number>(8);
  const imageRef = useRef<PixelImage>(createImage(DEFAULT_SIZE));
  const historyRef = useRef<EditHistory>(createHistory());
  const dirtyRef = useRef<boolean>(true);

  const updateHistoryState = () => {
    setCanUndo(historyRef.current.canUndo());
    setCanRedo(historyRef.current.canRedo());
  };

  const onUndo = () => {
    if (historyRef.current.undo(imageRef.current)) {
      dirtyRef.current = true;
    }

    updateHistoryState();
  };

  const onRedo = () => {
    if (historyRef.current.redo(imageRef.current)) {
      dirtyRef.current = true;
    }

    updateHistoryState();
  };

  const onClear = () => {
    if (!window.confirm("Clear the canvas?")) {
      return;
    }

    const history = historyRef.current;
    const image = imageRef.current;
    history.beginStroke();
    image.pixels.forEach((_, index) => {
      history.setPixel(image, index, TRANSPARENT);
    });
    history.endStroke();
    dirtyRef.current = true;
    updateHistoryState();
  };

  const onSizeChange = (e: ChangeEvent<HTMLSelectElement>) => {
    if (!window.confirm("Changing the size will clear the canvas. Continue?")) {
      return;
    }

    const newSize = Number(e.target.value);
    imageRef.current = createImage(newSize);
    historyRef.current.clear();
    dirtyRef.current = true;
    setSize(newSize);
    updateHistoryState();
  };

  const onFormatChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setExportFormat(e.target.value === "jpeg" ? "jpeg" : "png");
  };

  const onPickColor = (color: number) => {
    setPrimaryColor(colorToHex(color));
  };

  const onExport = () => {
    exportImage(imageRef.current, exportFormat, exportScale);
  };

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement
    ) {
      return;
    }

    const key = e.key.toLowerCase();

    if (e.ctrlKey || e.metaKey) {
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        onUndo();
      } else if (key === "y" || (key === "z" && e.shiftKey)) {
        e.preventDefault();
        onRedo();
      }

      return;
    }

    if (key === "#") {
      setShowGrid((prev) => !prev);

      return;
    }

    const toolButton = toolButtons.find((button) => button.key === key);

    if (toolButton) {
      setTool(toolButton.name);
    }
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      onKeyDown(e);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div className="w-dvw h-dvh flex flex-col bg-slate-800">
      <h1 className="text-slate-200 text-center p-2 font-bold text-2xl font-mono">
        Pixel editor
      </h1>
      <div className="bg-slate-300 p-2 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          {toolButtons.map((button) => (
            <ToolButton
              key={button.name}
              title={button.title}
              active={tool === button.name}
              onClick={() => setTool(button.name)}
            >
              {button.icon}
            </ToolButton>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <input
            type="color"
            title="Primary color (left click)"
            value={primaryColor}
            onChange={(e) => setPrimaryColor(e.target.value)}
            className="w-8 h-8 bg-slate-100 border border-slate-900 cursor-pointer"
          />
          <input
            type="color"
            title="Secondary color (right click)"
            value={secondaryColor}
            onChange={(e) => setSecondaryColor(e.target.value)}
            className="w-8 h-8 bg-slate-100 border border-slate-900 cursor-pointer"
          />
        </div>

        <Palette
          onSelectPrimary={setPrimaryColor}
          onSelectSecondary={setSecondaryColor}
        />

        <select
          title="Canvas size"
          value={size}
          onChange={onSizeChange}
          className="bg-slate-100 p-1 border border-slate-900 text-sm text-slate-900 cursor-pointer focus:outline-none"
        >
          {SIZES.map((option) => (
            <option key={option} value={option}>
              {option}×{option}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1">
          <ToolButton
            title="Grid (#)"
            active={showGrid}
            onClick={() => setShowGrid(!showGrid)}
          >
            <Squares2X2Icon className="size-6" />
          </ToolButton>
          <ToolButton
            title="Undo (Ctrl+Z)"
            disabled={!canUndo}
            onClick={onUndo}
          >
            <ArrowUturnLeftIcon className="size-6" />
          </ToolButton>
          <ToolButton
            title="Redo (Ctrl+Y)"
            disabled={!canRedo}
            onClick={onRedo}
          >
            <ArrowUturnRightIcon className="size-6" />
          </ToolButton>
          <ToolButton title="Clear canvas" onClick={onClear}>
            <TrashIcon className="size-6" />
          </ToolButton>
        </div>

        <div className="flex items-center gap-1 ml-auto">
          <select
            title="Export format"
            value={exportFormat}
            onChange={onFormatChange}
            className="bg-slate-100 p-1 border border-slate-900 text-sm text-slate-900 cursor-pointer focus:outline-none"
          >
            <option value="png">PNG</option>
            <option value="jpeg">JPG</option>
          </select>
          <select
            title="Export scale"
            value={exportScale}
            onChange={(e) => setExportScale(Number(e.target.value))}
            className="bg-slate-100 p-1 border border-slate-900 text-sm text-slate-900 cursor-pointer focus:outline-none"
          >
            {SCALES.map((option) => (
              <option key={option} value={option}>
                ×{option}
              </option>
            ))}
          </select>
          <ToolButton title="Export" onClick={onExport}>
            <ArrowDownTrayIcon className="size-6" />
            Export
          </ToolButton>
        </div>
      </div>
      <Editor
        imageRef={imageRef}
        historyRef={historyRef}
        dirtyRef={dirtyRef}
        size={size}
        tool={tool}
        primaryColor={primaryColor}
        secondaryColor={secondaryColor}
        showGrid={showGrid}
        onPickColor={onPickColor}
        onStrokeEnd={updateHistoryState}
      />
    </div>
  );
};

export default App;
