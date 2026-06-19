import { useEffect, useRef, useState } from 'react';
import { usePeopleStore } from '../../store/usePeopleStore';
import { useLibraryStore } from '../../store/useLibraryStore';
import { db, getFaceDescriptorsForPhoto } from '../../db/database';
import { cropFaceFromThumbnail } from '../../services/faceService';


export function PeopleView() {
  const { persons, faceStatus, scanTotal, scanProcessed, runFaceScan, renamePerson, removePerson, faceCrops, setFaceCrop } = usePeopleStore();
  const { setView } = useLibraryStore();

  // Generate face crops for each person's cover photo
  useEffect(() => {
    persons.forEach(async (person) => {
      if (faceCrops[person.id] || !person.coverPhotoId) return;
      const photo = await db.photos.get(person.coverPhotoId);
      if (!photo?.thumbnailDataUrl) return;
      const faces = await getFaceDescriptorsForPhoto(photo.id);
      if (faces.length === 0) {
        setFaceCrop(person.id, photo.thumbnailDataUrl);
        return;
      }
      const crop = await cropFaceFromThumbnail(photo.thumbnailDataUrl, faces[0].box);
      setFaceCrop(person.id, crop);
    });
  }, [persons]);

  const isScanning = scanProcessed < scanTotal && scanTotal > 0;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-2 border-b border-white/6 shrink-0">
        <span className="text-xs text-neutral-500">
          {persons.length > 0 ? `${persons.length} pessoas detectadas` : 'Nenhuma pessoa detectada'}
        </span>
        <div className="ml-auto flex items-center gap-2">
          {isScanning && (
            <span className="text-xs text-violet-400">{scanProcessed}/{scanTotal} fotos</span>
          )}
          <button
            onClick={runFaceScan}
            disabled={faceStatus !== 'ready' || isScanning}
            className="flex items-center gap-1.5 px-3 py-1 rounded text-xs bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
          >
            {faceStatus === 'loading' ? (
              <>
                <div className="w-3 h-3 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />
                Carregando IA...
              </>
            ) : isScanning ? (
              <>
                <div className="w-3 h-3 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />
                Escaneando...
              </>
            ) : (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
                </svg>
                Detectar Faces
              </>
            )}
          </button>
        </div>
      </div>

      {persons.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center p-8">
          <div className="w-20 h-20 rounded-2xl bg-white/4 flex items-center justify-center">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-neutral-600">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <div>
            <p className="text-white font-medium mb-1">Nenhuma pessoa encontrada</p>
            <p className="text-neutral-500 text-sm">Clique em "Detectar Faces" para analisar sua biblioteca</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))' }}>
            {persons.map(person => (
              <PersonCard
                key={person.id}
                person={person}
                cropUrl={faceCrops[person.id]}
                onView={() => setView('people', undefined, undefined, person.id)}
                onRename={name => renamePerson(person.id, name)}
                onRemove={() => removePerson(person.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PersonCard({
  person, cropUrl, onView, onRename, onRemove,
}: {
  person: { id: string; name: string; photoIds: string[] };
  cropUrl?: string;
  onView: () => void;
  onRename: (name: string) => void;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(person.name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const handleRename = () => {
    const n = nameInput.trim();
    if (n && n !== person.name) onRename(n);
    else setNameInput(person.name);
    setEditing(false);
  };

  return (
    <div className="group flex flex-col items-center gap-2">
      <button
        onClick={onView}
        className="relative w-full aspect-square rounded-2xl overflow-hidden bg-white/6 hover:ring-2 hover:ring-violet-500 transition-all"
      >
        {cropUrl ? (
          <img src={cropUrl} alt={person.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-neutral-600">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
        )}
        <span className="absolute bottom-1 right-1 bg-black/70 text-white text-[10px] rounded px-1">
          {person.photoIds.length}
        </span>
        <button
          onClick={e => { e.stopPropagation(); onRemove(); }}
          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-neutral-400 hover:text-red-400 text-xs hidden group-hover:flex items-center justify-center transition-colors"
        >×</button>
      </button>

      {editing ? (
        <input
          ref={inputRef}
          value={nameInput}
          onChange={e => setNameInput(e.target.value)}
          onBlur={handleRename}
          onKeyDown={e => { if (e.key === 'Enter') handleRename(); if (e.key === 'Escape') { setNameInput(person.name); setEditing(false); } }}
          className="w-full text-center text-xs bg-white/8 border border-violet-500/60 rounded px-1 py-0.5 text-white focus:outline-none"
        />
      ) : (
        <button
          onClick={() => setEditing(true)}
          className="text-xs text-neutral-400 hover:text-white transition-colors truncate max-w-full px-1"
          title="Clique para renomear"
        >
          {person.name}
        </button>
      )}
    </div>
  );
}
