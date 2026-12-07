import { ArrowsPointingInIcon } from "@heroicons/react/24/outline";
import {
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import getSpeakerColor from "../helpers/speakerColors";
import {
  resolveSpeaker,
  type Speaker,
  type SpeakerId,
  type TranscriptState,
} from "../helpers/transcript";
import ToolButton from "./ToolButton";

type Props = {
  state: TranscriptState;
  speakers: Speaker[];
  onRename: (id: SpeakerId, label: string) => void;
  onMerge: (sourceId: SpeakerId, targetId: SpeakerId) => void;
};

const SpeakerPanel = ({ state, speakers, onRename, onMerge }: Props) => {
  const [targets, setTargets] = useState<Record<string, string>>({});
  const counts = new Map<SpeakerId, number>();

  state.segments.forEach((segment) => {
    const id = resolveSpeaker(state, segment).id;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  });

  const visible = speakers.filter(
    (speaker) => speaker.id !== "unknown" || (counts.get(speaker.id) ?? 0) > 0,
  );
  const mergeTargets = speakers.filter((speaker) => speaker.id !== "unknown");

  const onLabelBlur = (e: FocusEvent<HTMLInputElement>, speaker: Speaker) => {
    const label = e.currentTarget.value.trim();

    if (!label || label === speaker.label) {
      e.currentTarget.value = speaker.label;

      return;
    }

    onRename(speaker.id, label);
  };

  const onLabelKeyDown = (
    e: KeyboardEvent<HTMLInputElement>,
    speaker: Speaker,
  ) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();

      return;
    }

    if (e.key === "Escape") {
      e.currentTarget.value = speaker.label;
      e.currentTarget.blur();
    }
  };

  const onTargetChange = (
    e: ChangeEvent<HTMLSelectElement>,
    speaker: Speaker,
  ) => {
    const value = e.target.value;
    setTargets((prev) => ({ ...prev, [speaker.id]: value }));
  };

  const onMergeClick = (speaker: Speaker, target: Speaker | undefined) => {
    if (!target) {
      return;
    }

    if (!window.confirm(`Merge "${speaker.label}" into "${target.label}"?`)) {
      return;
    }

    onMerge(speaker.id, target.id);
  };

  return (
    <div className="w-64 bg-slate-300 p-2 overflow-y-auto flex flex-col gap-2">
      <h2 className="font-bold text-sm text-slate-900">Speakers</h2>
      {visible.length === 0 && (
        <p className="text-sm text-slate-900">No speakers yet.</p>
      )}
      {visible.map((speaker) => {
        const options = mergeTargets.filter((other) => other.id !== speaker.id);
        const target = options.find((other) => other.id === targets[speaker.id]);
        const mergeable =
          speaker.id !== "me" && speaker.id !== "unknown" && options.length > 0;

        return (
          <div key={speaker.id} className="flex flex-col gap-1">
            <div className="flex items-center gap-1">
              <div
                className={`size-4 shrink-0 border border-slate-900 ${getSpeakerColor(speaker).background}`}
              />
              <input
                key={speaker.label}
                type="text"
                title="Speaker name"
                defaultValue={speaker.label}
                onBlur={(e) => onLabelBlur(e, speaker)}
                onKeyDown={(e) => onLabelKeyDown(e, speaker)}
                className="flex-1 min-w-0 bg-slate-100 p-1 border border-slate-900 text-sm text-slate-900 focus:outline-none"
              />
              <span
                title="Segments"
                className="font-mono text-sm text-slate-900"
              >
                {counts.get(speaker.id) ?? 0}
              </span>
            </div>
            {mergeable && (
              <div className="flex items-center gap-1">
                <select
                  title="Merge into"
                  value={target?.id ?? ""}
                  onChange={(e) => onTargetChange(e, speaker)}
                  className="flex-1 min-w-0 bg-slate-100 p-1 border border-slate-900 text-sm text-slate-900 cursor-pointer focus:outline-none"
                >
                  <option value="">Merge into…</option>
                  {options.map((other) => (
                    <option key={other.id} value={other.id}>
                      {other.label}
                    </option>
                  ))}
                </select>
                <ToolButton
                  title="Merge"
                  disabled={!target}
                  onClick={() => onMergeClick(speaker, target)}
                >
                  <ArrowsPointingInIcon className="size-6" />
                </ToolButton>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default SpeakerPanel;
