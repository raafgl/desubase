interface ClaudeDownloads {
  save(file: { filename: string; data: Blob }): Promise<unknown>;
}

/** Hands a file to the person. Resolves to false when they or the browser refuse it. */
export async function saveFile(filename: string, data: Blob) {
  // Inside Claude, ordinary download links are blocked and the viewer saves the file instead.
  if (window.claude) {
    const downloads = await window.claude.use<ClaudeDownloads>('downloads').catch(() => null);
    if (!downloads) return false;
    try {
      await downloads.save({ filename, data });
      return true;
    } catch {
      return false;
    }
  }
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
