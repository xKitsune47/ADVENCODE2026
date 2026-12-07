import { createWriteStream } from "node:fs";
import {
  copyFile,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  stat,
} from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODELS_DIR = path.join(ROOT, "public", "models");
const ORT_DIR = path.join(ROOT, "public", "ort");
const TRANSFORMERS_DIR = path.join(
  ROOT,
  "node_modules",
  "@huggingface",
  "transformers",
);
const FORCE = process.argv.includes("--force");
const MAX_REDIRECTS = 10;
const HEADERS = {
  "accept-encoding": "identity",
  "user-agent": "note-taker-model-downloader",
};

const WHISPER_REPO = "onnx-community/whisper-small";
const WHISPER_FILES = [
  "config.json",
  "generation_config.json",
  "preprocessor_config.json",
  "tokenizer.json",
  "tokenizer_config.json",
  "special_tokens_map.json",
  "added_tokens.json",
  "normalizer.json",
  "vocab.json",
  "merges.txt",
  "onnx/encoder_model_fp16.onnx",
  "onnx/encoder_model_quantized.onnx",
  "onnx/decoder_model_merged_q4.onnx",
];

const CAMPPLUS_REPO = "moeru-ai/sherpaw-campplus-zh-en-advanced";
const CAMPPLUS_REVISION = "5fc23543ac94200ae77514cf1c40596c5d70f6e8";

const FILES = [
  ...WHISPER_FILES.map((file) => ({
    repo: WHISPER_REPO,
    revision: "main",
    path: file,
    target: `${WHISPER_REPO}/${file}`,
  })),
  {
    repo: CAMPPLUS_REPO,
    revision: CAMPPLUS_REVISION,
    path: "install/bin/wasm/preload.data",
    target: "sherpaw-campplus/preload.data",
  },
  {
    repo: CAMPPLUS_REPO,
    revision: CAMPPLUS_REVISION,
    path: "install/bin/wasm/preload.js.metadata",
    target: "sherpaw-campplus/preload.js.metadata",
  },
  {
    repo: "csukuangfj/sherpa-onnx-pyannote-segmentation-3-0",
    revision: "main",
    path: "model.onnx",
    target: "pyannote-segmentation-3-0/model.onnx",
  },
];

const buildUrl = (file) =>
  `https://huggingface.co/${file.repo}/resolve/${file.revision}/${file.path}`;

