type Channel = "mic" | "system";

type SpeakerId = "me" | "unknown" | `s${number}`;

type Speaker = {
  id: SpeakerId;
  label: string;
  colorIndex: number;
  mergedInto: SpeakerId | null;
};

type SegmentStatus = "queued" | "transcribing" | "done" | "skipped" | "failed";

type Segment = {
  id: string;
  channel: Channel;
  start: number;
  end: number;
  rawSpeaker: SpeakerId;
  speakerOverride: SpeakerId | null;
  pending: boolean;
  overlap: boolean;
  text: string;
  status: SegmentStatus;
  edited: boolean;
};

type TranscriptState = {
  segments: Segment[];
  speakers: Record<string, Speaker>;
  startedAt: number | null;
  duration: number;
};

type NewSegment = Pick<
  Segment,
  "id" | "channel" | "start" | "end" | "rawSpeaker"
>;

type TranscriptAction =
  | { type: "segment-created"; segment: NewSegment }
  | {
      type: "segment-speaker";
      id: string;
      speaker: number | null;
      pending: boolean;
      overlap: boolean;
    }
  | { type: "segment-status"; id: string; status: SegmentStatus }
  | { type: "segment-text"; id: string; text: string }
  | { type: "segments-merged"; keepId: string; dropIds: string[]; end: number }
  | { type: "segment-edited"; id: string; text: string }
  | { type: "segment-reassigned"; id: string; speaker: SpeakerId | null }
  | { type: "segment-deleted"; id: string }
  | { type: "speaker-renamed"; id: SpeakerId; label: string }
  | { type: "speakers-merged"; sourceId: SpeakerId; targetId: SpeakerId }
  | { type: "recording-started"; at: number }
  | { type: "recording-stopped"; seconds: number }
  | { type: "cleared" };

const initialTranscript: TranscriptState = {
  segments: [],
  speakers: {},
  startedAt: null,
  duration: 0,
};

const FALLBACK_SPEAKER: Speaker = {
  id: "unknown",
  label: "Unknown",
  colorIndex: -1,
  mergedInto: null,
};

const createSpeaker = (id: SpeakerId): Speaker => {
  if (id === "me") {
    return { id, label: "Me", colorIndex: -1, mergedInto: null };
  }

  if (id === "unknown") {
    return FALLBACK_SPEAKER;
  }

  const index = Number(id.slice(1));

  return {
    id,
    label: `Speaker ${index + 1}`,
    colorIndex: index,
    mergedInto: null,
  };
};

const ensureSpeaker = (
  speakers: Record<string, Speaker>,
  id: SpeakerId,
): Record<string, Speaker> => {
  if (speakers[id]) {
    return speakers;
  }

  return { ...speakers, [id]: createSpeaker(id) };
};

const followSpeaker = (
  speakers: Record<string, Speaker>,
  id: SpeakerId,
): SpeakerId => {
  const visited = new Set<SpeakerId>();
  let current = id;

  while (!visited.has(current)) {
    visited.add(current);
    const next = speakers[current]?.mergedInto;

    if (!next) {
      return current;
    }

    current = next;
  }

  return current;
};

const resolveSpeaker = (state: TranscriptState, segment: Segment): Speaker => {
  const id = followSpeaker(
    state.speakers,
    segment.speakerOverride ?? segment.rawSpeaker,
  );

  return state.speakers[id] ?? createSpeaker(id);
};

const updateSegment = (
  state: TranscriptState,
  id: string,
  update: (segment: Segment) => Segment,
): TranscriptState => {
  const index = state.segments.findIndex((segment) => segment.id === id);

  if (index === -1) {
    return state;
  }

  const segments = [...state.segments];
  segments[index] = update(segments[index]);

  return { ...state, segments };
};

const insertSegment = (segments: Segment[], segment: Segment) => {
  const index = segments.findIndex((other) => other.start > segment.start);

  if (index === -1) {
    return [...segments, segment];
  }

  return [...segments.slice(0, index), segment, ...segments.slice(index)];
};

const createSegment = (
  state: TranscriptState,
  segment: NewSegment,
): TranscriptState => {
  if (state.segments.some((other) => other.id === segment.id)) {
    return state;
  }

  return {
    ...state,
    speakers: ensureSpeaker(state.speakers, segment.rawSpeaker),
    segments: insertSegment(state.segments, {
      ...segment,
      speakerOverride: null,
      pending: false,
      overlap: false,
      text: "",
      status: "queued",
      edited: false,
    }),
  };
};

