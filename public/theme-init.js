// Applies the saved mode before the first paint. Keep it in step with src/lib/theme.ts.
(() => {
  const root = document.documentElement;
  let choice = 'auto';
  try {
    choice = localStorage.getItem('desubase-theme') || 'auto';
  } catch {
    /* private browsing */
  }
  const host = root.getAttribute('data-theme');
  const prefersDark =
    host === 'dark' || host === 'light' ? host === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.mode = choice === 'dark' || (choice === 'auto' && prefersDark) ? 'dark' : 'light';
  // After a reload, the section that was open. Keep it in step with src/lib/place.ts.
  // And what it was opened for, in step with src/lib/entry.ts.
  const asked = new URLSearchParams(location.search);
  try {
    if (asked.has('url') || asked.has('text') || asked.has('title')) root.dataset.view = 'add';
    else if (asked.has('view')) root.dataset.view = asked.get('view') === 'search' ? 'search' : 'add';
    else root.dataset.view = JSON.parse(sessionStorage.getItem('desubase-visit')).view || 'database';
  } catch {
    root.dataset.view = 'database';
  }
})();
