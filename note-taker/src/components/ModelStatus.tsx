import type { EngineKey, ModelProgress } from "../helpers/engines";

type Props = {
  progress: Partial<Record<EngineKey, ModelProgress>>;
  deviceLabel: string | null;
};

type EngineRow = {
  key: EngineKey;
  label: string;
};

const ENGINE_ROWS: EngineRow[] = [
  { key: "whisper", label: "Whisper small" },
  { key: "speakers", label: "Speakers" },
];

const getPercent = ({ loaded, total, phase }: ModelProgress) => {
  if (phase === "ready" || phase === "initializing") {
    return 100;
  }

  if (total <= 0) {
    return 0;
  }

  return Math.min(100, Math.floor((loaded / total) * 100));
};

const getPhaseText = (
  key: EngineKey,
  progress: ModelProgress,
  deviceLabel: string | null,
) => {
  if (progress.phase === "initializing") {
    return "initializing…";
  }

  if (progress.phase === "ready") {
    return key === "whisper" && deviceLabel ? `ready · ${deviceLabel}` : "ready";
  }

  return `${getPercent(progress)}%`;
};

const ModelStatus = ({ progress, deviceLabel }: Props) => {
  const allReady = ENGINE_ROWS.every(
    ({ key }) => progress[key]?.phase === "ready",
  );

  if (allReady && deviceLabel) {
    return (
      <span className="text-sm text-slate-900">
        Models ready · <span className="font-mono">{deviceLabel}</span>
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      {ENGINE_ROWS.map(({ key, label }) => {
        const current: ModelProgress = progress[key] ?? {
          key,
          loaded: 0,
          total: 0,
          phase: "downloading",
        };

        return (
          <div key={key} className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="w-28 font-bold text-sm text-slate-900">
                {label}
              </span>
              <div className="w-40 h-3 bg-slate-100 border border-slate-900">
                <div
                  className="h-full bg-orange-600"
                  style={{ width: `${getPercent(current)}%` }}
                />
              </div>
              {current.phase !== "error" && (
                <span className="font-mono text-sm text-slate-900">
                  {getPhaseText(key, current, deviceLabel)}
                </span>
              )}
            </div>
            {current.phase === "error" && (
              <p className="max-w-xl text-sm text-red-700">
                {current.message ?? "Failed to load the model."}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ModelStatus;
