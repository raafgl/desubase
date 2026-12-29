import type { MainView, Shelf } from '../types';
import { findSeriesLink } from './links';

/** What the app was opened for: a shortcut of its icon, or something shared from another app. */
interface Entry {
  view?: MainView;
  /** What was shared has a link to a series, or it has not. */
  shared?: { link: string; shelf: Shelf } | 'nothing';
}

function readEntry(): Entry {
  const asked = new URLSearchParams(window.location.search);
  const text = ['url', 'text', 'title'].map((name) => asked.get(name) ?? '').join(' ');
  const view = asked.get('view');
  if (view || text.trim()) {
    // A reload is not another request.
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.hash);
  }
  if (text.trim()) return { view: 'add', shared: findSeriesLink(text) ?? 'nothing' };
  return { view: view === 'add' || view === 'search' ? view : undefined };
}

export const entry = readEntry();
