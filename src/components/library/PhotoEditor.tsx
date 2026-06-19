import { useState, useEffect } from 'react';
import { useLibraryStore } from '../../store/useLibraryStore';
import { useUIStore } from '../../store/useUIStore';
import { db } from '../../db/database';
import type { PhotoEdits } from '../../db/types';

const DEFAULT_EDITS: PhotoEdits = {
  exposure: 0, contrast: 0, saturation: 0, temperature: 0,
  sharpness: 0, brightness: 0, rotation: 0, flipH: false, flipV: false,
  backgroundRemoved: false,
};

function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-neutral-400">{label}</span>
        <span className="text-neutral-500">{value > 0 ? `+${value}` : value}</span>
      </div>
      <input
        type="range" min={min} max={max} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full accent-violet-500"
      />
    </div>
  );
}

export function PhotoEditor() {
  const { editorPhotoId, closeEditor } = useUIStore();
  const { photos } = useLibraryStore();
  const photo = photos.find(p => p.id === editorPhotoId);
  const [edits, setEdits] = useState<PhotoEdits>(DEFAULT_EDITS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (photo?.edits) setEdits(photo.edits);
    else setEdits(DEFAULT_EDITS);
    setSaved(false);
  }, [photo?.id]);

  if (!editorPhotoId || !photo) return null;

  const set = (key: keyof PhotoEdits, value: number | boolean) =>
    setEdits(e => ({ ...e, [key]: value }));

  const cssFilter = [
    `brightness(${1 + (edits.brightness + edits.exposure) / 100})`,
    `contrast(${1 + edits.contrast / 100})`,
    `saturate(${1 + edits.saturation / 100})`,
    edits.temperature > 0 ? `sepia(${edits.temperature / 200})` : '',
  ].filter(Boolean).join(' ');

  const handleSave = async () => {
    await db.photos.update(photo.id, { edits });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => setEdits(DEFAULT_EDITS);

  const handleExport = async () => {
    const img = new Image();
    img.src = photo.thumbnailDataUrl ?? '';
    await new Promise(r => { img.onload = r; });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.filter = cssFilter;
    ctx.drawImage(img, 0, 0);
    const link = document.createElement('a');
    link.download = `photovault_${photo.fileName}`;
    link.href = canvas.toDataURL('image/jpeg', 0.92);
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 bg-neutral-950 flex flex-col">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/8 shrink-0">
        <button onClick={closeEditor} className="p-1.5 rounded hover:bg-white/8 text-neutral-400 hover:text-white transition-colors">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <span className="text-sm text-white truncate flex-1">{photo.fileName}</span>
        <button onClick={handleReset} className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors">Resetar</button>
        <button onClick={handleExport} className="text-xs text-neutral-400 hover:text-white border border-white/15 rounded px-3 py-1.5 transition-colors">Exportar</button>
        <button onClick={handleSave} className="text-xs bg-violet-600 hover:bg-violet-500 text-white rounded px-3 py-1.5 transition-colors">
          {saved ? '✓ Salvo' : 'Salvar'}
        </button>
      </div>

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 flex items-center justify-center bg-neutral-900/50 p-8">
          <img
            src={photo.thumbnailDataUrl}
            alt={photo.fileName}
            style={{ filter: cssFilter, transform: `rotate(${edits.rotation}deg) scaleX(${edits.flipH ? -1 : 1}) scaleY(${edits.flipV ? -1 : 1})` }}
            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl transition-all"
          />
        </div>

        <aside className="w-72 border-l border-white/8 overflow-y-auto shrink-0 bg-neutral-950">
          <div className="p-4 space-y-6">
            <section className="space-y-3">
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Luz</p>
              <Slider label="Exposição" value={edits.exposure} min={-100} max={100} onChange={v => set('exposure', v)} />
              <Slider label="Brilho" value={edits.brightness} min={-100} max={100} onChange={v => set('brightness', v)} />
              <Slider label="Contraste" value={edits.contrast} min={-100} max={100} onChange={v => set('contrast', v)} />
            </section>

            <section className="space-y-3">
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Cor</p>
              <Slider label="Saturação" value={edits.saturation} min={-100} max={100} onChange={v => set('saturation', v)} />
              <Slider label="Temperatura" value={edits.temperature} min={-100} max={100} onChange={v => set('temperature', v)} />
            </section>

            <section className="space-y-3">
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Transformar</p>
              <div className="grid grid-cols-2 gap-2">
                {([0, 90, 180, 270] as const).map(deg => (
                  <button
                    key={deg}
                    onClick={() => set('rotation', deg)}
                    className={`py-1.5 text-xs rounded transition-colors ${edits.rotation === deg ? 'bg-violet-600 text-white' : 'bg-white/6 text-neutral-400 hover:text-white hover:bg-white/10'}`}
                  >
                    {deg}°
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => set('flipH', !edits.flipH)}
                  className={`py-1.5 text-xs rounded transition-colors ${edits.flipH ? 'bg-violet-600 text-white' : 'bg-white/6 text-neutral-400 hover:text-white hover:bg-white/10'}`}
                >
                  Espelhar H
                </button>
                <button
                  onClick={() => set('flipV', !edits.flipV)}
                  className={`py-1.5 text-xs rounded transition-colors ${edits.flipV ? 'bg-violet-600 text-white' : 'bg-white/6 text-neutral-400 hover:text-white hover:bg-white/10'}`}
                >
                  Espelhar V
                </button>
              </div>
            </section>

            <section className="space-y-2">
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Filtros</p>
              <div className="grid grid-cols-3 gap-1.5">
                {FILTERS.map(f => (
                  <button
                    key={f.name}
                    onClick={() => setEdits(e => ({ ...e, filterName: e.filterName === f.name ? undefined : f.name, ...f.edits }))}
                    className={`py-2 text-xs rounded transition-colors ${edits.filterName === f.name ? 'bg-violet-600 text-white' : 'bg-white/6 text-neutral-400 hover:text-white hover:bg-white/10'}`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </section>
          </div>
        </aside>
      </div>
    </div>
  );
}

const FILTERS: { name: string; label: string; edits: Partial<PhotoEdits> }[] = [
  { name: 'vivid', label: 'Vívido', edits: { saturation: 40, contrast: 20, exposure: 10 } },
  { name: 'fade', label: 'Desbotado', edits: { saturation: -30, contrast: -20, brightness: 10 } },
  { name: 'cool', label: 'Frio', edits: { temperature: -40, saturation: 10 } },
  { name: 'warm', label: 'Quente', edits: { temperature: 40, saturation: 15 } },
  { name: 'bw', label: 'P&B', edits: { saturation: -100 } },
  { name: 'dramatic', label: 'Dramático', edits: { contrast: 60, saturation: -20, exposure: -10 } },
  { name: 'chrome', label: 'Chrome', edits: { contrast: 30, saturation: 20, temperature: 20 } },
  { name: 'matte', label: 'Matte', edits: { contrast: -30, brightness: 15, saturation: -10 } },
  { name: 'golden', label: 'Dourado', edits: { temperature: 60, saturation: 20, exposure: 5 } },
];
