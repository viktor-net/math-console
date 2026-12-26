export function safeName(name: string) {
  return name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/[ .]+$/, '') || 'Отчёт';
}

export function saveFile(name: string, extension: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = safeName(name.replace(/\.xlsx$/i, '')) + '.' + extension;
    link.click();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
