import {
  env,
  pipeline,
  type AutomaticSpeechRecognitionPipeline,
  type DataType,
  type ProgressInfo,
} from "@huggingface/transformers";
import type {
  WhisperDevice,
  WhisperRequest,
  WhisperResponse,
} from "../helpers/whisperClient";

type DeviceConfig = {
  device: WhisperDevice;
  dtype: Record<string, DataType>;
};

const MODEL_ID = "onnx-community/whisper-small";
const SAMPLE_RATE = 16000;
const PROGRESS_INTERVAL_MS = 100;

const WEBGPU_CONFIG: DeviceConfig = {
  device: "webgpu",
  dtype: { encoder_model: "fp16", decoder_model_merged: "q4" },
};

const WASM_CONFIG: DeviceConfig = {
  device: "wasm",
  dtype: { encoder_model: "q8", decoder_model_merged: "q4" },
};

env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = "/models/";
env.useBrowserCache = false;

if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = {
    mjs: "/ort/ort-wasm-simd-threaded.asyncify.mjs",
    wasm: "/ort/ort-wasm-simd-threaded.asyncify.wasm",
  };
}

let transcriber: AutomaticSpeechRecognitionPipeline | null = null;
let device: WhisperDevice = WASM_CONFIG.device;
let loading: Promise<void> | null = null;

const respond = (response: WhisperResponse) => {
  self.postMessage(response);
};

const getMessage = (err: unknown) => {
  if (err instanceof Error && err.message) {
    return err.message;
  }

  return String(err);
};

const selectConfig = async (): Promise<DeviceConfig> => {
  try {
    const adapter = await navigator.gpu?.requestAdapter();

    return adapter?.features.has("shader-f16") ? WEBGPU_CONFIG : WASM_CONFIG;
  } catch {
    return WASM_CONFIG;
  }
};

const createProgressReporter = () => {
  const files = new Map<string, { loaded: number; total: number }>();
  let lastReport = 0;

  return (info: ProgressInfo) => {
    if (info.status !== "progress") {
      return;
    }

    files.set(info.file, { loaded: info.loaded, total: info.total });

    const values = [...files.values()];
    const loaded = values.reduce((sum, file) => sum + file.loaded, 0);
    const total = values.reduce((sum, file) => sum + file.total, 0);
    const now = performance.now();

    if (loaded < total && now - lastReport < PROGRESS_INTERVAL_MS) {
      return;
    }

    lastReport = now;
    respond({ type: "progress", loaded, total });
  };
};

const createTranscriber = async (config: DeviceConfig) => {
  const model = await pipeline("automatic-speech-recognition", MODEL_ID, {
    device: config.device,
    dtype: config.dtype,
    progress_callback: createProgressReporter(),
  });
  await model(new Float32Array(SAMPLE_RATE), {
    language: "en",
    task: "transcribe",
  });

  return model;
};

const load = async () => {
  let config = await selectConfig();
  let model: AutomaticSpeechRecognitionPipeline;

  try {
    model = await createTranscriber(config);
  } catch (err) {
    if (config.device !== "webgpu") {
      throw err;
    }

    config = WASM_CONFIG;
    model = await createTranscriber(config);
  }

  transcriber = model;
  device = config.device;
  respond({ type: "ready", device });
};

const handleLoad = () => {
  if (transcriber) {
    respond({ type: "ready", device });

    return;
  }

  loading ??= load().catch((err: unknown) => {
    loading = null;
    respond({ type: "load-error", message: getMessage(err) });
  });
};

const handleTranscribe = async (
  id: string,
  samples: Float32Array,
  language: string | null,
) => {
  if (!transcriber) {
    respond({ type: "failed", id, message: "The model is not loaded yet." });

    return;
  }

  const startedAt = performance.now();

  try {
    const output = await transcriber(samples, {
      ...(language ? { language } : {}),
      task: "transcribe",
    });
    const seconds = (performance.now() - startedAt) / 1000;
    respond({ type: "result", id, text: output.text, seconds });
  } catch (err) {
    respond({ type: "failed", id, message: getMessage(err) });
  }
};

self.onmessage = (event: MessageEvent<WhisperRequest>) => {
  const request = event.data;

  if (request.type === "load") {
    handleLoad();

    return;
  }

  void handleTranscribe(request.id, request.samples, request.language);
};
