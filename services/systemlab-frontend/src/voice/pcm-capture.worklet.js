/* global AudioWorkletProcessor, registerProcessor, sampleRate */
// Runs on the audio thread. It hands the microphone's samples to the page in blocks of about 20 ms (the frame
// the voice detector works on), so the page never has to poll the level. It outputs nothing.
// Loaded with audioWorklet.addModule from browser.ts (createPcmCapture); it must stay plain JavaScript.

class PcmCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(Math.max(1, Math.round(sampleRate * 0.02)));
    this.filled = 0;
  }

  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;
    let offset = 0;
    while (offset < channel.length) {
      const take = Math.min(channel.length - offset, this.block.length - this.filled);
      this.block.set(channel.subarray(offset, offset + take), this.filled);
      this.filled += take;
      offset += take;
      if (this.filled === this.block.length) {
        this.port.postMessage(this.block.slice(0));
        this.filled = 0;
      }
    }
    return true;
  }
}

registerProcessor('pcm-capture', PcmCapture);
