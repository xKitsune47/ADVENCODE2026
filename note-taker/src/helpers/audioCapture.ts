export const SAMPLE_RATE = 16000;

export type CaptureErrorCode =
  | "screen-cancelled"
  | "no-system-audio"
  | "mic-denied"
  | "mic-not-found"
  | "unsupported"
  | "unknown";

export class CaptureError extends Error {
  readonly code: CaptureErrorCode;

  constructor(code: CaptureErrorCode, message: string) {
    super(message);
    this.name = "CaptureError";
    this.code = code;
  }
}

export type CaptureSession = {
  audioContext: AudioContext;
  micSource: MediaStreamAudioSourceNode;
  systemSource: MediaStreamAudioSourceNode;
  stop: () => Promise<void>;
};

type AudioGraph = Omit<CaptureSession, "stop">;

const getErrorName = (err: unknown) => {
  if (err instanceof DOMException) {
    return err.name;
  }

  return null;
};

const getErrorMessage = (err: unknown) => {
  if (err instanceof Error && err.message) {
    return err.message;
  }

  return "An unknown error occurred.";
};

const stopTracks = (stream: MediaStream) => {
  stream.getTracks().forEach((track) => track.stop());
};

const closeContext = async (audioContext: AudioContext) => {
  if (audioContext.state !== "closed") {
    await audioContext.close();
  }
};

const toDisplayError = (err: unknown) => {
  const name = getErrorName(err);

  if (name === "NotAllowedError" || name === "AbortError") {
    return new CaptureError(
      "screen-cancelled",
      "Screen sharing was cancelled or blocked.",
    );
  }

  return new CaptureError("unknown", getErrorMessage(err));
};

const toMicError = (err: unknown) => {
  const name = getErrorName(err);

  if (name === "NotAllowedError") {
    return new CaptureError(
      "mic-denied",
      "Microphone access was denied. Allow microphone access and try again.",
    );
  }

  if (name === "NotFoundError") {
    return new CaptureError(
      "mic-not-found",
      "No microphone was found. Connect a microphone and try again.",
    );
  }

  return new CaptureError("unknown", getErrorMessage(err));
};

const createAudioGraph = async (
  micStream: MediaStream,
  displayStream: MediaStream,
): Promise<AudioGraph> => {
  const audioContext = new AudioContext({ sampleRate: SAMPLE_RATE });

  try {
    if (audioContext.state === "suspended") {
      await audioContext.resume();
    }

    const micSource = audioContext.createMediaStreamSource(micStream);
    const systemSource = audioContext.createMediaStreamSource(displayStream);

    return { audioContext, micSource, systemSource };
  } catch (err) {
    await closeContext(audioContext).catch(() => undefined);
    throw err;
  }
};

export const startCapture = async (
  onEnded: () => void,
): Promise<CaptureSession> => {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    throw new CaptureError(
      "unsupported",
      "Your browser does not support screen and audio capture.",
    );
  }

  const displayStream = await navigator.mediaDevices
    .getDisplayMedia({ video: { frameRate: 1 }, audio: true })
    .catch((err: unknown) => {
      throw toDisplayError(err);
    });

  if (displayStream.getAudioTracks().length === 0) {
    stopTracks(displayStream);
    throw new CaptureError(
      "no-system-audio",
      'No system audio was shared. Share a whole screen or a browser tab and tick "Share audio".',
    );
  }

  const micStream = await navigator.mediaDevices
    .getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    })
    .catch((err: unknown) => {
      stopTracks(displayStream);
      throw toMicError(err);
    });

  const { audioContext, micSource, systemSource } = await createAudioGraph(
    micStream,
    displayStream,
  ).catch((err: unknown) => {
    stopTracks(displayStream);
    stopTracks(micStream);
    throw new CaptureError("unknown", getErrorMessage(err));
  });

  const tracks = [...displayStream.getTracks(), ...micStream.getTracks()];
  let stopped = false;

  const handleTrackEnded = () => {
    if (stopped) {
      return;
    }

    void stop()
      .catch(() => undefined)
      .then(() => onEnded());
  };

  const stop = async () => {
    if (stopped) {
      return;
    }

    stopped = true;

    tracks.forEach((track) => {
      track.removeEventListener("ended", handleTrackEnded);
      track.stop();
    });

    micSource.disconnect();
    systemSource.disconnect();
    await closeContext(audioContext);
  };

  tracks.forEach((track) => {
    track.addEventListener("ended", handleTrackEnded);
  });

  return { audioContext, micSource, systemSource, stop };
};
