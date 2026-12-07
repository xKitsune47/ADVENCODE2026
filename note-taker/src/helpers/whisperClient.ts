import type { LoadProgress } from "./fetchWithProgress";

type WhisperDevice = "webgpu" | "wasm";

type WhisperRequest =
  | { type: "load" }
  | {
      type: "transcribe";
      id: string;
      samples: Float32Array;
      language: string | null;
    };

type WhisperResponse =
  | { type: "progress"; loaded: number; total: number }
  | { type: "ready"; device: WhisperDevice }
  | { type: "load-error"; message: string }
  | { type: "result"; id: string; text: string; seconds: number }
  | { type: "failed"; id: string; message: string };

type PendingJob = {
  resolve: (text: string) => void;
  reject: (error: Error) => void;
};

type WhisperClient = {
  load: (
    onProgress: (progress: LoadProgress) => void,
  ) => Promise<{ device: WhisperDevice }>;
  transcribe: (
    id: string,
    samples: Float32Array,
    language: string | null,
  ) => Promise<string>;
  dispose: () => void;
};

const toTransferable = (samples: Float32Array) => {
  const isWhole =
    samples.byteOffset === 0 &&
    samples.byteLength === samples.buffer.byteLength &&
    samples.buffer instanceof ArrayBuffer;

  return isWhole ? samples : samples.slice();
};

const createWhisperClient = (): WhisperClient => {
  const worker = new Worker(
    new URL("../workers/whisper.worker.ts", import.meta.url),
    { type: "module" },
  );
  const pending = new Map<string, PendingJob>();
  let loading: Promise<{ device: WhisperDevice }> | null = null;
  let progressHandler: (progress: LoadProgress) => void = () => undefined;
  let resolveLoad: (result: { device: WhisperDevice }) => void = () =>
    undefined;
  let rejectLoad: (error: Error) => void = () => undefined;

  const post = (request: WhisperRequest, transfer: Transferable[] = []) => {
    worker.postMessage(request, transfer);
  };

  const failAll = (error: Error) => {
    rejectLoad(error);
    pending.forEach((job) => job.reject(error));
    pending.clear();
  };

  const handleProgress = (loaded: number, total: number) => {
    const phase =
      total > 0 && loaded >= total ? "initializing" : "downloading";
    progressHandler({ loaded, total, phase });
  };

  worker.onmessage = (event: MessageEvent<WhisperResponse>) => {
    const response = event.data;

    switch (response.type) {
      case "progress":
        handleProgress(response.loaded, response.total);
        break;
      case "ready":
        resolveLoad({ device: response.device });
        break;
      case "load-error":
        loading = null;
        rejectLoad(new Error(response.message));
        break;
      case "result":
        pending.get(response.id)?.resolve(response.text);
        pending.delete(response.id);
        break;
      case "failed":
        pending.get(response.id)?.reject(new Error(response.message));
        pending.delete(response.id);
        break;
    }
  };

  worker.onerror = (event: ErrorEvent) => {
    loading = null;
    failAll(
      new Error(event.message || "The speech recognition worker crashed."),
    );
  };

  const load = (onProgress: (progress: LoadProgress) => void) => {
    progressHandler = onProgress;

    if (loading) {
      return loading;
    }

    loading = new Promise<{ device: WhisperDevice }>((resolve, reject) => {
      resolveLoad = resolve;
      rejectLoad = reject;
    });
    post({ type: "load" });

    return loading;
  };

  const transcribe = (
    id: string,
    samples: Float32Array,
    language: string | null,
  ) => {
    return new Promise<string>((resolve, reject) => {
      const transferable = toTransferable(samples);
      pending.set(id, { resolve, reject });
      post({ type: "transcribe", id, samples: transferable, language }, [
        transferable.buffer,
      ]);
    });
  };

  const dispose = () => {
    failAll(new Error("The speech recognition worker was stopped."));
    worker.terminate();
  };

  return { load, transcribe, dispose };
};

export type { WhisperDevice, WhisperRequest, WhisperResponse, WhisperClient };
export default createWhisperClient;
