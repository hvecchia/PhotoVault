export function KeyboardShortcutsModal({ onClose }: { onClose: () => void }) {
  const sections = [
    {
      title: 'Biblioteca',
      shortcuts: [
        { keys: ['Ctrl', 'A'], desc: 'Selecionar todas as fotos' },
        { keys: ['Esc'], desc: 'Limpar seleção' },
        { keys: ['+', '-'], desc: 'Ajustar zoom da grade' },
        { keys: ['?'], desc: 'Mostrar / ocultar atalhos' },
      ],
    },
    {
      title: 'Visualizador',
      shortcuts: [
        { keys: ['←', '→'], desc: 'Foto anterior / próxima' },
        { keys: ['F'], desc: 'Favoritar / desfavoritar' },
        { keys: ['I'], desc: 'Painel de informações' },
        { keys: ['E'], desc: 'Abrir editor' },
        { keys: ['S'], desc: 'Iniciar / pausar slideshow' },
        { keys: ['Esc'], desc: 'Fechar visualizador' },
      ],
    },
    {
      title: 'Editor',
      shortcuts: [
        { keys: ['Ctrl', 'Z'], desc: 'Desfazer' },
        { keys: ['Ctrl', 'Shift', 'Z'], desc: 'Refazer' },
        { keys: ['Ctrl', 'S'], desc: 'Exportar foto editada' },
        { keys: ['Esc'], desc: 'Fechar editor' },
      ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-neutral-900 border border-white/10 rounded-2xl p-6 w-[480px] max-h-[80vh] overflow-y-auto shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-white font-semibold">Atalhos de teclado</h2>
          <button onClick={onClose} className="text-neutral-500 hover:text-white transition-colors">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="space-y-5">
          {sections.map(section => (
            <div key={section.title}>
              <p className="text-[10px] text-neutral-500 uppercase tracking-widest font-semibold mb-2">{section.title}</p>
              <div className="space-y-1">
                {section.shortcuts.map(s => (
                  <div key={s.desc} className="flex items-center justify-between py-1">
                    <span className="text-sm text-neutral-300">{s.desc}</span>
                    <div className="flex items-center gap-1">
                      {s.keys.map((k, i) => (
                        <span key={i} className="inline-flex items-center justify-center min-w-[28px] h-6 px-1.5 bg-white/8 border border-white/12 rounded text-[11px] text-neutral-400 font-mono">
                          {k}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <p className="text-xs text-neutral-600 mt-5 text-center">Pressione <kbd className="bg-white/8 border border-white/12 rounded px-1">?</kbd> em qualquer lugar para fechar</p>
      </div>
    </div>
  );
}
