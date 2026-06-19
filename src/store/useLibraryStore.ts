import { create } from 'zustand';
import type { Photo, Album, LibraryFilter, SortField, SortDir, SmartRule } from '../db/types';
import { db, getPhotos, createAlbum, createSmartAlbum, addPhotosToAlbum, removePhotosFromAlbum, deleteAlbum, deletePhotos, toggleFavorite, updatePhotoTags, updateAutoTags } from '../db/database';

interface ScanState {
  scanning: boolean;
  total: number;
  processed: number;
  currentFile: string;
}

interface LibraryState {
  photos: Photo[];
  albums: Album[];
  allTags: { name: string; count: number }[];
  availableYears: number[];
  filter: LibraryFilter;
  sortField: SortField;
  sortDir: SortDir;
  selectedIds: Set<string>;
  activeView: 'library' | 'album' | 'favorites' | 'tags' | 'people';
  activeAlbumId?: string;
  activeTag?: string;
  activePersonId?: string;
  scanState: ScanState;
  gridZoom: number;

  loadPhotos: () => Promise<void>;
  loadAlbums: () => Promise<void>;
  loadTags: () => Promise<void>;
  loadAvailableYears: () => Promise<void>;
  setFilter: (filter: Partial<LibraryFilter>) => void;
  setSortField: (field: SortField) => void;
  setSortDir: (dir: SortDir) => void;
  selectPhoto: (id: string, multi?: boolean) => void;
  selectAll: () => void;
  clearSelection: () => void;
  setView: (view: LibraryState['activeView'], albumId?: string, tag?: string, personId?: string) => void;
  setScanState: (state: Partial<ScanState>) => void;
  addScannedPhoto: (photo: Photo) => void;
  setGridZoom: (zoom: number) => void;
  toggleFavoritePhoto: (id: string) => Promise<void>;
  updateTags: (id: string, tags: string[]) => Promise<void>;
  acceptAutoTag: (photoId: string, tag: string) => Promise<void>;
  rejectAutoTag: (photoId: string, tag: string) => Promise<void>;
  patchPhoto: (id: string, patch: Partial<Photo>) => void;
  createNewAlbum: (name: string, description?: string) => Promise<Album>;
  createSmartAlbum: (name: string, rules: SmartRule[]) => Promise<Album>;
  addToAlbum: (albumId: string, photoIds: string[]) => Promise<void>;
  removeFromAlbum: (albumId: string, photoIds: string[]) => Promise<void>;
  deleteAlbumById: (albumId: string) => Promise<void>;
  deleteSelectedPhotos: () => Promise<void>;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  photos: [],
  albums: [],
  allTags: [],
  availableYears: [],
  filter: {},
  sortField: 'takenAt',
  sortDir: 'desc',
  selectedIds: new Set(),
  activeView: 'library',
  scanState: { scanning: false, total: 0, processed: 0, currentFile: '' },
  gridZoom: 2,

  loadPhotos: async () => {
    const { filter, activeView, activeAlbumId, activeTag, activePersonId, sortField, sortDir } = get();
    const f = { ...filter };
    if (activeView === 'favorites') f.favoritesOnly = true;
    if (activeView === 'album' && activeAlbumId) f.albumId = activeAlbumId;
    if (activeView === 'tags' && activeTag) f.tags = [activeTag];
    if (activeView === 'people' && activePersonId) f.personId = activePersonId;
    let photos = await getPhotos(f);
    photos = [...photos].sort((a, b) => {
      const av = a[sortField];
      const bv = b[sortField];
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      const an = av as number;
      const bn = bv as number;
      return sortDir === 'asc' ? an - bn : bn - an;
    });
    set({ photos });
  },

  loadAlbums: async () => {
    const albums = await db.albums.orderBy('createdAt').reverse().toArray();
    set({ albums });
  },

