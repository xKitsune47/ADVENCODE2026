import type { SpeakerTracker } from "@sherpaw/speaker-diarization";
import type { LoadProgress } from "./fetchWithProgress";
import loadSpeakerTracker from "./speakerEngine";
import createTranscriptionQueue, {
  type TranscriptionQueue,
} from "./transcriptionQueue";
import createWhisperClient, {
  type WhisperClient,
  type WhisperDevice,
} from "./whisperClient";

type EngineKey = "whisper" | "speakers";

type ModelProgress = {
  key: EngineKey;
  loaded: number;
  total: number;
  phase: "downloading" | "initializing" | "ready" | "error";
  message?: string;
};

type Engines = {
  tracker: SpeakerTracker;
  whisper: WhisperClient;
  queue: TranscriptionQueue;
  device: WhisperDevice;
};

const listeners = new Set<(progress: ModelProgress) => void>();
const latest = new Map<EngineKey, ModelProgress>();
let enginesPromise: Promise<Engines> | null = null;

const getMessage = (err: unknown) => {
  if (err instanceof Error && err.message) {
    return err.message;
  }

  return String(err);
};

const report = (progress: ModelProgress) => {
  latest.set(progress.key, progress);
  listeners.forEach((listener) => listener(progress));
};

const track = async <T>(
  key: EngineKey,
  load: (onProgress: (progress: LoadProgress) => void) => Promise<T>,
) => {
  let loaded = 0;
  let total = 0;

  try {
    const result = await load((progress) => {
      loaded = progress.loaded;
      total = progress.total;
      report({ key, ...progress });
    });
    report({ key, loaded: total, total, phase: "ready" });

    return result;
  } catch (err) {
    report({ key, loaded, total, phase: "error", message: getMessage(err) });
    throw err;
  }
};

const createEngines = async (): Promise<Engines> => {
  const whisper = createWhisperClient();
  const [trackerResult, whisperResult] = await Promise.allSettled([
    track("speakers", loadSpeakerTracker),
    track("whisper", whisper.load),
  ]);

  if (trackerResult.status === "rejected") {
    whisper.dispose();
    throw trackerResult.reason;
  }

  if (whisperResult.status === "rejected") {
    trackerResult.value.dispose();
    whisper.dispose();
    throw whisperResult.reason;
  }

  const queue = createTranscriptionQueue(whisper, null);

  return {
    tracker: trackerResult.value,
    whisper,
    queue,
    device: whisperResult.value.device,
  };
};

const loadEngines = (onProgress: (progress: ModelProgress) => void) => {
  listeners.add(onProgress);
  latest.forEach((progress) => onProgress(progress));

  enginesPromise ??= createEngines().catch((err: unknown) => {
    enginesPromise = null;
    throw err;
  });

  return enginesPromise;
};

const unsubscribeEngines = (onProgress: (progress: ModelProgress) => void) => {
  listeners.delete(onProgress);
};

export type { EngineKey, ModelProgress, Engines };
export { unsubscribeEngines };
export default loadEngines;
