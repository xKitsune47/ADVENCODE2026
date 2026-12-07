import { useEffect, useRef } from "react";
import {
  resolveSpeaker,
  type Speaker,
  type SpeakerId,
  type TranscriptState,
} from "../helpers/transcript";
import SegmentRow from "./SegmentRow";

type Props = {
  state: TranscriptState;
  speakers: Speaker[];
  onReassign: (id: string, speaker: SpeakerId | null) => void;
  onEdit: (id: string, text: string) => void;
  onDelete: (id: string) => void;
};

const STICK_DISTANCE = 40;

const TranscriptView = ({
  state,
  speakers,
  onReassign,
  onEdit,
  onDelete,
}: Props) => {
  const listRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef<boolean>(true);
  const options = speakers.filter((speaker) => speaker.id !== "unknown");

  const onScroll = () => {
    const list = listRef.current;

    if (!list) {
      return;
    }

    const distance = list.scrollHeight - list.scrollTop - list.clientHeight;
    stickRef.current = distance <= STICK_DISTANCE;
  };

  useEffect(() => {
    const list = listRef.current;

    if (list && stickRef.current) {
      list.scrollTop = list.scrollHeight;
    }
  }, [state.segments]);

  return (
    <div
      ref={listRef}
      onScroll={onScroll}
      className="bg-slate-300 p-2 flex-1 min-h-0 overflow-y-auto"
    >
      {state.segments.length === 0 ? (
        <p className="text-sm text-slate-900">
          Press Start to begin. Use headphones so the microphone doesn't pick
          up the meeting audio.
        </p>
      ) : (
        <div className="flex flex-col gap-1">
          {state.segments.map((segment) => (
            <SegmentRow
              key={segment.id}
              segment={segment}
              speaker={resolveSpeaker(state, segment)}
              autoSpeakerId={
                resolveSpeaker(state, { ...segment, speakerOverride: null }).id
              }
              options={options}
              onReassign={onReassign}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default TranscriptView;
