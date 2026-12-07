import {
  ArrowDownTrayIcon,
  MicrophoneIcon,
  StopIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  useEffect,
  useEffectEvent,
  useReducer,
  useRef,
  useState,
} from "react";
import LevelMeter from "./components/LevelMeter";
import ModelStatus from "./components/ModelStatus";
import SpeakerPanel from "./components/SpeakerPanel";
import ToolButton from "./components/ToolButton";
import TranscriptView from "./components/TranscriptView";
import {
  CaptureError,
  startCapture,
  type CaptureSession,
} from "./helpers/audioCapture";
import loadEngines, {
  unsubscribeEngines,
  type EngineKey,
  type Engines,
  type ModelProgress,
} from "./helpers/engines";
import downloadMarkdown from "./helpers/exportMarkdown";
import startPipeline, {
  type Pipeline,
  type PipelineEvent,
} from "./helpers/meetingPipeline";
import formatTime from "./helpers/time";
import transcriptReducer, {
  initialTranscript,
  type SegmentStatus,
  type Speaker,
  type SpeakerId,
} from "./helpers/transcript";
import type {
  MergedJobs,
  QueueStats,
} from "./helpers/transcriptionQueue";
import type { WhisperDevice } from "./helpers/whisperClient";

type Status = "idle" | "starting" | "recording" | "stopping";

type Notice = {
  text: string;
  error: boolean;
};

type LanguageOption = {
  value: string;
  label: string;
};

type ClockStart = {
  at: number;
  base: number;
};

const AUTO_LANGUAGE = "auto";
const DEFAULT_LANGUAGE = "pl";
const SESSION_ID_LENGTH = 8;
const ENDED_NOTICE = "Capture ended because sharing was stopped.";
const START_FAILED_NOTICE = "Something went wrong while starting the capture.";

const LANGUAGES: LanguageOption[] = [
  { value: "pl", label: "Polish" },
  { value: AUTO_LANGUAGE, label: "Auto" },
  { value: "en", label: "English" },
  { value: "de", label: "German" },
  { value: "uk", label: "Ukrainian" },
  { value: "fr", label: "French" },
  { value: "es", label: "Spanish" },
];

const DEVICE_LABELS: Record<WhisperDevice, string> = {
  webgpu: "WebGPU",
  wasm: "CPU",
};

const getMessage = (err: unknown) => {
  if (err instanceof Error && err.message) {
    return err.message;
  }

  return String(err);
};

const getSpeakerRank = (speaker: Speaker) => {
  if (speaker.id === "me") {
    return -2;
  }

  if (speaker.id === "unknown") {
    return -1;
  }

  return speaker.colorIndex;
};

const compareSpeakers = (a: Speaker, b: Speaker) => {
  return getSpeakerRank(a) - getSpeakerRank(b);
};

