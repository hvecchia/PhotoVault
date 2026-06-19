export function OnboardingModal({ onClose }: { onClose: () => void }) {
  const features = [
    {
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-violet-400">
          <rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" />
        </svg>
      ),
      title: 'Tudo local',
      desc: 'Suas fotos ficam no seu computador. Zero upload, zero nuvem.',
    },
    {
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-violet-400">
          <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
        </svg>
      ),
      title: 'Busca por IA',
      desc: 'Descreva a foto em palavras e a IA encontra para você.',
    },
    {
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-violet-400">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
      title: 'Reconhecimento de pessoas',
      desc: 'Detecta e agrupa automaticamente as pessoas nas suas fotos.',
    },
    {
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-violet-400">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </svg>
      ),
      title: 'Edição não-destrutiva',
      desc: 'Ajuste exposição, contraste e filtros. O original fica intacto.',
    },
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-neutral-900 border border-white/10 rounded-2xl p-8 w-[500px] shadow-2xl">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-14 h-14 rounded-2xl bg-violet-600 flex items-center justify-center mb-4 shadow-lg shadow-violet-500/30">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white">PhotoVault</h1>
          <p className="text-neutral-400 text-sm mt-1">Sua biblioteca de fotos, com inteligência.</p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-7">
          {features.map(f => (
            <div key={f.title} className="bg-white/4 rounded-xl p-3.5 flex flex-col gap-2">
              {f.icon}
              <p className="text-white text-sm font-medium">{f.title}</p>
              <p className="text-neutral-500 text-xs leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        <div className="text-center">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-medium transition-colors"
          >
            Começar
          </button>
          <p className="text-neutral-600 text-xs mt-2">Clique em "Importar Fotos" para abrir sua pasta</p>
        </div>
      </div>
    </div>
  );
}
