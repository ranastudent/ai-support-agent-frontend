/* Turns the sound of the microphone into 16-bit numbers at 16 kHz, in pieces of 0.1 seconds. */
const RATE = 16_000;
const PIECE = RATE / 10;

class Pcm extends AudioWorkletProcessor {
  constructor() {
    super();
    this.piece = new Int16Array(PIECE);
    this.length = 0;
    this.sum = 0;
    this.count = 0;
    this.passed = 0;
    this.port.onmessage = () => {
      this.send();
      this.port.postMessage('done');
    };
  }

  send() {
    if (this.length === 0) return;
    const piece = this.piece.slice(0, this.length);
    this.length = 0;
    this.port.postMessage(piece.buffer, [piece.buffer]);
  }

  process([[sound]]) {
    // Each number is the average of the samples that it replaces.
    for (const sample of sound ?? []) {
      this.sum += sample;
      this.count += 1;
      this.passed += RATE;
      if (this.passed < sampleRate) continue;
      this.passed -= sampleRate;
      const value = Math.max(-1, Math.min(1, this.sum / this.count));
      this.piece[this.length++] = value * 32_767;
      this.sum = 0;
      this.count = 0;
      if (this.length === PIECE) this.send();
    }
    return true;
  }
}

registerProcessor('pcm', Pcm);