const App = () => {
  const [state, dispatch] = useReducer(transcriptReducer, initialTranscript);
  const [engines, setEngines] = useState<Engines | null>(null);
  const [progress, setProgress] = useState<
    Partial<Record<EngineKey, ModelProgress>>
  >({});
  const [status, setStatus] = useState<Status>("idle");
  const [language, setLanguage] = useState<string>(DEFAULT_LANGUAGE);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [queueStats, setQueueStats] = useState<QueueStats>({
    queued: 0,
    lagSeconds: 0,
  });
  const [clock, setClock] = useState<number>(0);
  const captureRef = useRef<CaptureSession | null>(null);
  const pipelineRef = useRef<Pipeline | null>(null);
  const clockStartRef = useRef<ClockStart>({ at: 0, base: 0 });
  const mountedRef = useRef<boolean>(false);
  const hasSegments = state.segments.length > 0;
  const isLive = status === "recording" || status === "stopping";
  const deviceLabel = engines ? DEVICE_LABELS[engines.device] : null;
  const speakers = Object.values(state.speakers)
    .filter((speaker) => speaker.mergedInto === null)
    .sort(compareSpeakers);

  const onQueueStatus = useEffectEvent(
    (id: string, segmentStatus: SegmentStatus) => {
      dispatch({ type: "segment-status", id, status: segmentStatus });
    },
  );

  const onQueueText = useEffectEvent((id: string, text: string) => {
    dispatch({ type: "segment-text", id, text });
  });

  const onQueueMerged = useEffectEvent((merged: MergedJobs) => {
    dispatch({ type: "segments-merged", ...merged });
  });

  const onQueueStats = useEffectEvent((stats: QueueStats) => {
    setQueueStats(stats);
  });

  const onBeforeUnload = useEffectEvent((e: BeforeUnloadEvent) => {
    if (state.segments.length > 0) {
      e.preventDefault();
    }
  });

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;

    const onProgress = (next: ModelProgress) => {
      setProgress((prev) => ({ ...prev, [next.key]: next }));
    };

    loadEngines(onProgress)
      .then((loaded) => {
        if (!cancelled) {
          setEngines(loaded);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      mountedRef.current = false;
      unsubscribeEngines(onProgress);
      const pipeline = pipelineRef.current;
      const capture = captureRef.current;
      pipelineRef.current = null;
      captureRef.current = null;

      void (async () => {
        await pipeline?.stop().catch(() => undefined);
        await capture?.stop().catch(() => undefined);
      })();
    };
  }, []);

  useEffect(() => {
    engines?.queue.setLanguage(language === AUTO_LANGUAGE ? null : language);
  }, [engines, language]);

  useEffect(() => {
    if (!engines) {
      return;
    }

    engines.queue.setCallbacks({
      onStatus: (id, segmentStatus) => onQueueStatus(id, segmentStatus),
      onText: (id, text) => onQueueText(id, text),
      onMerged: (merged) => onQueueMerged(merged),
      onStats: (stats) => onQueueStats(stats),
    });
  }, [engines]);

  useEffect(() => {
    if (status !== "recording") {
      return;
    }

    const interval = window.setInterval(() => {
      const { at, base } = clockStartRef.current;
      setClock(base + (Date.now() - at) / 1000);
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [status]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      onBeforeUnload(e);
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  const onPipelineEvent = (event: PipelineEvent) => {
    if (event.type === "error") {
      setNotice({ text: event.message, error: true });

      return;
    }

    dispatch(event);
  };

  const stopRecording = async (ended: boolean) => {
    const pipeline = pipelineRef.current;
    const capture = captureRef.current;
    pipelineRef.current = null;
    captureRef.current = null;

    if (!capture) {
      return;
    }

    setStatus("stopping");
    await pipeline?.stop().catch((err: unknown) => {
      setNotice({ text: getMessage(err), error: true });
    });
    await capture.stop().catch(() => undefined);

    if (!mountedRef.current) {
      return;
    }

    setStatus("idle");

    if (ended) {
      setNotice({ text: ENDED_NOTICE, error: false });
    }
  };

  const onCaptureEnded = () => {
    void stopRecording(true);
  };

  const startRecording = async (ready: Engines) => {
    setStatus("starting");
    setNotice(null);
    let capture: CaptureSession;

    try {
      capture = await startCapture(onCaptureEnded);
    } catch (err) {
      if (mountedRef.current) {
        setNotice({
          text: err instanceof CaptureError ? err.message : START_FAILED_NOTICE,
          error: true,
        });
        setStatus("idle");
      }

      return;
    }

    if (!mountedRef.current) {
      await capture.stop().catch(() => undefined);

      return;
    }

    captureRef.current = capture;
    const offsetSeconds = state.duration;

    try {
      const pipeline = await startPipeline({
        capture,
        engines: ready,
        offsetSeconds,
        sessionId: crypto.randomUUID().slice(0, SESSION_ID_LENGTH),
        emit: onPipelineEvent,
      });

      if (captureRef.current !== capture) {
        await pipeline.stop().catch(() => undefined);

        return;
      }

      pipelineRef.current = pipeline;
      clockStartRef.current = { at: Date.now(), base: offsetSeconds };
      setClock(offsetSeconds);
      setStatus("recording");
    } catch (err) {
      const isCurrent = captureRef.current === capture;

      if (isCurrent) {
        captureRef.current = null;
      }

      await capture.stop().catch(() => undefined);

      if (mountedRef.current && isCurrent) {
        setNotice({ text: getMessage(err), error: true });
        setStatus("idle");
      }
    }
  };

  const onToggleRecording = () => {
    if (status === "recording") {
      void stopRecording(false);

      return;
    }

    if (status === "idle" && engines) {
      void startRecording(engines);
    }
  };

  const onExport = () => {
    downloadMarkdown(state);
  };

  const onClear = () => {
    if (!window.confirm("Clear the whole transcript? This cannot be undone.")) {
      return;
    }

    if (engines) {
      engines.queue.clear();
      engines.tracker.reset().catch((err: unknown) => {
        setNotice({ text: getMessage(err), error: true });
      });
    }

    dispatch({ type: "cleared" });
    setNotice(null);
  };

  const onReassign = (id: string, speaker: SpeakerId | null) => {
    dispatch({ type: "segment-reassigned", id, speaker });
  };

  const onEdit = (id: string, text: string) => {
    dispatch({ type: "segment-edited", id, text });
  };

  const onDelete = (id: string) => {
    engines?.queue.remove(id);
    dispatch({ type: "segment-deleted", id });
  };

  const onRename = (id: SpeakerId, label: string) => {
    dispatch({ type: "speaker-renamed", id, label });
  };

  const onMerge = (sourceId: SpeakerId, targetId: SpeakerId) => {
    dispatch({ type: "speakers-merged", sourceId, targetId });
  };

  return (
    <div className="w-dvw h-dvh flex flex-col bg-slate-800">
      <h1 className="text-slate-200 text-center p-2 font-bold text-2xl font-mono">
        Note taker
      </h1>
      <div className="bg-slate-300 p-2 flex flex-wrap items-center gap-2">
        <ToolButton
          title={status === "recording" ? "Stop recording" : "Start recording"}
          active={status === "recording"}
          disabled={!engines || status === "starting" || status === "stopping"}
          onClick={onToggleRecording}
        >
          {status === "recording" ? (
            <StopIcon className="size-6" />
          ) : (
            <MicrophoneIcon className="size-6" />
          )}
          {status === "recording" ? "Stop" : "Start"}
        </ToolButton>

        <label className="flex items-center gap-1 font-bold text-sm text-slate-900">
          Language
          <select
            title="Transcription language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="bg-slate-100 p-1 border border-slate-900 text-sm font-normal text-slate-900 cursor-pointer focus:outline-none"
          >
            {LANGUAGES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-1">
          <ToolButton
            title="Export to Markdown"
            disabled={!hasSegments}
            onClick={onExport}
          >
            <ArrowDownTrayIcon className="size-6" />
            Export
          </ToolButton>
          <ToolButton
            title="Clear transcript"
            disabled={status !== "idle"}
            onClick={onClear}
          >
            <TrashIcon className="size-6" />
            Clear
          </ToolButton>
        </div>

        <div className="flex items-center gap-2">
          <LevelMeter channel="mic" label="Mic" />
          <LevelMeter channel="system" label="System" />
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-900">
          <span className="font-mono">
            {formatTime(isLive ? clock : state.duration)}
          </span>
          <span>
            queue <span className="font-mono">{queueStats.queued}</span> (
            <span className="font-mono">
              {Math.round(queueStats.lagSeconds)}s
            </span>
            )
          </span>
          {deviceLabel && <span className="font-mono">{deviceLabel}</span>}
        </div>

        <div className="ml-auto">
          <ModelStatus progress={progress} deviceLabel={deviceLabel} />
        </div>
      </div>
      {notice && (
        <div className="bg-slate-300 px-2 pb-2 flex items-center gap-2">
          <p
            className={`flex-1 text-sm ${notice.error ? "text-red-700" : "text-slate-900"}`}
          >
            {notice.text}
          </p>
          <ToolButton title="Dismiss" onClick={() => setNotice(null)}>
            <XMarkIcon className="size-6" />
          </ToolButton>
        </div>
      )}
      <div className="flex-1 min-h-0 flex gap-2 p-2">
        <TranscriptView
          state={state}
          speakers={speakers}
          onReassign={onReassign}
          onEdit={onEdit}
          onDelete={onDelete}
        />
        <SpeakerPanel
          state={state}
          speakers={speakers}
          onRename={onRename}
          onMerge={onMerge}
        />
      </div>
    </div>
  );
};

export default App;
