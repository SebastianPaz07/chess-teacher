import { useCallback, useEffect, useRef, useState } from 'react';

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
}

const Api = (): (new () => Recognition) | undefined => {
  const w = typeof window === 'undefined' ? undefined : (window as unknown as Record<string, new () => Recognition>);
  return w?.SpeechRecognition ?? w?.webkitSpeechRecognition;
};

const ERRORS: Record<string, string> = {
  'not-allowed': 'No hay permiso para usar el micrófono. Actívalo en el navegador.',
  'service-not-allowed': 'Este navegador no permite el dictado por voz.',
  'audio-capture': 'No se encontró un micrófono.',
  network: 'El dictado necesita conexión a internet.',
};

/** Escucha seguida con el reconocimiento de voz del navegador; entrega cada frase terminada. */
export function useSpeech(onText: (text: string) => void, lang = 'es-CO') {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = useRef<Recognition | null>(null);
  const handler = useRef(onText);
  handler.current = onText;

  const stop = useCallback(() => {
    const rec = current.current;
    current.current = null;
    rec?.abort();
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const Recognizer = Api();
    if (!Recognizer || current.current) return;
    const rec = new Recognizer();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) handler.current(e.results[i][0].transcript);
    };
    rec.onerror = (e) => {
      if (!ERRORS[e.error]) return; // silencios y cortes: se reinicia solo
      setError(ERRORS[e.error]);
      stop();
    };
    // El navegador se detiene tras un silencio; se reanuda mientras siga activo
    rec.onend = () => {
      if (current.current === rec) rec.start();
    };
    current.current = rec;
    setError(null);
    setListening(true);
    rec.start();
  }, [lang, stop]);

  // Al salir de la pantalla se apaga el micrófono
  useEffect(() => stop, [stop]);

  return { supported: !!Api(), listening, error, start, stop };
}
