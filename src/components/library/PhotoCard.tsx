import React from 'react';
import type { Photo } from '../../db/types';

interface PhotoCardProps {
  photo: Photo;
  size: number;
  selected: boolean;
  onClick: (e: React.MouseEvent) => void;
  onFavorite: (id: string) => void;
  onSelect: (id: string) => void;
}

export const PhotoCard = React.memo(function PhotoCard({ photo, size, selected, onClick, onFavorite, onSelect }: PhotoCardProps) {
  const handleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    onFavorite(photo.id);
  };

  return (
    <div
      onClick={onClick}
      style={{ width: size, height: size, flexShrink: 0 }}
      className={`relative rounded-md overflow-hidden cursor-pointer group transition-all ${
        selected ? 'ring-2 ring-violet-500 ring-offset-1 ring-offset-neutral-950' : 'hover:ring-1 hover:ring-white/20'
      }`}
    >
      {photo.thumbnailDataUrl ? (
        <img
          src={photo.thumbnailDataUrl}
          alt={photo.fileName}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full bg-neutral-800 flex items-center justify-center">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-neutral-600">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </svg>
        </div>
      )}

      {selected && (
        <div className="absolute inset-0 bg-violet-500/20" />
      )}

      <div
        className={`absolute top-1.5 left-1.5 transition-opacity ${selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
      >
        <div
          onClick={e => { e.stopPropagation(); onSelect(photo.id); }}
          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors cursor-pointer ${
            selected ? 'border-violet-400 bg-violet-500' : 'border-white/70 bg-black/40 hover:border-violet-400'
          }`}
        >
          {selected && (
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
        </div>
      </div>

      <button
        onClick={handleFavorite}
        className={`absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded ${
          photo.isFavorite ? '!opacity-100' : ''
        }`}
      >
        <svg
          width="14" height="14" viewBox="0 0 24 24"
          fill={photo.isFavorite ? '#f43f5e' : 'none'}
          stroke={photo.isFavorite ? '#f43f5e' : 'white'}
          strokeWidth="2"
          className="drop-shadow-sm"
        >
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      </button>

      {size > 160 && (
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent pt-6 pb-1 px-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <p className="text-[10px] text-white/80 truncate">{photo.fileName}</p>
        </div>
      )}
    </div>
  );
});
