/**
 * Síntesis y reconocimiento de voz del navegador (Web Speech API)
 * en español rioplatense (es-AR), según sección 8.4.
 */

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakSpanish(
  text: string,
  onEnd?: () => void,
): boolean {
  if (!isSpeechSynthesisSupported() || !text.trim()) return false;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "es-AR";
  utterance.rate = 0.9;
  utterance.pitch = 1;

  const voices = window.speechSynthesis.getVoices();
  const preferred =
    voices.find((v) => v.lang.toLowerCase() === "es-ar") ??
    voices.find((v) => v.lang.toLowerCase().startsWith("es"));
  if (preferred) {
    utterance.voice = preferred;
  }

  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
  return true;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0?: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructorLike = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructorLike | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructorLike;
    webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export interface SpeechRecognitionController {
  stop: () => void;
}

export function startSpeechRecognition(callbacks: {
  onTranscript: (text: string) => void;
  onEnd: () => void;
}): SpeechRecognitionController | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return null;

  const recognition = new Ctor();
  recognition.lang = "es-AR";
  recognition.interimResults = false;
  recognition.continuous = false;

  recognition.onresult = (event) => {
    const parts: string[] = [];
    for (let i = 0; i < event.results.length; i++) {
      const text = event.results[i]?.[0]?.transcript?.trim();
      if (text) parts.push(text);
    }
    if (parts.length > 0) {
      callbacks.onTranscript(parts.join(" "));
    }
  };

  recognition.onerror = () => {
    callbacks.onEnd();
  };

  recognition.onend = () => {
    callbacks.onEnd();
  };

  recognition.start();

  return {
    stop() {
      try {
        recognition.stop();
      } catch {
        // Ignorar si ya se detuvo
      }
    },
  };
}
