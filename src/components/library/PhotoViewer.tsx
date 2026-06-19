import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useLibraryStore } from '../../store/useLibraryStore';
import { useUIStore } from '../../store/useUIStore';
import { formatDate, formatFileSize } from '../../lib/utils';

const SLIDESHOW_INTERVAL = 4000;

export function PhotoViewer() {
  const { viewerPhotoId, closeViewer, openViewer, openEditor } = useUIStore();
  const { photos, toggleFavoritePhoto, updateTags, acceptAutoTag, rejectAutoTag } = useLibraryStore();
  const [showInfo, setShowInfo] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [zoom, setZoom] = useState(1);
  const [slideshowActive, setSlideshowActive] = useState(false);
  const slideshowRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const currentIndex = photos.findIndex(p => p.id === viewerPhotoId);
  const photo = photos[currentIndex];

  const goNext = useCallback(() => {
    if (currentIndex < photos.length - 1) openViewer(photos[currentIndex + 1].id);
  }, [currentIndex, photos, openViewer]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) openViewer(photos[currentIndex - 1].id);
  }, [currentIndex, photos, openViewer]);

  useEffect(() => {
    setZoom(1);
  }, [viewerPhotoId]);

  // Slideshow auto-advance
  useEffect(() => {
    if (slideshowActive) {
      slideshowRef.current = setInterval(() => {
        const idx = photos.findIndex(p => p.id === viewerPhotoId);
        if (idx < photos.length - 1) {
          openViewer(photos[idx + 1].id);
        } else {
          openViewer(photos[0].id); // loop back to start
        }
      }, SLIDESHOW_INTERVAL);
    }
    return () => { if (slideshowRef.current) clearInterval(slideshowRef.current); };
  }, [slideshowActive, viewerPhotoId, photos, openViewer]);

  useEffect(() => {
    if (!viewerPhotoId) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeViewer();
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'f' || e.key === 'F') photo && toggleFavoritePhoto(photo.id);
      else if (e.key === 'i' || e.key === 'I') setShowInfo(s => !s);
      else if (e.key === 'e' || e.key === 'E') photo && openEditor(photo.id);
      else if (e.key === 's' || e.key === 'S') setSlideshowActive(a => !a);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [viewerPhotoId, closeViewer, goNext, goPrev, photo, toggleFavoritePhoto, openEditor]);

  if (!viewerPhotoId || !photo) return null;

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    const tag = tagInput.trim().toLowerCase();
    if (!tag || photo.userTags.includes(tag)) { setTagInput(''); return; }
    await updateTags(photo.id, [...photo.userTags, tag]);
    setTagInput('');
  };

  const handleRemoveTag = async (tag: string) => {
    await updateTags(photo.id, photo.userTags.filter(t => t !== tag));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col" onClick={closeViewer}>
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/8 shrink-0" onClick={e => e.stopPropagation()}>
        <button onClick={closeViewer} className="p-1.5 rounded hover:bg-white/8 text-neutral-400 hover:text-white transition-colors">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <span className="text-sm text-neutral-400 truncate flex-1">{photo.fileName}</span>
        <div className="flex items-center gap-1">
          <ActionBtn onClick={() => toggleFavoritePhoto(photo.id)} title="Favoritar (F)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill={photo.isFavorite ? '#f43f5e' : 'none'} stroke={photo.isFavorite ? '#f43f5e' : 'currentColor'} strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </ActionBtn>
          <ActionBtn onClick={() => openEditor(photo.id)} title="Editar (E)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </ActionBtn>
          <ActionBtn onClick={() => setSlideshowActive(a => !a)} title="Slideshow (S)" active={slideshowActive}>
            {slideshowActive ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            )}
          </ActionBtn>
          <ActionBtn onClick={() => setShowInfo(s => !s)} title="Info (I)" active={showInfo}>
            <span className="relative">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              {photo.autoTags.length > 0 && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-violet-500 rounded-full" />
              )}
            </span>
          </ActionBtn>
        </div>
        <span className="text-xs text-neutral-600">{currentIndex + 1} / {photos.length}</span>
      </div>

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 flex items-center justify-center relative" onClick={e => e.stopPropagation()}>
          <button
            onClick={goPrev}
            disabled={currentIndex === 0}
            className="absolute left-4 z-10 p-2 rounded-full bg-black/50 hover:bg-black/80 disabled:opacity-20 text-white transition-all"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>

          <img
            src={photo.thumbnailDataUrl}
            alt={photo.fileName}
            style={{ transform: `scale(${zoom})`, transition: 'transform 0.2s', maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
            className="select-none"
          />

          <button
            onClick={goNext}
            disabled={currentIndex === photos.length - 1}
            className="absolute right-4 z-10 p-2 rounded-full bg-black/50 hover:bg-black/80 disabled:opacity-20 text-white transition-all"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/60 rounded-full px-3 py-1.5" onClick={e => e.stopPropagation()}>
            <button onClick={() => setZoom(z => Math.max(0.25, z - 0.25))} className="text-neutral-400 hover:text-white text-lg leading-none">−</button>
            <span className="text-xs text-neutral-400 w-10 text-center">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(z => Math.min(4, z + 0.25))} className="text-neutral-400 hover:text-white text-lg leading-none">+</button>
            <button onClick={() => setZoom(1)} className="text-neutral-600 hover:text-neutral-400 text-xs ml-1">Reset</button>
          </div>
        </div>

        {showInfo && (
          <aside className="w-72 border-l border-white/8 overflow-y-auto shrink-0 bg-neutral-950/80" onClick={e => e.stopPropagation()}>
            <div className="p-4 space-y-4">
              <div>
                <p className="text-xs text-neutral-500 mb-2 font-semibold uppercase tracking-wider">Informações</p>
                <InfoRow label="Nome" value={photo.fileName} />
                <InfoRow label="Data" value={formatDate(photo.takenAt)} />
                <InfoRow label="Tamanho" value={formatFileSize(photo.sizeBytes)} />
                {photo.width > 0 && <InfoRow label="Dimensões" value={`${photo.width} × ${photo.height}`} />}
                {photo.cameraModel && <InfoRow label="Câmera" value={`${photo.cameraMake ?? ''} ${photo.cameraModel}`.trim()} />}
                {photo.latitude && photo.longitude && <InfoRow label="Localização" value={`${photo.latitude.toFixed(4)}, ${photo.longitude.toFixed(4)}`} />}
              </div>

              <div>
                <p className="text-xs text-neutral-500 mb-2 font-semibold uppercase tracking-wider">Tags</p>

                {/* User tags */}
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {photo.userTags.map(tag => (
                    <span key={tag} className="flex items-center gap-1 bg-violet-500/20 text-violet-300 rounded px-2 py-0.5 text-xs">
                      {tag}
                      <button onClick={() => handleRemoveTag(tag)} className="text-violet-500 hover:text-violet-300 leading-none ml-0.5">×</button>
                    </span>
                  ))}
                </div>

                {/* Auto-tags (IA) */}
                {photo.autoTags.length > 0 && (
                  <div className="mb-3">
                    <p className="text-[10px] text-neutral-600 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-violet-500">
                        <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Sugeridas por IA
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {photo.autoTags.map(tag => (
                        <span key={tag} className="flex items-center gap-1 bg-white/6 border border-white/10 text-neutral-400 rounded px-2 py-0.5 text-xs group">
                          {tag}
                          <button
                            onClick={() => acceptAutoTag(photo.id, tag)}
                            title="Aceitar tag"
                            className="text-neutral-600 hover:text-emerald-400 transition-colors leading-none"
                          >✓</button>
                          <button
                            onClick={() => rejectAutoTag(photo.id, tag)}
                            title="Rejeitar tag"
                            className="text-neutral-600 hover:text-red-400 transition-colors leading-none"
                          >×</button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <form onSubmit={handleAddTag} className="flex gap-1.5">
                  <input
                    value={tagInput}
                    onChange={e => setTagInput(e.target.value)}
                    placeholder="Adicionar tag..."
                    className="flex-1 bg-white/6 border border-white/10 rounded px-2 py-1 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-violet-500/60"
                  />
                  <button type="submit" className="px-2 py-1 bg-violet-600 hover:bg-violet-500 rounded text-xs text-white transition-colors">+</button>
                </form>
              </div>
            </div>
          </aside>
        )}
      </div>

      <div className="flex gap-1 px-4 py-2 border-t border-white/8 overflow-x-auto shrink-0" onClick={e => e.stopPropagation()}>
        {photos.slice(Math.max(0, currentIndex - 4), currentIndex + 5).map((p) => {
          const isActive = p.id === photo.id;
          return (
            <button
              key={p.id}
              onClick={() => openViewer(p.id)}
              className={`shrink-0 rounded overflow-hidden transition-all ${isActive ? 'ring-2 ring-violet-500' : 'opacity-50 hover:opacity-80'}`}
            >
              <img src={p.thumbnailDataUrl} alt="" className="w-12 h-12 object-cover" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ActionBtn({ onClick, title, active, children }: { onClick: () => void; title: string; active?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={title} className={`p-1.5 rounded transition-colors ${active ? 'bg-white/15 text-white' : 'text-neutral-400 hover:text-white hover:bg-white/8'}`}>
      {children}
    </button>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2 py-0.5">
      <span className="text-xs text-neutral-600 w-24 shrink-0">{label}</span>
      <span className="text-xs text-neutral-300 truncate">{value}</span>
    </div>
  );
}
