import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import '@/features/install/installPrompt';
import { restoreCachedPuzzles } from '@/services/lichess/lichessPuzzles';
import '@/styles/global.css';

// Los ejercicios de Lichess del plan se guardan en el dispositivo: hay que
// registrarlos al arrancar para que la práctica del día los encuentre tras recargar.
restoreCachedPuzzles();

// PWA: solo en producción, para no cachear nada mientras se desarrolla
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