const setSegmentSpeaker = (
  state: TranscriptState,
  id: string,
  speaker: number | null,
  pending: boolean,
  overlap: boolean,
): TranscriptState => {
  if (!state.segments.some((segment) => segment.id === id)) {
    return state;
  }

  const rawSpeaker: SpeakerId = speaker === null ? "unknown" : `s${speaker}`;
  const updated = updateSegment(state, id, (segment) => ({
    ...segment,
    rawSpeaker,
    pending,
    overlap,
  }));

  return { ...updated, speakers: ensureSpeaker(updated.speakers, rawSpeaker) };
};

const mergeSegments = (
  state: TranscriptState,
  keepId: string,
  dropIds: string[],
  end: number,
): TranscriptState => {
  const keep = state.segments.find((segment) => segment.id === keepId);

  if (!keep) {
    return state;
  }

  const dropped = state.segments.filter((segment) =>
    dropIds.includes(segment.id),
  );
  const merged = [keep, ...dropped];
  const text = merged
    .map((segment) => segment.text.trim())
    .filter(Boolean)
    .join(" ");
  const edited = merged.some((segment) => segment.edited);

  return {
    ...state,
    segments: state.segments
      .filter((segment) => !dropIds.includes(segment.id))
      .map((segment) =>
        segment.id === keepId
          ? { ...segment, end: Math.max(segment.end, end), text, edited }
          : segment,
      ),
  };
};

const reassignSegment = (
  state: TranscriptState,
  id: string,
  speaker: SpeakerId | null,
): TranscriptState => {
  if (speaker !== null && !state.speakers[speaker]) {
    return state;
  }

  return updateSegment(state, id, (segment) => ({
    ...segment,
    speakerOverride: speaker,
  }));
};

const renameSpeaker = (
  state: TranscriptState,
  id: SpeakerId,
  label: string,
): TranscriptState => {
  const speaker = state.speakers[id];
  const trimmed = label.trim();

  if (!speaker || !trimmed) {
    return state;
  }

  return {
    ...state,
    speakers: { ...state.speakers, [id]: { ...speaker, label: trimmed } },
  };
};

const mergeSpeakers = (
  state: TranscriptState,
  sourceId: SpeakerId,
  targetId: SpeakerId,
): TranscriptState => {
  const source = state.speakers[sourceId];

  if (sourceId === "me" || !source || !state.speakers[targetId]) {
    return state;
  }

  const target = followSpeaker(state.speakers, targetId);

  if (target === sourceId) {
    return state;
  }

  return {
    ...state,
    speakers: {
      ...state.speakers,
      [sourceId]: { ...source, mergedInto: target },
    },
  };
};

const transcriptReducer = (
  state: TranscriptState,
  action: TranscriptAction,
): TranscriptState => {
  switch (action.type) {
    case "segment-created":
      return createSegment(state, action.segment);
    case "segment-speaker":
      return setSegmentSpeaker(
        state,
        action.id,
        action.speaker,
        action.pending,
        action.overlap,
      );
    case "segment-status":
      return updateSegment(state, action.id, (segment) => ({
        ...segment,
        status: action.status,
      }));
    case "segment-text":
      return updateSegment(state, action.id, (segment) =>
        segment.edited
          ? { ...segment, status: "done" }
          : { ...segment, text: action.text, status: "done" },
      );
    case "segments-merged":
      return mergeSegments(state, action.keepId, action.dropIds, action.end);
    case "segment-edited":
      return updateSegment(state, action.id, (segment) => ({
        ...segment,
        text: action.text,
        edited: true,
      }));
    case "segment-reassigned":
      return reassignSegment(state, action.id, action.speaker);
    case "segment-deleted":
      return {
        ...state,
        segments: state.segments.filter((segment) => segment.id !== action.id),
      };
    case "speaker-renamed":
      return renameSpeaker(state, action.id, action.label);
    case "speakers-merged":
      return mergeSpeakers(state, action.sourceId, action.targetId);
    case "recording-started":
      return { ...state, startedAt: state.startedAt ?? action.at };
    case "recording-stopped":
      return { ...state, duration: state.duration + action.seconds };
    case "cleared":
      return initialTranscript;
  }
};

export type {
  Channel,
  SpeakerId,
  Speaker,
  SegmentStatus,
  Segment,
  TranscriptState,
  NewSegment,
  TranscriptAction,
};
export { initialTranscript, resolveSpeaker };
export default transcriptReducer;
