/** The API refuses longer recordings. */
export const MAX_SECONDS = 60;

/** WebM is the smallest. Safari records MP4. */
const TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];

export const canRecord = () =>
  typeof MediaRecorder !== 'undefined' && navigator.mediaDevices?.getUserMedia !== undefined;

export type Recording = {
  stream: MediaStream;
  /** How loud it is now, from 0 to 1. */
  readLevel: () => number;
  /** Ends the recording and turns the microphone off. Later calls give the same recording. */
  finish: () => Promise<Blob>;
  /** Turns the microphone off and forgets everything. */
  cancel: () => void;
};

/** Asks for the microphone. Throws an error that can be shown to the customer. */
export async function startRecording(): Promise<Recording> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    });
  } catch (error) {
    throw new Error(
      error instanceof DOMException && error.name === 'NotFoundError'
        ? 'No microphone was found. Please type your message.'
        : 'The browser does not allow the microphone here. Allow it for this website, or type.',
      { cause: error },
    );
  }

  const recorder = new MediaRecorder(stream, {
    mimeType: TYPES.find((type) => MediaRecorder.isTypeSupported(type)),
    audioBitsPerSecond: 32_000,
  });
  const chunks: Blob[] = [];
  recorder.addEventListener('dataavailable', ({ data }) => chunks.push(data));
  const finished = new Promise<Blob>((resolve) => {
    recorder.addEventListener('stop', () => resolve(new Blob(chunks, { type: recorder.mimeType })));
  });
  const meter = createMeter(stream);
  recorder.start();

  const stop = () => {
    if (recorder.state !== 'inactive') recorder.stop();
    for (const track of stream.getTracks()) track.stop();
    meter.close();
  };
  return {
    stream,
    readLevel: meter.read,
    finish: () => {
      stop();
      return finished;
    },
    cancel: stop,
  };
}

function createMeter(stream: MediaStream) {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 512;
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Uint8Array(analyser.fftSize);
  return {
    read: () => {
      analyser.getByteTimeDomainData(samples);
      const loudest = samples.reduce((max, value) => Math.max(max, Math.abs(value - 128)), 0);
      // Quiet speech must be visible too.
      return Math.sqrt(loudest / 128);
    },
    close: () => {
      if (context.state !== 'closed') void context.close();
    },
  };
}

export const formatSeconds = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
