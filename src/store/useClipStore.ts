import { create } from 'zustand';
import { clipService, type ClipWorkerStatus } from '../services/clipService';
import { db } from '../db/database';
import { useLibraryStore } from './useLibraryStore';
import type { Photo } from '../db/types';

export interface SemanticResult {
  photoId: string;
  score: number;
}

interface ClipState {
  status: ClipWorkerStatus;
  indexingTotal: number;
  indexingProcessed: number;
  searchResults: SemanticResult[] | null;

  initialize: () => void;
  startIndexing: () => Promise<void>;
  search: (query: string) => Promise<void>;
  clearSearch: () => void;
}

function dotProduct(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

export const useClipStore = create<ClipState>((set, get) => ({
  status: 'idle',
  indexingTotal: 0,
  indexingProcessed: 0,
  searchResults: null,

  initialize: () => {
    clipService.init({
      onStatusChange: (status) => {
        set({ status });
        if (status === 'ready') get().startIndexing();
      },
      onPhotoIndexed: async (id, embedding, autoTags) => {
        const patch: Partial<Photo> = { embedding };
        const photo = await db.photos.get(id);
        if (photo && photo.autoTags.length === 0 && autoTags.length > 0) {
          patch.autoTags = autoTags;
        }
        await db.photos.update(id, patch);
        useLibraryStore.getState().patchPhoto(id, patch);
        set(s => ({ indexingProcessed: s.indexingProcessed + 1 }));
      },
    });
  },

  startIndexing: async () => {
    const photos = await db.photos.filter(p => !p.isHidden && !p.embedding).toArray();
    if (photos.length === 0) return;
    set({ indexingTotal: photos.length, indexingProcessed: 0 });
    for (const photo of photos) {
      if (photo.thumbnailDataUrl) {
        clipService.indexPhoto(photo.id, photo.thumbnailDataUrl);
      }
    }
  },

  search: async (query: string) => {
    if (get().status !== 'ready' || !query.trim()) return;
    const textEmb = await clipService.embedText(query.trim());
    const photos = await db.photos.filter(p => !p.isHidden && Array.isArray(p.embedding)).toArray();
    const results: SemanticResult[] = photos
      .map(p => ({ photoId: p.id, score: dotProduct(textEmb, p.embedding!) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 60);
    set({ searchResults: results });
  },

  clearSearch: () => set({ searchResults: null }),
}));
