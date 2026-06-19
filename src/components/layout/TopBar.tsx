import { useState, useRef, useEffect } from 'react';
import { useLibraryStore } from '../../store/useLibraryStore';
import { useUIStore } from '../../store/useUIStore';
import { useClipStore } from '../../store/useClipStore';

export function TopBar() {
  const [query, setQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showAlbumPicker, setShowAlbumPicker] = useState(false);
  const albumPickerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { setFilter, scanState, photos, selectedIds, clearSelection, deleteSelectedPhotos, albums, addToAlbum } = useLibraryStore();
  const { toggleSidebar, toggleTheme, theme } = useUIStore();
  const { status: clipStatus, search, clearSearch } = useClipStore();

  const isSemanticReady = clipStatus === 'ready';

  useEffect(() => { setConfirmDelete(false); setShowAlbumPicker(false); }, [selectedIds.size]);

  // Close album picker on outside click
  useEffect(() => {
    if (!showAlbumPicker) return;
    const handler = (e: MouseEvent) => {
      if (albumPickerRef.current && !albumPickerRef.current.contains(e.target as Node)) {
        setShowAlbumPicker(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showAlbumPicker]);

  const handleSearch = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!value.trim()) {
      clearSearch();
      setFilter({ searchQuery: undefined });
      return;
    }

    debounceRef.current = setTimeout(() => {
      if (isSemanticReady) {
        search(value);
        setFilter({ searchQuery: undefined });
      } else {
        setFilter({ searchQuery: value });
      }
    }, 400);
  };

  const placeholder = isSemanticReady
    ? 'Busca semântica — descreva a foto em palavras...'
    : clipStatus === 'loading'
    ? 'Carregando IA...'
    : 'Buscar por nome, tag ou data...';

  return (
    <header className="flex items-center gap-3 px-4 h-12 border-b border-white/8 bg-neutral-950/90 backdrop-blur shrink-0 z-10">
      <button
        onClick={toggleSidebar}
        className="p-1.5 rounded hover:bg-white/8 text-neutral-400 hover:text-white transition-colors"
        title="Alternar sidebar"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      <div className="flex items-center gap-1.5 mr-2">
        <div className="w-5 h-5 rounded bg-violet-500 flex items-center justify-center">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" />
          </svg>
        </div>
        <span className="text-sm font-semibold text-white">PhotoVault</span>
      </div>

      <div className="flex-1 max-w-xl relative">
        {clipStatus === 'loading' ? (
          <div className="absolute left-2.5 top-1/2 -translate-y-1/2">
            <div className="w-3.5 h-3.5 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : isSemanticReady ? (
          <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 text-violet-400" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-500" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        )}
        <input
          type="text"
          value={query}
          onChange={e => handleSearch(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-white/6 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-violet-500/60 focus:bg-white/8 transition-all"
        />
        {isSemanticReady && (
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-violet-500 font-medium pointer-events-none">
            IA
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 ml-auto">
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
          className="p-1.5 rounded hover:bg-white/8 text-neutral-400 hover:text-white transition-colors"
        >
          {theme === 'dark' ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>
      </div>

      <div className="flex items-center gap-2 text-xs text-neutral-500">
        {scanState.scanning && (
          <div className="flex items-center gap-2 text-violet-400">
            <div className="w-3 h-3 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
            <span>{scanState.processed}/{scanState.total} fotos</span>
          </div>
        )}
        {!scanState.scanning && photos.length > 0 && (
          <span>{photos.length.toLocaleString('pt-BR')} fotos</span>
        )}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2">
            <button onClick={clearSelection} className="text-violet-400 hover:text-violet-300">
              {selectedIds.size} selecionada{selectedIds.size > 1 ? 's' : ''} ×
            </button>
            {/* Add to album */}
            {albums.length > 0 && !confirmDelete && (
              <div className="relative" ref={albumPickerRef}>
                <button
                  onClick={() => setShowAlbumPicker(v => !v)}
                  title="Adicionar a álbum"
                  className="p-1 rounded text-neutral-500 hover:text-violet-400 hover:bg-violet-500/10 transition-colors"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                    <line x1="12" y1="11" x2="12" y2="17" /><line x1="9" y1="14" x2="15" y2="14" />
                  </svg>
                </button>
                {showAlbumPicker && (
                  <div className="absolute right-0 top-full mt-1 bg-neutral-900 border border-white/12 rounded-lg shadow-xl z-50 min-w-[160px] py-1 overflow-hidden">
                    <p className="text-[10px] text-neutral-600 uppercase tracking-wider px-3 py-1.5">Adicionar a álbum</p>
                    {albums.filter(a => !a.isSmartAlbum).map(album => (
                      <button
                        key={album.id}
                        onClick={async () => {
                          await addToAlbum(album.id, [...selectedIds]);
                          setShowAlbumPicker(false);
                          clearSelection();
                        }}
                        className="w-full text-left px-3 py-1.5 text-sm text-neutral-300 hover:bg-white/8 hover:text-white transition-colors truncate"
                      >
                        {album.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <span className="text-red-400">Remover {selectedIds.size}?</span>
                <button
                  onClick={async () => { await deleteSelectedPhotos(); setConfirmDelete(false); }}
                  className="px-2 py-0.5 bg-red-600 hover:bg-red-500 text-white rounded text-xs transition-colors"
                >
                  Sim
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 py-0.5 bg-white/8 hover:bg-white/15 text-neutral-300 rounded text-xs transition-colors"
                >
                  Não
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                title="Remover da biblioteca (Delete)"
                className="p-1 rounded text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6M14 11v6" />
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
