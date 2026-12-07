import type { Channel, SegmentStatus, SpeakerId } from "./transcript";
import type { WhisperClient } from "./whisperClient";

type TranscriptionJob = {
  id: string;
  channel: Channel;
  speakerKey: SpeakerId;
  start: number;
  end: number;
  samples: Float32Array;
};

type MergedJobs = {
  keepId: string;
  dropIds: string[];
  end: number;
};

type QueueStats = {
  queued: number;
  lagSeconds: number;
};

type QueueCallbacks = {
  onStatus: (id: string, status: SegmentStatus) => void;
  onText: (id: string, text: string) => void;
  onMerged: (merged: MergedJobs) => void;
  onStats: (stats: QueueStats) => void;
};

type TranscriptionQueue = {
  enqueue: (job: TranscriptionJob) => void;
  updateSpeaker: (id: string, speakerKey: SpeakerId) => void;
  remove: (id: string) => void;
  clear: () => void;
  setLanguage: (language: string | null) => void;
  setCallbacks: (callbacks: Partial<QueueCallbacks>) => void;
};

const SAMPLE_RATE = 16000;
const MIN_SECONDS = 0.5;
const SILENCE_RMS = 0.004;
const COALESCE_BACKLOG_SECONDS = 30;
const COALESCE_GAP_SECONDS = 1.5;
const COALESCE_MAX_SECONDS = 28;
const DROP_BACKLOG_SECONDS = 120;

const HALLUCINATIONS = [
  "napisy stworzone przez społeczność amara.org",
  "napisy wykonane przez społeczność amara.org",
  "dziękuję za uwagę",
  "dziękuję za obejrzenie",
  "dzięki za obejrzenie",
  "thank you for watching",
  "thanks for watching",
  "thank you for watching and see you next time",
  "subtitles by the amara.org community",
  "please subscribe",
  "untertitel der amara.org-community",
  "untertitel im auftrag des zdf für funk 2017",
  "sous-titres réalisés para la communauté d'amara.org",
];

const normalize = (text: string) => {
  return text
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const NORMALIZED_HALLUCINATIONS = new Set(HALLUCINATIONS.map(normalize));

const cleanText = (text: string) => {
  const trimmed = text.trim();

  if (NORMALIZED_HALLUCINATIONS.has(normalize(trimmed))) {
    return "";
  }

  return trimmed;
};

const getDuration = (job: TranscriptionJob) => {
  return job.samples.length / SAMPLE_RATE;
};

const getRms = (samples: Float32Array) => {
  let sum = 0;

  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }

  return samples.length ? Math.sqrt(sum / samples.length) : 0;
};

const concatSamples = (jobs: TranscriptionJob[]) => {
  const length = jobs.reduce((total, job) => total + job.samples.length, 0);
  const samples = new Float32Array(length);
  let offset = 0;

  jobs.forEach((job) => {
    samples.set(job.samples, offset);
    offset += job.samples.length;
  });

  return samples;
};

const canCoalesce = (
  first: TranscriptionJob,
  last: TranscriptionJob,
  next: TranscriptionJob,
) => {
  return (
    next.channel === last.channel &&
    next.speakerKey === last.speakerKey &&
    next.speakerKey !== "unknown" &&
    next.start - last.end < COALESCE_GAP_SECONDS &&
    next.end - first.start <= COALESCE_MAX_SECONDS
  );
};

const NOOP_CALLBACKS: QueueCallbacks = {
  onStatus: () => undefined,
  onText: () => undefined,
  onMerged: () => undefined,
  onStats: () => undefined,
};

