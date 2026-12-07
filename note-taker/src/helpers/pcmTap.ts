import workletUrl from "../worklets/pcmTap.worklet.ts?worker&url";

type PcmChunk = {
  samples: Float32Array;
  rms: number;
};

type PcmTap = {
  dispose: () => void;
};

const PROCESSOR_NAME = "pcm-tap";

const loadedContexts = new WeakMap<BaseAudioContext, Promise<void>>();

const loadWorklet = (context: BaseAudioContext) => {
  const loaded = loadedContexts.get(context);

  if (loaded) {
    return loaded;
  }

  const loading = context.audioWorklet
    .addModule(workletUrl)
    .catch((err: unknown) => {
      loadedContexts.delete(context);
      throw err;
    });
  loadedContexts.set(context, loading);

  return loading;
};

const createPcmTap = async (
  context: BaseAudioContext,
  source: AudioNode,
  onChunk: (chunk: PcmChunk) => void,
): Promise<PcmTap> => {
  await loadWorklet(context);

  const node = new AudioWorkletNode(context, PROCESSOR_NAME, {
    numberOfInputs: 1,
    numberOfOutputs: 1,
    outputChannelCount: [1],
    channelCount: 1,
    channelCountMode: "explicit",
  });
  let disposed = false;

  node.port.onmessage = (event: MessageEvent<PcmChunk>) => {
    if (!disposed) {
      onChunk(event.data);
    }
  };

  source.connect(node);
  node.connect(context.destination);

  const dispose = () => {
    if (disposed) {
      return;
    }

    disposed = true;
    node.port.onmessage = null;
    node.port.close();
    node.disconnect();

    try {
      source.disconnect(node);
    } catch {
      return;
    }
  };

  return { dispose };
};

export type { PcmChunk, PcmTap };
export default createPcmTap;
