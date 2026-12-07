import type { Speaker } from "./transcript";

type SpeakerColor = {
  border: string;
  background: string;
};

const ME_COLOR: SpeakerColor = {
  border: "border-l-orange-600",
  background: "bg-orange-600",
};

const UNKNOWN_COLOR: SpeakerColor = {
  border: "border-l-slate-500",
  background: "bg-slate-500",
};

const SPEAKER_COLORS: SpeakerColor[] = [
  { border: "border-l-sky-600", background: "bg-sky-600" },
  { border: "border-l-emerald-600", background: "bg-emerald-600" },
  { border: "border-l-violet-600", background: "bg-violet-600" },
  { border: "border-l-rose-600", background: "bg-rose-600" },
  { border: "border-l-amber-600", background: "bg-amber-600" },
  { border: "border-l-teal-600", background: "bg-teal-600" },
  { border: "border-l-fuchsia-600", background: "bg-fuchsia-600" },
  { border: "border-l-lime-600", background: "bg-lime-600" },
];

const getSpeakerColor = (speaker: Speaker) => {
  if (speaker.id === "me") {
    return ME_COLOR;
  }

  if (speaker.id === "unknown" || speaker.colorIndex < 0) {
    return UNKNOWN_COLOR;
  }

  return SPEAKER_COLORS[speaker.colorIndex % SPEAKER_COLORS.length];
};

export type { SpeakerColor };
export { SPEAKER_COLORS };
export default getSpeakerColor;
