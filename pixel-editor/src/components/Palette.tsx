import type { MouseEvent } from "react";
import { PALETTE } from "../helpers/colors";

type Props = {
  onSelectPrimary: (color: string) => void;
  onSelectSecondary: (color: string) => void;
};

const Palette = ({ onSelectPrimary, onSelectSecondary }: Props) => {
  const onContextMenu = (e: MouseEvent<HTMLButtonElement>, color: string) => {
    e.preventDefault();
    onSelectSecondary(color);
  };

  return (
    <div className="grid grid-cols-8 gap-0.5">
      {PALETTE.map((color) => (
        <button
          key={color}
          type="button"
          title={color}
          style={{ backgroundColor: color }}
          className="size-4 border border-slate-900 cursor-pointer"
          onClick={() => onSelectPrimary(color)}
          onContextMenu={(e) => onContextMenu(e, color)}
        />
      ))}
    </div>
  );
};

export default Palette;
