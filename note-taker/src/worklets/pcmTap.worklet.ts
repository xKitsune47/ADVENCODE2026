const PROCESSOR_NAME = "pcm-tap";
const CHUNK_SIZE = 1600;

const getRms = (samples: Float32Array) => {
  let sum = 0;

  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }

  return Math.sqrt(sum / samples.length);
};

class PcmTapProcessor extends AudioWorkletProcessor {
  private buffer = new Float32Array(CHUNK_SIZE);
  private length = 0;

  process(inputs: Float32Array[][]) {
    const channel = inputs[0]?.[0];

    if (!channel) {
      return true;
    }

    let offset = 0;

    while (offset < channel.length) {
      const count = Math.min(
        CHUNK_SIZE - this.length,
        channel.length - offset,
      );
      this.buffer.set(channel.subarray(offset, offset + count), this.length);
      this.length += count;
      offset += count;

      if (this.length === CHUNK_SIZE) {
        this.flush();
      }
    }

    return true;
  }

  private flush() {
    const samples = this.buffer;
    this.buffer = new Float32Array(CHUNK_SIZE);
    this.length = 0;
    this.port.postMessage({ samples, rms: getRms(samples) }, [
      samples.buffer,
    ]);
  }
}

registerProcessor(PROCESSOR_NAME, PcmTapProcessor);
