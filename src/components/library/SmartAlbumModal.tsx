import { useState } from 'react';
import type { SmartRule } from '../../db/types';
import { useLibraryStore } from '../../store/useLibraryStore';

interface Props {
  onClose: () => void;
}

type RuleType = 'tag' | 'year' | 'favorites' | 'camera';

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 20 }, (_, i) => CURRENT_YEAR - i);

export function SmartAlbumModal({ onClose }: Props) {
  const { createSmartAlbum, loadAlbums } = useLibraryStore();
  const [name, setName] = useState('');
  const [ruleType, setRuleType] = useState<RuleType>('tag');
  const [tagValue, setTagValue] = useState('');
  const [yearValue, setYearValue] = useState(CURRENT_YEAR);
  const [cameraValue, setCameraValue] = useState('');

  const buildRule = (): SmartRule | null => {
    switch (ruleType) {
      case 'tag':
        if (!tagValue.trim()) return null;
        return { field: 'userTags', op: 'contains', value: tagValue.trim().toLowerCase() };
      case 'year':
        return {
          field: 'takenAt',
          op: 'after',
          value: new Date(yearValue, 0, 1).getTime(),
        };
      case 'favorites':
        return { field: 'isFavorite', op: 'is', value: true };
      case 'camera':
        if (!cameraValue.trim()) return null;
        return { field: 'cameraModel', op: 'equals', value: cameraValue.trim() };
    }
  };

  const handleCreate = async () => {
    const rule = buildRule();
    if (!name.trim() || !rule) return;
    const rules: SmartRule[] = [rule];
    // For year rule, also add an "endDate" rule
    if (ruleType === 'year') {
      rules.push({
        field: 'takenAt',
        op: 'before',
        value: new Date(yearValue, 11, 31, 23, 59, 59, 999).getTime(),
      });
    }
    await createSmartAlbum(name.trim(), rules);
    await loadAlbums();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-neutral-900 border border-white/10 rounded-xl p-6 w-96 shadow-2xl" onClick={e => e.stopPropagation()}>
        <h2 className="text-white font-semibold mb-4">Novo Álbum Inteligente</h2>

        <div className="space-y-4">
          <div>
            <label className="text-xs text-neutral-500 block mb-1">Nome do álbum</label>
            <input
              autoFocus
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ex: Viagens 2023"
              className="w-full bg-white/6 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-violet-500/60"
            />
          </div>

          <div>
            <label className="text-xs text-neutral-500 block mb-1">Regra</label>
            <div className="grid grid-cols-2 gap-1.5 mb-3">
              {([ ['tag', 'Tem tag'], ['year', 'Ano'], ['favorites', 'Favoritas'], ['camera', 'Câmera'] ] as [RuleType, string][]).map(([type, label]) => (
                <button
                  key={type}
                  onClick={() => setRuleType(type)}
                  className={`py-1.5 text-xs rounded transition-colors ${ruleType === type ? 'bg-violet-600 text-white' : 'bg-white/6 text-neutral-400 hover:text-white hover:bg-white/10'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {ruleType === 'tag' && (
              <input
                value={tagValue}
                onChange={e => setTagValue(e.target.value)}
                placeholder="Nome da tag..."
                className="w-full bg-white/6 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-violet-500/60"
              />
            )}
            {ruleType === 'year' && (
              <select
                value={yearValue}
                onChange={e => setYearValue(Number(e.target.value))}
                className="w-full bg-white/6 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500/60"
              >
                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            )}
            {ruleType === 'favorites' && (
              <p className="text-xs text-neutral-500">Inclui todas as fotos marcadas como favoritas.</p>
            )}
            {ruleType === 'camera' && (
              <input
                value={cameraValue}
                onChange={e => setCameraValue(e.target.value)}
                placeholder="Modelo da câmera..."
                className="w-full bg-white/6 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-violet-500/60"
              />
            )}
          </div>
        </div>

        <div className="flex gap-2 mt-5">
          <button onClick={onClose} className="flex-1 py-2 text-sm text-neutral-400 hover:text-white border border-white/10 rounded-lg transition-colors">
            Cancelar
          </button>
          <button
            onClick={handleCreate}
            disabled={!name.trim() || (ruleType === 'tag' && !tagValue.trim()) || (ruleType === 'camera' && !cameraValue.trim())}
            className="flex-1 py-2 text-sm bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            Criar
          </button>
        </div>
      </div>
    </div>
  );
}
