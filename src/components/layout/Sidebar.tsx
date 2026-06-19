import React, { useState } from 'react';
import { useLibraryStore } from '../../store/useLibraryStore';
import { useUIStore } from '../../store/useUIStore';
import { useClipStore } from '../../store/useClipStore';
import { usePeopleStore } from '../../store/usePeopleStore';
import { SmartAlbumModal } from '../library/SmartAlbumModal';
import { openFolderAndIndex, openFilesAndIndex } from '../../services/fileSystem';
import type { Photo } from '../../db/types';

function NavItem({
  icon, label, active, count, onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2.5 w-full px-3 py-1.5 rounded-lg text-sm transition-colors text-left ${
        active ? 'bg-violet-500/20 text-violet-300' : 'text-neutral-400 hover:text-white hover:bg-white/6'
      }`}
    >
      <span className="shrink-0">{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {count !== undefined && (
        <span className={`text-xs ${active ? 'text-violet-400' : 'text-neutral-600'}`}>{count}</span>
      )}
    </button>
  );
}

export function Sidebar() {
  const {
    activeView, activeAlbumId, activeTag,
    albums, allTags, photos,
    setView, createNewAlbum,
    setScanState, addScannedPhoto, loadTags, loadAlbums, loadAvailableYears,
    scanState,
  } = useLibraryStore();
  const { sidebarOpen } = useUIStore();
  const { status: clipStatus, indexingTotal, indexingProcessed, startIndexing } = useClipStore();
  const { persons } = usePeopleStore();
  const [newAlbumName, setNewAlbumName] = useState('');
  const [showAlbumInput, setShowAlbumInput] = useState(false);
  const [showSmartAlbumModal, setShowSmartAlbumModal] = useState(false);

  if (!sidebarOpen) return null;

  const handleProgress = (progress: { total: number; processed: number; current: string; done: boolean }) => {
    setScanState({
      total: progress.total,
      processed: progress.processed,
      currentFile: progress.current,
      scanning: !progress.done,
    });
    if (progress.done) {
      loadTags();
      loadAlbums();
      loadAvailableYears();
      startIndexing();
    }
  };

  const handleImportFiles = async () => {
    setScanState({ scanning: true });
    await openFilesAndIndex(handleProgress, (photo: Photo) => addScannedPhoto(photo));
  };

  const handleImportFolder = async () => {
    setScanState({ scanning: true });
    await openFolderAndIndex(handleProgress, (photo: Photo) => addScannedPhoto(photo));
  };

  const handleCreateAlbum = async () => {
    if (!newAlbumName.trim()) return;
    await createNewAlbum(newAlbumName.trim());
    setNewAlbumName('');
    setShowAlbumInput(false);
  };

  const favoritesCount = photos.filter(p => p.isFavorite).length;

  return (
    <>
    <aside className="flex flex-col w-60 shrink-0 bg-neutral-950 border-r border-white/8 overflow-y-auto">
      <div className="p-3 flex gap-1.5">
        <button
          onClick={handleImportFiles}
          disabled={scanState.scanning}
          title="Selecionar fotos individuais"
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-wait text-white text-sm font-medium transition-colors"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {scanState.scanning ? 'Importando...' : 'Fotos'}
        </button>
        <button
          onClick={handleImportFolder}
          disabled={scanState.scanning}
          title="Importar pasta inteira (incluindo subpastas)"
          className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-white/8 hover:bg-white/15 disabled:opacity-50 disabled:cursor-wait text-neutral-300 text-sm font-medium transition-colors"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>
          Pasta
        </button>
      </div>

      <nav className="flex-1 px-2 pb-3 space-y-0.5">
        <p className="text-[10px] font-semibold text-neutral-600 uppercase tracking-wider px-3 pt-2 pb-1">Biblioteca</p>

        <NavItem
          icon={<GridIcon />}
          label="Todas as Fotos"
          active={activeView === 'library'}
          count={photos.length}
          onClick={() => setView('library')}
        />
        <NavItem
          icon={<HeartIcon />}
          label="Favoritas"
          active={activeView === 'favorites'}
          count={favoritesCount || undefined}
          onClick={() => setView('favorites')}
        />
        <NavItem
          icon={<PeopleIcon />}
          label="Pessoas"
          active={activeView === 'people' && !useLibraryStore.getState().activePersonId}
          count={persons.length || undefined}
          onClick={() => setView('people')}
        />

        <p className="text-[10px] font-semibold text-neutral-600 uppercase tracking-wider px-3 pt-4 pb-1">Álbuns</p>

        {albums.map(album => (
          <NavItem
            key={album.id}
            icon={<FolderIcon />}
            label={album.name}
            active={activeView === 'album' && activeAlbumId === album.id}
            count={album.photoIds.length || undefined}
            onClick={() => setView('album', album.id)}
          />
        ))}

        {showAlbumInput ? (
          <div className="px-2 pt-1">
            <input
              autoFocus
              value={newAlbumName}
              onChange={e => setNewAlbumName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleCreateAlbum(); if (e.key === 'Escape') setShowAlbumInput(false); }}
              placeholder="Nome do álbum"
              className="w-full bg-white/8 border border-white/15 rounded px-2 py-1 text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-violet-500/60"
            />
          </div>
        ) : (
          <div className="flex gap-1 px-1">
            <button
              onClick={() => setShowAlbumInput(true)}
              className="flex-1 flex items-center gap-1.5 px-2 py-1 text-xs text-neutral-600 hover:text-neutral-400 transition-colors"
            >
              <span className="text-base leading-none">+</span> Normal
            </button>
            <button
              onClick={() => setShowSmartAlbumModal(true)}
              className="flex-1 flex items-center gap-1.5 px-2 py-1 text-xs text-neutral-600 hover:text-violet-400 transition-colors"
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Inteligente
            </button>
          </div>
        )}

        {allTags.length > 0 && (
          <>
            <p className="text-[10px] font-semibold text-neutral-600 uppercase tracking-wider px-3 pt-4 pb-1">Tags</p>
            {allTags.slice(0, 15).map(({ name, count }) => (
              <NavItem
                key={name}
                icon={<TagIcon />}
                label={name}
                active={activeView === 'tags' && activeTag === name}
                count={count}
                onClick={() => setView('tags', undefined, name)}
              />
            ))}
          </>
        )}
      </nav>

      {scanState.scanning && (
        <div className="px-3 pb-2">
          <div className="bg-white/6 rounded-lg p-2.5">
            <p className="text-xs text-neutral-400 truncate mb-1.5">{scanState.currentFile}</p>
            <div className="h-1 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-500 rounded-full transition-all"
                style={{ width: scanState.total ? `${(scanState.processed / scanState.total) * 100}%` : '0%' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* CLIP AI status */}
      {clipStatus === 'loading' && (
        <div className="px-3 pb-3">
          <div className="bg-violet-500/10 border border-violet-500/20 rounded-lg p-2.5 flex items-center gap-2">
            <div className="w-3 h-3 border-2 border-violet-400 border-t-transparent rounded-full animate-spin shrink-0" />
            <p className="text-xs text-violet-400">Carregando modelo IA...</p>
          </div>
        </div>
      )}
      {clipStatus === 'ready' && indexingTotal > 0 && indexingProcessed < indexingTotal && (
        <div className="px-3 pb-3">
          <div className="bg-violet-500/10 border border-violet-500/20 rounded-lg p-2.5">
            <div className="flex justify-between text-xs text-violet-400 mb-1.5">
              <span>Indexando com IA</span>
              <span>{indexingProcessed}/{indexingTotal}</span>
            </div>
            <div className="h-1 bg-violet-500/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-500 rounded-full transition-all"
                style={{ width: `${(indexingProcessed / indexingTotal) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </aside>

    {showSmartAlbumModal && <SmartAlbumModal onClose={() => setShowSmartAlbumModal(false)} />}
    </>
  );
}

function PeopleIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function GridIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function TagIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  );
}