const formatBytes = (bytes) => {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const getErrorMessage = (error) => {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
};

const isMissing = (error) => error?.code === "ENOENT";

const getLocalSize = async (filePath) => {
  try {
    const info = await stat(filePath);

    return info.size;
  } catch (error) {
    if (isMissing(error)) {
      return null;
    }

    throw error;
  }
};

const getRemoteSize = async (url) => {
  let current = url;

  for (let hop = 0; hop < MAX_REDIRECTS; hop++) {
    const response = await fetch(current, {
      method: "HEAD",
      redirect: "manual",
      headers: HEADERS,
    });
    const linkedSize = response.headers.get("x-linked-size");

    if (linkedSize) {
      return Number(linkedSize);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");

      if (!location) {
        throw new Error(`Redirect without location from ${current}`);
      }

      current = new URL(location, current).href;
      continue;
    }

    if (!response.ok) {
      throw new Error(
        `HEAD ${current} failed: ${response.status} ${response.statusText}`,
      );
    }

    const contentLength = response.headers.get("content-length");

    if (!contentLength) {
      throw new Error(`No size information for ${url}`);
    }

    return Number(contentLength);
  }

  throw new Error(`Too many redirects for ${url}`);
};

const writeProgress = (label, received, total) => {
  const percent = total > 0 ? Math.floor((received / total) * 100) : 100;

  process.stdout.write(
    `\r${label} ${percent}% (${formatBytes(received)} / ${formatBytes(total)})`,
  );
};

const downloadFile = async (file) => {
  const url = buildUrl(file);
  const target = path.join(MODELS_DIR, file.target);
  const label = `public/models/${file.target}`;
  const expectedSize = await getRemoteSize(url);
  const localSize = await getLocalSize(target);

  if (!FORCE && localSize === expectedSize) {
    console.log(`${label} already downloaded (${formatBytes(expectedSize)})`);

    return;
  }

  await mkdir(path.dirname(target), { recursive: true });
  const partPath = `${target}.part`;
  const response = await fetch(url, { headers: HEADERS });

  if (!response.ok || !response.body) {
    throw new Error(
      `GET ${url} failed: ${response.status} ${response.statusText}`,
    );
  }

  let received = 0;
  let lastPercent = -1;
  const progress = new Transform({
    transform(chunk, _encoding, callback) {
      received += chunk.length;
      const percent = Math.floor((received / expectedSize) * 100);

      if (percent !== lastPercent) {
        lastPercent = percent;
        writeProgress(label, received, expectedSize);
      }

      callback(null, chunk);
    },
  });

  writeProgress(label, 0, expectedSize);

  try {
    await pipeline(
      Readable.fromWeb(response.body),
      progress,
      createWriteStream(partPath),
    );
  } catch (error) {
    await rm(partPath, { force: true });
    throw error;
  }

  if (received !== expectedSize) {
    await rm(partPath, { force: true });
    throw new Error(
      `Size mismatch for ${label}: expected ${expectedSize} bytes, got ${received}`,
    );
  }

  await rename(partPath, target);
  process.stdout.write("\n");
};

const readPackageVersion = async (packageDir) => {
  try {
    const content = await readFile(
      path.join(packageDir, "package.json"),
      "utf8",
    );

    return JSON.parse(content).version;
  } catch (error) {
    if (isMissing(error)) {
      return null;
    }

    throw error;
  }
};

const findOrtPackage = async () => {
  const transformersPackage = JSON.parse(
    await readFile(path.join(TRANSFORMERS_DIR, "package.json"), "utf8"),
  );
  const requiredVersion = transformersPackage.dependencies?.["onnxruntime-web"];

  if (!requiredVersion) {
    throw new Error(
      "@huggingface/transformers does not depend on onnxruntime-web",
    );
  }

  const nestedDir = path.join(
    TRANSFORMERS_DIR,
    "node_modules",
    "onnxruntime-web",
  );
  const nestedVersion = await readPackageVersion(nestedDir);

  if (nestedVersion) {
    return { dir: nestedDir, version: nestedVersion };
  }

  const topLevelDir = path.join(ROOT, "node_modules", "onnxruntime-web");
  const topLevelVersion = await readPackageVersion(topLevelDir);

  if (topLevelVersion === requiredVersion) {
    return { dir: topLevelDir, version: topLevelVersion };
  }

  throw new Error(
    `onnxruntime-web ${requiredVersion} required by @huggingface/transformers was not found (top-level version: ${topLevelVersion ?? "none"})`,
  );
};

const isOrtRuntimeFile = (name) =>
  name.startsWith("ort-wasm-simd-threaded") &&
  (name.endsWith(".mjs") || name.endsWith(".wasm"));

const copyOrtRuntime = async () => {
  const ortPackage = await findOrtPackage();
  const distDir = path.join(ortPackage.dir, "dist");
  const names = (await readdir(distDir)).filter(isOrtRuntimeFile);

  if (names.length === 0) {
    throw new Error(`No ort-wasm-simd-threaded files found in ${distDir}`);
  }

  await rm(ORT_DIR, { recursive: true, force: true });
  await mkdir(ORT_DIR, { recursive: true });

  console.log(
    `Copying onnxruntime-web ${ortPackage.version} runtime from ${path.relative(ROOT, distDir)}`,
  );

  for (const name of names) {
    await copyFile(path.join(distDir, name), path.join(ORT_DIR, name));
    console.log(`public/ort/${name}`);
  }
};

for (const file of FILES) {
  try {
    await downloadFile(file);
  } catch (error) {
    console.error(
      `\nFailed to download ${file.target}: ${getErrorMessage(error)}`,
    );
    process.exitCode = 1;
  }
}

try {
  await copyOrtRuntime();
} catch (error) {
  console.error(`Failed to copy ONNX Runtime files: ${getErrorMessage(error)}`);
  process.exitCode = 1;
}
