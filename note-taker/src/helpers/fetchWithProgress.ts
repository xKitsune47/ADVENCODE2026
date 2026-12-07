type LoadProgress = {
  loaded: number;
  total: number;
  phase: "downloading" | "initializing";
};

const MISSING_MODEL_HINT = 'Run "npm run models" to download the models.';

const toError = (url: string, response: Response) => {
  const isHtml = response.headers.get("Content-Type")?.includes("text/html");

  if (response.status === 404 || isHtml) {
    return new Error(`Model file not found: ${url}. ${MISSING_MODEL_HINT}`);
  }

  const status = `HTTP ${response.status}`;

  return new Error(
    `Failed to download ${url} (${status}). ${MISSING_MODEL_HINT}`,
  );
};

const joinChunks = (chunks: Uint8Array[], length: number) => {
  const result = new Uint8Array(length);
  let offset = 0;

  chunks.forEach((chunk) => {
    result.set(chunk, offset);
    offset += chunk.length;
  });

  return result.buffer;
};

const fetchWithProgress = async (
  url: string,
  onBytes: (loaded: number, total: number) => void,
): Promise<ArrayBuffer> => {
  const response = await fetch(url);
  const isHtml = response.headers.get("Content-Type")?.includes("text/html");

  if (!response.ok || isHtml) {
    throw toError(url, response);
  }

  const total = Number(response.headers.get("Content-Length")) || 0;

  if (!response.body) {
    const buffer = await response.arrayBuffer();
    onBytes(buffer.byteLength, buffer.byteLength);

    return buffer;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    chunks.push(value);
    loaded += value.length;
    onBytes(loaded, Math.max(total, loaded));
  }

  onBytes(loaded, loaded);

  return joinChunks(chunks, loaded);
};

export type { LoadProgress };
export default fetchWithProgress;
