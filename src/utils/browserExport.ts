/**
 * Browser-only export helpers shared by the quote and draft panels.
 * Text exports are prefixed with a UTF-8 BOM so Arabic renders correctly when
 * the downloaded .txt is opened in apps that default to a legacy codepage.
 */
export function downloadTextFile(fileName: string, text: string): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob(['\uFEFF', text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function todayIsoDate(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
