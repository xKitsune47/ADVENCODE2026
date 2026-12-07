import {
  createSpeechDetector,
  type SpeechSegment,
} from "@sherpaw/speaker-diarization";
import {
  createStreamingDiarizer,
  segmentationUtterances,
  type ConversationTurn,
  type TurnChange,
} from "@sherpaw/speaker-diarization/conversation";
import { SAMPLE_RATE, type CaptureSession } from "./audioCapture";
import type { Engines } from "./engines";
import { resetLevels, setLevel, setSpeaking } from "./levels";
import createPcmTap, { type PcmChunk } from "./pcmTap";
import type { SpeakerId, TranscriptAction } from "./transcript";

type PipelineEvent = TranscriptAction | { type: "error"; message: string };

type PipelineOptions = {
  capture: CaptureSession;
  engines: Engines;
  offsetSeconds: number;
  sessionId: string;
  emit: (event: PipelineEvent) => void;
};

type Pipeline = {
  stop: () => Promise<number>;
};

const MAX_SPEECH_SECONDS = 15;

const getMessage = (err: unknown) => {
  if (err instanceof Error && err.message) {
    return err.message;
  }

  return String(err);
};

const toSpeakerKey = (speaker: number | null): SpeakerId => {
  return speaker === null ? "unknown" : `s${speaker}`;
};

const releaseSamples = (samples: Float32Array) => {
  if (samples.buffer instanceof ArrayBuffer && samples.buffer.byteLength > 0) {
    structuredClone(samples.buffer, { transfer: [samples.buffer] });
  }
};

const startPipeline = async ({
  capture,
  engines,
  offsetSeconds,
  sessionId,
  emit,
}: PipelineOptions): Promise<Pipeline> => {
  const { tracker, queue } = engines;
  const detector = createSpeechDetector(tracker, {
    maxSpeechSeconds: MAX_SPEECH_SECONDS,
  });
  const diarizer = createStreamingDiarizer({
    tracker,
    speech: segmentationUtterances(tracker, {
      maxSpeechSeconds: MAX_SPEECH_SECONDS,
    }),
    keepAudio: true,
  });
  const writer = diarizer.writable.getWriter();
  let micChain = Promise.resolve();
  let systemChain = Promise.resolve();
  let micSamples = 0;
  let systemSamples = 0;
  let micCount = 0;
  let stopped = false;

  const reportError = (err: unknown) => {
    emit({ type: "error", message: getMessage(err) });
  };

  const handleMicSegments = (segments: SpeechSegment[]) => {
    segments.forEach((segment) => {
      const id = `${sessionId}-m${micCount}`;
      const start = offsetSeconds + segment.start / SAMPLE_RATE;
      const end = start + segment.samples.length / SAMPLE_RATE;
      micCount += 1;
      emit({
        type: "segment-created",
        segment: { id, channel: "mic", start, end, rawSpeaker: "me" },
      });
      queue.enqueue({
        id,
        channel: "mic",
        speakerKey: "me",
        start,
        end,
        samples: segment.samples,
      });
    });
  };

  const acceptMic = async (samples: Float32Array) => {
    const segments = await detector.accept(samples);
    setSpeaking("mic", detector.speechStart !== undefined);
    handleMicSegments(segments);
  };

  const writeSystem = async (samples: Float32Array) => {
    await writer.ready;
    writer.write(samples).catch(reportError);
  };

  const handleTurn = (
    turn: ConversationTurn,
    changed: readonly TurnChange[],
  ) => {
    const id = `${sessionId}-s${turn.index}`;

    if (changed.includes("created")) {
      const start = offsetSeconds + turn.start;
      const end = offsetSeconds + turn.end;
      emit({
        type: "segment-created",
        segment: { id, channel: "system", start, end, rawSpeaker: "unknown" },
      });

      if (turn.samples) {
        queue.enqueue({
          id,
          channel: "system",
          speakerKey: "unknown",
          start,
          end,
          samples: turn.samples,
        });
      }
    }

    if (changed.includes("label") || changed.includes("speaker")) {
      emit({
        type: "segment-speaker",
        id,
        speaker: turn.speaker,
        pending: turn.label?.pending ?? false,
        overlap: turn.label?.overlap ?? false,
      });
      queue.updateSpeaker(id, toSpeakerKey(turn.speaker));
    }

    if (changed.includes("label") && turn.samples) {
      releaseSamples(turn.samples);
    }
  };

  const unsubscribers = [
    diarizer.on("turn-update", ({ turn, changed }) => {
      handleTurn(turn, changed);
    }),
    diarizer.on("speech-start", () => setSpeaking("system", true)),
    diarizer.on("speech-end", () => setSpeaking("system", false)),
    diarizer.on("error", ({ error }) => reportError(error)),
  ];

  const handleMicChunk = ({ samples, rms }: PcmChunk) => {
    micSamples += samples.length;
    setLevel("mic", rms);
    micChain = micChain.then(() => acceptMic(samples)).catch(reportError);
  };

  const handleSystemChunk = ({ samples, rms }: PcmChunk) => {
    systemSamples += samples.length;
    setLevel("system", rms);
    systemChain = systemChain
      .then(() => writeSystem(samples))
      .catch(reportError);
  };

  const cleanup = () => {
    unsubscribers.forEach((unsubscribe) => unsubscribe());
    void diarizer.dispose();
    resetLevels();
  };

  const taps = await Promise.all([
    createPcmTap(capture.audioContext, capture.micSource, handleMicChunk),
    createPcmTap(capture.audioContext, capture.systemSource, handleSystemChunk),
  ]).catch((err: unknown) => {
    cleanup();
    throw err;
  });

  emit({ type: "recording-started", at: Date.now() });

  const stop = async () => {
    const seconds = Math.max(micSamples, systemSamples) / SAMPLE_RATE;

    if (stopped) {
      return seconds;
    }

    stopped = true;
    taps.forEach((tap) => tap.dispose());

    await micChain;
    await detector
      .flush()
      .then(handleMicSegments)
      .catch(reportError);
    setSpeaking("mic", false);

    await systemChain;
    await writer.close().catch(reportError);

    cleanup();
    emit({ type: "recording-stopped", seconds });

    return seconds;
  };

  return { stop };
};

export type { PipelineEvent, PipelineOptions, Pipeline };
export default startPipeline;
