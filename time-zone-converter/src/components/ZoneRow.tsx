import { TrashIcon } from "@heroicons/react/24/outline";
import {
  formatDate,
  formatTime,
  formatZoneName,
  getOffsetLabel,
} from "../helpers/timeZones";
import ToolButton from "./ToolButton";

type Props = {
  timeZone: string;
  date: Date;
  onRemove: () => void;
};

const ZoneRow = ({ timeZone, date, onRemove }: Props) => {
  return (
    <div className="bg-slate-300 p-2 flex flex-wrap items-center gap-4 font-mono text-sm text-slate-900">
      <span className="flex-1 font-bold">{formatZoneName(timeZone)}</span>
      <span className="text-2xl font-bold">{formatTime(date, timeZone)}</span>
      <span>{formatDate(date, timeZone)}</span>
      <span>{getOffsetLabel(date, timeZone)}</span>
      <ToolButton title="Remove time zone" onClick={onRemove}>
        <TrashIcon className="size-6" />
      </ToolButton>
    </div>
  );
};

export default ZoneRow;
