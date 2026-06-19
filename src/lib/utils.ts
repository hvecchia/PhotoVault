export function formatDate(ts: number): string {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(ts));
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function clsx(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function groupPhotosByDate(photos: { takenAt: number; id: string }[]): Map<string, typeof photos> {
  const groups = new Map<string, typeof photos>();
  for (const photo of photos) {
    const key = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(photo.takenAt));
    const arr = groups.get(key) ?? [];
    arr.push(photo);
    groups.set(key, arr);
  }
  return groups;
}

export function debounce<T extends (...args: unknown[]) => void>(fn: T, ms: number): T {
  let timer: ReturnType<typeof setTimeout>;
  return ((...args: unknown[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  }) as T;
}
