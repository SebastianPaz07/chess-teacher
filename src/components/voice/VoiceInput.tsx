import { useState } from 'react';
import { Button } from '@/components/ui';
import { useSpeech } from './useSpeech';

interface VoiceInputProps {
  /** Aplica la orden y devuelve qué se hizo (o `null` si no se entendió) */
  onText: (text: string) => string | null;
  /** Ejemplo de lo que se puede decir */
  hint?: string;
}

/**
 * Botón de dictado reutilizable. La pantalla decide qué hacer con la frase
 * (con `parsePlacement`, `parseMove` u otro intérprete). No se muestra si el
 * navegador no reconoce voz.
 */
export function VoiceInput({ onText, hint }: VoiceInputProps) {
  const [last, setLast] = useState<{ heard: string; done: string | null } | null>(null);
  const { supported, listening, error, start, stop } = useSpeech((heard) => setLast({ heard, done: onText(heard) }));
  if (!supported) return null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
      <Button variant={listening ? 'accent' : 'secondary'} aria-pressed={listening} onClick={listening ? stop : start}>
        {listening ? 'Escuchando… (detener)' : 'Dictar con voz'}
      </Button>
      <p className="muted" role="status" style={{ margin: 0 }}>
        {error ?? (last ? `Oí «${last.heard.trim()}»: ${last.done ?? 'no entendí'}` : hint)}
      </p>
    </div>
  );
}