  loadTags: async () => {
    const photos = await db.photos.filter(p => !p.isHidden).toArray();
    const counts = new Map<string, number>();
    for (const p of photos) {
      for (const t of [...p.userTags, ...p.autoTags]) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    const allTags = [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
    set({ allTags });
  },

  loadAvailableYears: async () => {
    const photos = await db.photos.filter(p => !p.isHidden).toArray();
    const years = [...new Set(photos.map(p => new Date(p.takenAt).getFullYear()))].sort((a, b) => b - a);
    set({ availableYears: years });
  },

  setFilter: (filter) => {
    set(s => ({ filter: { ...s.filter, ...filter } }));
    get().loadPhotos();
  },

  setSortField: (sortField) => { set({ sortField }); get().loadPhotos(); },
  setSortDir: (sortDir) => { set({ sortDir }); get().loadPhotos(); },

  selectPhoto: (id, multi = false) => {
    set(s => {
      const next = new Set(multi ? s.selectedIds : []);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { selectedIds: next };
    });
  },

  selectAll: () => set(s => ({ selectedIds: new Set(s.photos.map(p => p.id)) })),
  clearSelection: () => set({ selectedIds: new Set() }),

  setView: (view, albumId, tag, personId) => {
    set({ activeView: view, activeAlbumId: albumId, activeTag: tag, activePersonId: personId, selectedIds: new Set(), filter: {} });
    get().loadPhotos();
  },

  setScanState: (state) => set(s => ({ scanState: { ...s.scanState, ...state } })),

  addScannedPhoto: (photo) => set(s => ({ photos: [photo, ...s.photos] })),

  setGridZoom: (gridZoom) => set({ gridZoom }),

  toggleFavoritePhoto: async (id) => {
    await toggleFavorite(id);
    set(s => ({
      photos: s.photos.map(p => p.id === id ? { ...p, isFavorite: !p.isFavorite } : p),
    }));
  },

  updateTags: async (id, tags) => {
    await updatePhotoTags(id, tags);
    set(s => ({
      photos: s.photos.map(p => p.id === id ? { ...p, userTags: tags } : p),
    }));
    get().loadTags();
  },

  acceptAutoTag: async (photoId, tag) => {
    const photo = get().photos.find(p => p.id === photoId);
    if (!photo) return;
    const newAutoTags = photo.autoTags.filter(t => t !== tag);
    const newUserTags = [...new Set([...photo.userTags, tag])];
    await updateAutoTags(photoId, newAutoTags);
    await updatePhotoTags(photoId, newUserTags);
    set(s => ({
      photos: s.photos.map(p => p.id === photoId ? { ...p, autoTags: newAutoTags, userTags: newUserTags } : p),
    }));
    get().loadTags();
  },

  rejectAutoTag: async (photoId, tag) => {
    const photo = get().photos.find(p => p.id === photoId);
    if (!photo) return;
    const newAutoTags = photo.autoTags.filter(t => t !== tag);
    await updateAutoTags(photoId, newAutoTags);
    set(s => ({
      photos: s.photos.map(p => p.id === photoId ? { ...p, autoTags: newAutoTags } : p),
    }));
  },

  patchPhoto: (id, patch) => {
    set(s => ({
      photos: s.photos.map(p => p.id === id ? { ...p, ...patch } : p),
    }));
  },

  createNewAlbum: async (name, description) => {
    const album = await createAlbum(name, description);
    await get().loadAlbums();
    return album;
  },

  createSmartAlbum: async (name, rules) => {
    const album = await createSmartAlbum(name, rules);
    await get().loadAlbums();
    return album;
  },

  addToAlbum: async (albumId, photoIds) => {
    await addPhotosToAlbum(albumId, photoIds);
    await get().loadAlbums();
    await get().loadPhotos();
  },

  removeFromAlbum: async (albumId, photoIds) => {
    await removePhotosFromAlbum(albumId, photoIds);
    await get().loadAlbums();
    await get().loadPhotos();
  },

  deleteAlbumById: async (albumId) => {
    await deleteAlbum(albumId);
    set(s => ({
      activeView: s.activeAlbumId === albumId ? 'library' : s.activeView,
      activeAlbumId: s.activeAlbumId === albumId ? undefined : s.activeAlbumId,
    }));
    await get().loadAlbums();
    await get().loadPhotos();
  },

  deleteSelectedPhotos: async () => {
    const ids = [...get().selectedIds];
    if (ids.length === 0) return;
    await deletePhotos(ids);
    set(s => ({
      photos: s.photos.filter(p => !ids.includes(p.id)),
      selectedIds: new Set(),
    }));
    await get().loadTags();
    await get().loadAvailableYears();
    await get().loadAlbums();
  },
}));
