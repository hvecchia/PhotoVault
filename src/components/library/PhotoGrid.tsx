import React, { useRef, useMemo, useCallback, useEffect, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useLibraryStore } from '../../store/useLibraryStore';
import { useUIStore } from '../../store/useUIStore';
import { useClipStore } from '../../store/useClipStore';
import { PhotoCard } from './PhotoCard';
import type { Photo } from '../../db/types';

const ZOOM_SIZES = [120, 160, 200, 260, 320, 420];
const GAP = 4;

export function PhotoGrid() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(1000);
  const { photos, selectedIds, selectPhoto, toggleFavoritePhoto, gridZoom, setGridZoom, scanState, filter, setFilter, availableYears, sortField, sortDir, setSortField, setSortDir } = useLibraryStore();
  const { openViewer } = useUIStore();
  const { searchResults } = useClipStore();

  // Track container width via ResizeObserver for accurate column count
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setContainerWidth(el.clientWidth);
    const ro = new ResizeObserver(entries => {
      setContainerWidth(entries[0].contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // When semantic search is active, reorder photos by score
  const displayPhotos = useMemo(() => {
    if (!searchResults) return photos;
    const photoMap = new Map(photos.map(p => [p.id, p]));
    return searchResults
      .map(r => photoMap.get(r.photoId))
      .filter((p): p is Photo => !!p);
  }, [photos, searchResults]);

  const thumbSize = ZOOM_SIZES[Math.min(gridZoom, ZOOM_SIZES.length - 1)];

  const cols = Math.max(1, Math.floor((containerWidth + GAP) / (thumbSize + GAP)));
  const rowHeight = thumbSize + GAP;

  const handleFavorite = useCallback((id: string) => {
    toggleFavoritePhoto(id);
  }, [toggleFavoritePhoto]);

  const handleSelect = useCallback((id: string) => {
    selectPhoto(id, true);
  }, [selectPhoto]);

  const rows = useMemo(() => {
    const result: Photo[][] = [];
    for (let i = 0; i < displayPhotos.length; i += cols) {
      result.push(displayPhotos.slice(i, i + cols));
    }
    return result;
  }, [displayPhotos, cols]);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => containerRef.current,
    estimateSize: () => rowHeight,
    overscan: 5,
  });

  // Plain click always opens the viewer; Ctrl/Cmd/Shift click toggles selection.
  // Selection is controlled via the checkbox on each card.
  const handlePhotoClick = useCallback((photo: Photo, e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) {
      selectPhoto(photo.id, true);
    } else {
      openViewer(photo.id);
    }
  }, [selectPhoto, openViewer]);

  if (!scanState.scanning && photos.length === 0) {
    return <EmptyState />;
  }

  const isSemanticSearch = !!searchResults;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-2 border-b border-white/6 shrink-0">
        {isSemanticSearch ? (
          <span className="text-xs text-violet-400">
            {displayPhotos.length} resultados semânticos
          </span>
        ) : (
          <span className="text-xs text-neutral-500">{photos.length.toLocaleString('pt-BR')} fotos</span>
        )}

        {/* Filtros de ano */}
        {availableYears.length > 1 && (
          <div className="flex items-center gap-1 flex-wrap">
            {filter.startDate ? (
              <button
                onClick={() => setFilter({ startDate: undefined, endDate: undefined })}
                className="flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-violet-500/20 text-violet-300 hover:bg-violet-500/30 transition-colors"
              >
                {new Date(filter.startDate).getFullYear()}
                <span className="ml-0.5 opacity-70">×</span>
              </button>
            ) : (
              availableYears.map(year => (
                <button
                  key={year}
                  onClick={() => setFilter({
                    startDate: new Date(year, 0, 1).getTime(),
                    endDate: new Date(year, 11, 31, 23, 59, 59, 999).getTime(),
                  })}
                  className="px-2 py-0.5 rounded text-xs text-neutral-500 hover:text-white hover:bg-white/8 transition-colors"
                >
                  {year}
                </button>
              ))
            )}
          </div>
        )}

        <div className="ml-auto flex items-center gap-3">
          {/* Sort controls */}
          {!isSemanticSearch && (
            <div className="flex items-center gap-1">
              <select
                value={sortField}
                onChange={e => setSortField(e.target.value as typeof sortField)}
                className="bg-transparent text-xs text-neutral-500 hover:text-white cursor-pointer focus:outline-none"
              >
                <option value="takenAt">Data</option>
                <option value="importedAt">Importação</option>
                <option value="fileName">Nome</option>
                <option value="sizeBytes">Tamanho</option>
              </select>
              <button
                onClick={() => setSortDir(sortDir === 'asc' ? 'desc' : 'asc')}
                title={sortDir === 'asc' ? 'Crescente' : 'Decrescente'}
                className="p-0.5 text-neutral-500 hover:text-white transition-colors"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  {sortDir === 'asc'
                    ? <><polyline points="17 11 12 6 7 11" /><line x1="12" y1="6" x2="12" y2="18" /></>
                    : <><polyline points="7 13 12 18 17 13" /><line x1="12" y1="18" x2="12" y2="6" /></>
                  }
                </svg>
              </button>
            </div>
          )}

          {/* Zoom slider */}
          <div className="flex items-center gap-1.5">
            <svg className="text-neutral-600" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
            </svg>
            <input
              type="range"
              min={0}
              max={ZOOM_SIZES.length - 1}
              value={gridZoom}
              onChange={e => setGridZoom(Number(e.target.value))}
              className="w-20 accent-violet-500 cursor-pointer"
              title="Tamanho das miniaturas"
            />
            <svg className="text-neutral-600" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
            </svg>
          </div>
        </div>
      </div>

      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto px-4 py-3"
      >
        <div
          style={{ height: virtualizer.getTotalSize(), position: 'relative' }}
        >
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const row = rows[virtualRow.index];
            return (
              <div
                key={virtualRow.key}
                style={{
                  position: 'absolute',
                  top: virtualRow.start,
                  left: 0,
                  right: 0,
                  height: rowHeight,
                  display: 'flex',
                  gap: GAP,
                }}
              >
                {row.map(photo => (
                  <PhotoCard
                    key={photo.id}
                    photo={photo}
                    size={thumbSize}
                    selected={selectedIds.has(photo.id)}
                    onClick={(e) => handlePhotoClick(photo, e)}
                    onFavorite={handleFavorite}
                    onSelect={handleSelect}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  const { scanState } = useLibraryStore();
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center p-8">
      {scanState.scanning ? (
        <>
          <div className="w-12 h-12 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-neutral-400">Importando fotos...</p>
        </>
      ) : (
        <>
          <div className="w-20 h-20 rounded-2xl bg-white/4 flex items-center justify-center">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-neutral-600">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
          </div>
          <div>
            <p className="text-white font-medium mb-1">Nenhuma foto ainda</p>
            <p className="text-neutral-500 text-sm">Clique em "Importar Fotos" para começar</p>
          </div>
        </>
      )}
    </div>
  );
}
