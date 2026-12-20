import { ClockIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import ToolButton from "./components/ToolButton";
import ZoneRow from "./components/ZoneRow";
import {
  LOCAL_TIME_ZONE,
  TIME_ZONES,
  formatZoneName,
  getNowValue,
  parseZonedTime,
} from "./helpers/timeZones";

const DEFAULT_TARGETS = ["UTC", "America/New_York", "Asia/Tokyo"];

const App = () => {
  const [value, setValue] = useState<string>(() =>
    getNowValue(LOCAL_TIME_ZONE),
  );
  const [source, setSource] = useState<string>(LOCAL_TIME_ZONE);
  const [targets, setTargets] = useState<string[]>(DEFAULT_TARGETS);
  const [newZone, setNewZone] = useState<string>(LOCAL_TIME_ZONE);
  const date = parseZonedTime(value, source);

  const onNow = () => {
    setValue(getNowValue(source));
  };

  const onAdd = () => {
    setTargets([...targets, newZone]);
  };

  const onRemove = (timeZone: string) => {
    setTargets(targets.filter((item) => item !== timeZone));
  };

  return (
    <div className="w-dvw h-dvh flex flex-col bg-slate-800">
      <h1 className="text-slate-200 text-center p-2 font-bold text-2xl font-mono">
        Time zone converter
      </h1>
      <div className="bg-slate-300 p-2 flex flex-wrap items-center gap-2">
        <input
          type="datetime-local"
          title="Date and time"
          value={value}
          max="9999-12-31T23:59"
          onChange={(e) => setValue(e.target.value)}
          className="bg-slate-100 p-1 border border-slate-900 text-sm font-normal text-slate-900 cursor-pointer focus:outline-none"
        />

        <label className="flex items-center gap-1 font-bold text-sm text-slate-900">
          From
          <select
            title="Source time zone"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="bg-slate-100 p-1 border border-slate-900 text-sm font-normal text-slate-900 cursor-pointer focus:outline-none"
          >
            {TIME_ZONES.map((timeZone) => (
              <option key={timeZone} value={timeZone}>
                {formatZoneName(timeZone)}
              </option>
            ))}
          </select>
        </label>

        <ToolButton title="Use current time" onClick={onNow}>
          <ClockIcon className="size-6" />
          Now
        </ToolButton>

        <div className="flex items-center gap-1">
          <select
            title="Time zone to add"
            value={newZone}
            onChange={(e) => setNewZone(e.target.value)}
            className="bg-slate-100 p-1 border border-slate-900 text-sm font-normal text-slate-900 cursor-pointer focus:outline-none"
          >
            {TIME_ZONES.map((timeZone) => (
              <option key={timeZone} value={timeZone}>
                {formatZoneName(timeZone)}
              </option>
            ))}
          </select>
          <ToolButton
            title="Add time zone"
            disabled={targets.includes(newZone)}
            onClick={onAdd}
          >
            <PlusIcon className="size-6" />
            Add
          </ToolButton>
        </div>

        {!date && (
          <span className="ml-auto text-sm text-slate-900">
            Pick a date and time
          </span>
        )}
      </div>
      <div className="p-2 flex-1 min-h-0 overflow-auto flex flex-col gap-2">
        {date &&
          targets.map((timeZone) => (
            <ZoneRow
              key={timeZone}
              timeZone={timeZone}
              date={date}
              onRemove={() => onRemove(timeZone)}
            />
          ))}
      </div>
    </div>
  );
};

export default App;
