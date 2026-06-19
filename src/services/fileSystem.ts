import type { Photo } from '../db/types';
import { generateThumbnail } from './thumbnail';
import { readExif } from './exif';
import { upsertPhoto } from '../db/database';

const SUPPORTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']);

function isImageFile(file: File): boolean {
  if (SUPPORTED_TYPES.has(file.type)) return true;
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return ['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif'].includes(ext);
}

async function hashFile(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const hashBuf = await crypto.subtle.digest('SHA-1', buf);
  return Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({ width: 0, height: 0 });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

async function collectFiles(dirHandle: FileSystemDirectoryHandle, path = ''): Promise<{ file: File; path: string }[]> {
  const results: { file: File; path: string }[] = [];
  for await (const [name, handle] of dirHandle.entries()) {
    if (handle.kind === 'file') {
      const fileHandle = handle as FileSystemFileHandle;
      const file = await fileHandle.getFile();
      if (isImageFile(file)) {
        results.push({ file, path: path ? `${path}/${name}` : name });
      }
    } else if (handle.kind === 'directory') {
      const subResults = await collectFiles(handle as FileSystemDirectoryHandle, path ? `${path}/${name}` : name);
      results.push(...subResults);
    }
  }
  return results;
}

export interface ScanProgress {
  total: number;
  processed: number;
  current: string;
  done: boolean;
}

async function processFiles(
  files: File[],
  onProgress: (progress: ScanProgress) => void,
  onPhoto: (photo: Photo) => void
): Promise<void> {
  const imageFiles = files.filter(isImageFile);
  const total = imageFiles.length;

  onProgress({ total, processed: 0, current: `${total} fotos encontradas`, done: false });

  for (let i = 0; i < imageFiles.length; i++) {
    const file = imageFiles[i];
    onProgress({ total, processed: i, current: file.name, done: false });
    try {
      const [id, dims, thumbnail, exifData] = await Promise.all([
        hashFile(file),
        getImageDimensions(file),
        generateThumbnail(file),
        readExif(file),
      ]);
      const photo: Photo = {
        id,
        filePath: file.name,
        fileName: file.name,
        width: dims.width,
        height: dims.height,
        sizeBytes: file.size,
        takenAt: exifData.takenAt ?? file.lastModified,
        importedAt: Date.now(),
        mimeType: file.type || 'image/jpeg',
        cameraMake: exifData.cameraMake,
        cameraModel: exifData.cameraModel,
        latitude: exifData.latitude,
        longitude: exifData.longitude,
        exif: exifData.raw,
        faceIds: [],
        autoTags: [],
        userTags: [],
        albumIds: [],
        isFavorite: false,
        isHidden: false,
        thumbnailDataUrl: thumbnail,
      };
      await upsertPhoto(photo);
      onPhoto(photo);
    } catch (err) {
      console.warn(`Erro ao processar ${file.name}:`, err);
    }
  }
  onProgress({ total, processed: total, current: 'Concluído!', done: true });
}

export async function openFilesAndIndex(
  onProgress: (progress: ScanProgress) => void,
  onPhoto: (photo: Photo) => void
): Promise<void> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = 'image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif';
    input.onchange = async () => {
      const files = Array.from(input.files ?? []);
      if (files.length === 0) { resolve(); return; }
      onProgress({ total: 0, processed: 0, current: 'Lendo arquivos...', done: false });
      await processFiles(files, onProgress, onPhoto);
      resolve();
    };
    input.oncancel = () => resolve();
    input.click();
  });
}

export async function openFolderAndIndex(
  onProgress: (progress: ScanProgress) => void,
  onPhoto: (photo: Photo) => void
): Promise<void> {
  let dirHandle: FileSystemDirectoryHandle;
  try {
    dirHandle = await (window as unknown as { showDirectoryPicker: () => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker();
  } catch {
    return;
  }

  onProgress({ total: 0, processed: 0, current: 'Escaneando pasta...', done: false });

  const entries = await collectFiles(dirHandle);
  const imageFiles = entries.filter(e => isImageFile(e.file));
  const total = imageFiles.length;
  onProgress({ total, processed: 0, current: `${total} fotos encontradas`, done: false });

  for (let i = 0; i < imageFiles.length; i++) {
    const { file, path } = imageFiles[i];
    onProgress({ total, processed: i, current: file.name, done: false });
    try {
      const [id, dims, thumbnail, exifData] = await Promise.all([
        hashFile(file),
        getImageDimensions(file),
        generateThumbnail(file),
        readExif(file),
      ]);
      const photo: Photo = {
        id,
        filePath: path,
        fileName: file.name,
        width: dims.width,
        height: dims.height,
        sizeBytes: file.size,
        takenAt: exifData.takenAt ?? file.lastModified,
        importedAt: Date.now(),
        mimeType: file.type || 'image/jpeg',
        cameraMake: exifData.cameraMake,
        cameraModel: exifData.cameraModel,
        latitude: exifData.latitude,
        longitude: exifData.longitude,
        exif: exifData.raw,
        faceIds: [],
        autoTags: [],
        userTags: [],
        albumIds: [],
        isFavorite: false,
        isHidden: false,
        thumbnailDataUrl: thumbnail,
      };
      await upsertPhoto(photo);
      onPhoto(photo);
    } catch (err) {
      console.warn(`Erro ao processar ${file.name}:`, err);
    }
  }

  onProgress({ total, processed: total, current: 'Concluído!', done: true });
}