const createTranscriptionQueue = (
  whisper: WhisperClient,
  initialLanguage: string | null,
): TranscriptionQueue => {
  let queued: TranscriptionJob[] = [];
  let inFlight: TranscriptionJob | null = null;
  let language = initialLanguage;
  let callbacks = NOOP_CALLBACKS;

  const getBacklog = () => {
    return queued.reduce((total, job) => total + getDuration(job), 0);
  };

  const emitStats = () => {
    const inFlightSeconds = inFlight ? getDuration(inFlight) : 0;
    callbacks.onStats({
      queued: queued.length + (inFlight ? 1 : 0),
      lagSeconds: getBacklog() + inFlightSeconds,
    });
  };

  const coalesceChannel = (jobs: TranscriptionJob[]) => {
    const groups: TranscriptionJob[][] = [];

    jobs.forEach((job) => {
      const group = groups.at(-1);

      if (group && canCoalesce(group[0], group[group.length - 1], job)) {
        group.push(job);

        return;
      }

      groups.push([job]);
    });

    return groups.map((group) => {
      if (group.length === 1) {
        return group[0];
      }

      const [keep, ...dropped] = group;
      const end = dropped[dropped.length - 1].end;
      callbacks.onMerged({
        keepId: keep.id,
        dropIds: dropped.map((job) => job.id),
        end,
      });

      return { ...keep, end, samples: concatSamples(group) };
    });
  };

  const coalesce = () => {
    const mic = coalesceChannel(queued.filter((job) => job.channel === "mic"));
    const system = coalesceChannel(
      queued.filter((job) => job.channel === "system"),
    );
    queued = [...mic, ...system].sort((a, b) => a.start - b.start);
  };

  const dropOldest = () => {
    while (queued.length && getBacklog() > DROP_BACKLOG_SECONDS) {
      const [oldest, ...rest] = queued;
      queued = rest;
      callbacks.onStatus(oldest.id, "skipped");
    }
  };

  const applyBacklogPolicy = () => {
    if (getBacklog() > COALESCE_BACKLOG_SECONDS) {
      coalesce();
    }

    dropOldest();
  };

  const finish = (job: TranscriptionJob) => {
    if (inFlight === job) {
      inFlight = null;
    }

    emitStats();
    pump();
  };

  const pump = () => {
    if (inFlight || !queued.length) {
      return;
    }

    const [job, ...rest] = queued;
    queued = rest;
    inFlight = job;
    callbacks.onStatus(job.id, "transcribing");
    emitStats();

    whisper
      .transcribe(job.id, job.samples, language)
      .then((text) => callbacks.onText(job.id, cleanText(text)))
      .catch(() => callbacks.onStatus(job.id, "failed"))
      .finally(() => finish(job));
  };

  const enqueue = (job: TranscriptionJob) => {
    if (getDuration(job) < MIN_SECONDS || getRms(job.samples) < SILENCE_RMS) {
      callbacks.onStatus(job.id, "skipped");

      return;
    }

    const copy = { ...job, samples: job.samples.slice() };
    const index = queued.findIndex((other) => other.start > copy.start);
    queued =
      index === -1
        ? [...queued, copy]
        : [...queued.slice(0, index), copy, ...queued.slice(index)];
    applyBacklogPolicy();
    emitStats();
    pump();
  };

  const updateSpeaker = (id: string, speakerKey: SpeakerId) => {
    queued = queued.map((job) =>
      job.id === id ? { ...job, speakerKey } : job,
    );
  };

  const remove = (id: string) => {
    queued = queued.filter((job) => job.id !== id);
    emitStats();
  };

  const clear = () => {
    queued = [];
    emitStats();
  };

  const setLanguage = (next: string | null) => {
    language = next;
  };

  const setCallbacks = (next: Partial<QueueCallbacks>) => {
    callbacks = { ...callbacks, ...next };
  };

  return {
    enqueue,
    updateSpeaker,
    remove,
    clear,
    setLanguage,
    setCallbacks,
  };
};

export type {
  TranscriptionJob,
  MergedJobs,
  QueueStats,
  QueueCallbacks,
  TranscriptionQueue,
};
export { cleanText };
export default createTranscriptionQueue;
