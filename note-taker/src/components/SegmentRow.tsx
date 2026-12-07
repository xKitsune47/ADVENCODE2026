import {
  CheckIcon,
  PencilIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import getSpeakerColor from "../helpers/speakerColors";
import formatTime from "../helpers/time";
import type {
  Segment,
  SegmentStatus,
  Speaker,
  SpeakerId,
} from "../helpers/transcript";
import ToolButton from "./ToolButton";

type Props = {
  segment: Segment;
  speaker: Speaker;
  autoSpeakerId: SpeakerId;
  options: Speaker[];
  onReassign: (id: string, speaker: SpeakerId | null) => void;
  onEdit: (id: string, text: string) => void;
  onDelete: (id: string) => void;
};

const PLACEHOLDERS: Record<SegmentStatus, string> = {
  queued: "queued",
  transcribing: "transcribing…",
  done: "[no speech]",
  skipped: "[not transcribed]",
  failed: "[failed]",
};

const SegmentRow = ({
  segment,
  speaker,
  autoSpeakerId,
  options,
  onReassign,
  onEdit,
  onDelete,
}: Props) => {
  const [editing, setEditing] = useState<boolean>(false);
  const [draft, setDraft] = useState<string>("");
  const finishedRef = useRef<boolean>(false);
  const busy = segment.status === "queued" || segment.status === "transcribing";
  const color = getSpeakerColor(speaker);
  const choices = options.some((option) => option.id === speaker.id)
    ? options
    : [speaker, ...options];
  const showPending = segment.pending && segment.speakerOverride === null;

  const onSpeakerChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const choice = choices.find((option) => option.id === e.target.value);

    if (!choice) {
      return;
    }

    onReassign(segment.id, choice.id === autoSpeakerId ? null : choice.id);
  };

  const onStartEdit = () => {
    finishedRef.current = false;
    setDraft(segment.text);
    setEditing(true);
  };

  const onSave = () => {
    if (finishedRef.current) {
      return;
    }

    finishedRef.current = true;
    setEditing(false);
    const text = draft.trim();

    if (text !== segment.text) {
      onEdit(segment.id, text);
    }
  };

  const onCancel = () => {
    finishedRef.current = true;
    setEditing(false);
  };

  const onDraftKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSave();

      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      onCancel();
    }
  };

  const onDraftFocus = (e: FocusEvent<HTMLTextAreaElement>) => {
    const end = e.currentTarget.value.length;
    e.currentTarget.setSelectionRange(end, end);
  };

  const onButtonsMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  return (
    <div
      className={`flex flex-col gap-1 p-1 bg-slate-100 border border-slate-900 border-l-4 ${color.border}`}
    >
      <div className="flex items-center gap-2">
        <span className="font-mono text-sm text-slate-900">
          {formatTime(segment.start)}
        </span>
        <select
          title="Speaker"
          value={speaker.id}
          onChange={onSpeakerChange}
          className="bg-slate-100 p-1 border border-slate-900 text-sm text-slate-900 cursor-pointer focus:outline-none"
        >
          {choices.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
              {option.id === speaker.id && showPending ? "?" : ""}
            </option>
          ))}
        </select>
        <div
          className="flex items-center gap-1 ml-auto"
          onMouseDown={onButtonsMouseDown}
        >
          {editing ? (
            <>
              <ToolButton title="Save (Enter)" onClick={onSave}>
                <CheckIcon className="size-6" />
              </ToolButton>
              <ToolButton title="Cancel (Escape)" onClick={onCancel}>
                <XMarkIcon className="size-6" />
              </ToolButton>
            </>
          ) : (
            <ToolButton title="Edit text" disabled={busy} onClick={onStartEdit}>
              <PencilIcon className="size-6" />
            </ToolButton>
          )}
          <ToolButton title="Delete segment" onClick={() => onDelete(segment.id)}>
            <TrashIcon className="size-6" />
          </ToolButton>
        </div>
      </div>
      {editing ? (
        <textarea
          autoFocus
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onDraftKeyDown}
          onFocus={onDraftFocus}
          onBlur={onSave}
          className="w-full resize-y bg-slate-100 p-1 border border-slate-900 text-sm text-slate-900 focus:outline-none"
        />
      ) : (
        <p
          className={`text-sm whitespace-pre-wrap ${segment.text ? "text-slate-900" : "text-slate-500"}`}
        >
          {segment.text || PLACEHOLDERS[segment.status]}
        </p>
      )}
    </div>
  );
};

export default SegmentRow;
