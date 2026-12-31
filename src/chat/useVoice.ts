import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage, type LiveSession, type VoiceLanguage } from '../api/client';
import { startLiveWords, type LiveWords } from './live';
import { startRecording, type Recording } from './recorder';

type Options = {
  openLive: (language: VoiceLanguage) => Promise<LiveSession>;
  transcribe: (sound: Blob, language: VoiceLanguage) => Promise<string>;
  /** Gets the words when the customer is done. */
  onText: (words: string) => void;
};

const STORAGE_KEY = 'chat-voice-language';

function readLanguage(): VoiceLanguage {
  try {
    const chosen = localStorage.getItem(STORAGE_KEY);
    if (chosen === 'bn' || chosen === 'en') return chosen;
  } catch {
    // Browsers can forbid storage inside another website.
  }
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  return timeZone === 'Asia/Dhaka' || navigator.language.startsWith('bn') ? 'bn' : 'en';
}

/** How long the customer waits for the second reading when the live words are there. */
const CHECK_MS = 3_000;

const wait = (ms: number) => new Promise<null>((resolve) => setTimeout(resolve, ms, null));

const hasBengali = (text: string) => /\p{Script=Bengali}/u.test(text);

/** The microphone of the chat: words appear while the customer speaks. */
export function useVoice({ openLive, transcribe, onText }: Options) {
  const [phase, setPhase] = useState<'idle' | 'starting' | 'speaking' | 'writing'>('idle');
  const [recording, setRecording] = useState<Recording | null>(null);
  const [words, setWords] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [language, setLanguage] = useState(readLanguage);
  const active = useRef<{ recording: Recording; live: LiveWords } | null>(null);
  /** What belongs to an earlier recording must not appear in a later one. */
  const round = useRef(0);

  /** Turns the microphone off and forgets what was said. */
  const cancel = useCallback(() => {
    round.current += 1;
    active.current?.live.cancel();
    active.current?.recording.cancel();
    active.current = null;
    setRecording(null);
    setWords('');
    setPhase('idle');
  }, []);

  // The microphone must not stay on when the chat is gone.
  useEffect(
    () => () => {
      round.current += 1;
      active.current?.live.cancel();
      active.current?.recording.cancel();
    },
    [],
  );

  async function start(spoken = language) {
    cancel();
    const mine = round.current;
    setProblem(null);
    setPhase('starting');
    try {
      const started = await startRecording();
      if (mine !== round.current) return started.cancel();
      const show = (text: string) => mine === round.current && setWords(text);
      const live = startLiveWords(started.stream, () => openLive(spoken), show);
      active.current = { recording: started, live };
      setRecording(started);
      setPhase('speaking');
    } catch (error) {
      if (mine !== round.current) return;
      setProblem(error instanceof Error ? error.message : errorMessage(error));
      setPhase('idle');
    }
  }

  /**
   * The live words sometimes miss the last word, so the whole recording is read once more. The live
   * words stay when that fails or takes long.
   */
  async function finish() {
    if (!active.current || phase !== 'speaking') return;
    const mine = round.current;
    const { recording: ended, live } = active.current;
    setPhase('writing');
    const heard = (await live.finish()) ?? '';
    const sound = await ended.finish();
    if (mine !== round.current) return;
    let text = heard;
    let trouble: string | null = null;
    try {
      const whole = transcribe(sound, language);
      const usable = heard && (language !== 'bn' || hasBengali(heard));
      text = (await (usable ? Promise.race([whole, wait(CHECK_MS)]) : whole)) || heard;
    } catch (error) {
      if (!heard) trouble = errorMessage(error);
    }
    if (mine !== round.current) return;
    cancel();
    setProblem(trouble);
    onText(text);
  }

  /** Ends the recording, to send it as it is. */
  async function takeSound(): Promise<Blob | null> {
    if (!active.current || phase !== 'speaking') return null;
    const sound = await active.current.recording.finish();
    cancel();
    return sound;
  }

  return {
    phase,
    recording,
    words,
    problem,
    language,
    start: () => start(),
    /** What was said so far was heard in the wrong language, so the recording starts again. */
    choose: (chosen: VoiceLanguage) => {
      if (chosen === language) return;
      setLanguage(chosen);
      try {
        localStorage.setItem(STORAGE_KEY, chosen);
      } catch {
        // See `readLanguage`.
      }
      if (phase === 'speaking') void start(chosen);
    },
    finish,
    takeSound,
    cancel,
  };
}
