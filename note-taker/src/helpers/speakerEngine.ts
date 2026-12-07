import {
  createSpeakerTracker,
  type ModelPack,
  type SpeakerTracker,
} from "@sherpaw/speaker-diarization";
import fetchWithProgress, { type LoadProgress } from "./fetchWithProgress";

const EMBEDDING_DATA_URL = "/models/sherpaw-campplus/preload.data";
const EMBEDDING_METADATA_URL = "/models/sherpaw-campplus/preload.js.metadata";
const SEGMENTATION_URL = "/models/pyannote-segmentation-3-0/model.onnx";

const MODEL_URLS = [
  EMBEDDING_DATA_URL,
  EMBEDDING_METADATA_URL,
  SEGMENTATION_URL,
];

const parseMetadata = (buffer: ArrayBuffer): ModelPack["metadata"] => {
  return JSON.parse(new TextDecoder().decode(buffer));
};

const loadSpeakerTracker = async (
  onProgress: (progress: LoadProgress) => void,
): Promise<SpeakerTracker> => {
  const files = new Map<string, { loaded: number; total: number }>();

  const sum = () => {
    const values = [...files.values()];

    return {
      loaded: values.reduce((total, file) => total + file.loaded, 0),
      total: values.reduce((total, file) => total + file.total, 0),
    };
  };

  const [data, metadata, segmentation] = await Promise.all(
    MODEL_URLS.map((url) =>
      fetchWithProgress(url, (loaded, total) => {
        files.set(url, { loaded, total });
        onProgress({ ...sum(), phase: "downloading" });
      }),
    ),
  );

  onProgress({ ...sum(), phase: "initializing" });

  return createSpeakerTracker({
    model: { data, metadata: parseMetadata(metadata) },
    segmentation: { data: segmentation },
  });
};

export default loadSpeakerTracker;
