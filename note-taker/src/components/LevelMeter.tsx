import useLevels from "../helpers/levels";
import type { Channel } from "../helpers/transcript";

type Props = {
  channel: Channel;
  label: string;
};

const LEVEL_SCALE = 8;

const LevelMeter = ({ channel, label }: Props) => {
  const levels = useLevels();
  const { rms, speaking } = levels[channel];
  const percent = Math.min(1, rms * LEVEL_SCALE) * 100;

  return (
    <div className="flex items-center gap-1" title={`${label} level`}>
      <span className="font-bold text-sm text-slate-900">{label}</span>
      <div className="w-20 h-3 bg-slate-100 border border-slate-900">
        <div className="h-full bg-orange-600" style={{ width: `${percent}%` }} />
      </div>
      <div
        className={`size-3 border border-slate-900 ${speaking ? "bg-orange-600" : "bg-slate-400"}`}
      />
    </div>
  );
};

export default LevelMeter;
