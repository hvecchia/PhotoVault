import { create } from 'zustand';

interface UIState {
  viewerPhotoId: string | null;
  editorPhotoId: string | null;
  sidebarOpen: boolean;
  theme: 'dark' | 'light';

  openViewer: (id: string) => void;
  closeViewer: () => void;
  openEditor: (id: string) => void;
  closeEditor: () => void;
  toggleSidebar: () => void;
  toggleTheme: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  viewerPhotoId: null,
  editorPhotoId: null,
  sidebarOpen: true,
  theme: 'dark',

  openViewer: (id) => set({ viewerPhotoId: id }),
  closeViewer: () => set({ viewerPhotoId: null }),
  openEditor: (id) => set({ editorPhotoId: id, viewerPhotoId: null }),
  closeEditor: () => set({ editorPhotoId: null }),
  toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),
  toggleTheme: () => set(s => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
}));
