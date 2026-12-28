import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { boot, prepare } from './data/boot';
import { LanguageProvider } from './i18n';
import { watchForUpdates } from './lib/update';
import './styles/base.css';
import './styles/app.css';

// The app says where each section is left, also when a modal is closed with Back.
window.history.scrollRestoration = 'manual';
await prepare();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>
);
void boot();
watchForUpdates();
