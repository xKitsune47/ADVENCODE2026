import formatTime, { formatClock, formatDate, pad } from "./time";
import {
  resolveSpeaker,
  type Segment,
  type Speaker,
  type TranscriptState,
} from "./transcript";

type Paragraph = {
  start: number;
  end: number;
  speaker: Speaker;
  parts: string[];
};

const MERGE_GAP_SECONDS = 3;
const NOT_TRANSCRIBED = "_[not transcribed]_";

const getSegmentText = (segment: Segment) => {
  const text = segment.text.trim();

  if (text) {
    return text;
  }

  if (segment.status === "done" || segment.edited) {
    return null;
  }

  return NOT_TRANSCRIBED;
};

const buildParagraphs = (state: TranscriptState) => {
  const paragraphs: Paragraph[] = [];
  const segments = [...state.segments].sort((a, b) => a.start - b.start);

  segments.forEach((segment) => {
    const text = getSegmentText(segment);

    if (text === null) {
      return;
    }

    const speaker = resolveSpeaker(state, segment);
    const last = paragraphs.at(-1);
    const canMerge =
      last &&
      last.speaker.id === speaker.id &&
      segment.start - last.end < MERGE_GAP_SECONDS;

    if (!canMerge) {
      paragraphs.push({
        start: segment.start,
        end: segment.end,
        speaker,
        parts: [text],
      });

      return;
    }

    last.end = Math.max(last.end, segment.end);

    if (text !== NOT_TRANSCRIBED || last.parts.at(-1) !== NOT_TRANSCRIBED) {
      last.parts.push(text);
    }
  });

  return paragraphs;
};

const formatParagraph = ({ start, speaker, parts }: Paragraph) => {
  return `**[${formatTime(start)}] ${speaker.label}:** ${parts.join(" ")}`;
};

const buildMarkdown = (state: TranscriptState) => {
  const paragraphs = buildParagraphs(state);
  const date = new Date(state.startedAt ?? Date.now());
  const speakers = [
    ...new Set(paragraphs.map((paragraph) => paragraph.speaker.label)),
  ];
  const lines = [
    "# Meeting notes",
    "",
    `- Date: ${formatDate(date)} ${formatClock(date)}`,
    `- Duration: ${formatTime(state.duration)}`,
    `- Speakers: ${speakers.join(", ") || "none"}`,
    "",
    "## Transcript",
    "",
    ...paragraphs.flatMap((paragraph) => [formatParagraph(paragraph), ""]),
  ];

  return lines.join("\n");
};

const getFileName = (state: TranscriptState) => {
  const date = new Date(state.startedAt ?? Date.now());
  const time = `${pad(date.getHours())}${pad(date.getMinutes())}`;

  return `meeting-${formatDate(date)}-${time}.md`;
};

const downloadMarkdown = (state: TranscriptState) => {
  const blob = new Blob([buildMarkdown(state)], {
    type: "text/markdown;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = getFileName(state);
  link.click();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
};

export { buildMarkdown };
export default downloadMarkdown;
