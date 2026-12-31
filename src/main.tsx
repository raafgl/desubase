import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { boot, prepare } from './data/boot';
import { offerLink } from './data/lookup';
import { LanguageProvider } from './i18n';
import { entry } from './lib/entry';
import { watchForUpdates } from './lib/update';
import './styles/fonts.css';
import './styles/base.css';
import './styles/app.css';
import './styles/form.css';

// The app says where each section is left, also when a modal is closed with Back.
window.history.scrollRestoration = 'manual';
await prepare();
if (typeof entry.shared === 'object') offerLink(entry.shared.link);
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>
);
void boot();
watchForUpdates();
