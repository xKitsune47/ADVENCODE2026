import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

const CROSS_ORIGIN_HEADERS = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  worker: {
    format: "es",
  },
  optimizeDeps: {
    include: ["picomatch"],
    exclude: [
      "@sherpaw/speaker-diarization",
      "@sherpaw/speaker-identification",
      "@sherpaw/preloader",
      "@sherpaw/shared",
      "@huggingface/transformers",
      "onnxruntime-web",
    ],
  },
  server: {
    headers: CROSS_ORIGIN_HEADERS,
  },
  preview: {
    headers: CROSS_ORIGIN_HEADERS,
  },
});
