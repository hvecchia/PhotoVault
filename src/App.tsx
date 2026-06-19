import { useEffect, useState } from 'react';
import { TopBar } from './components/layout/TopBar';
import { Sidebar } from './components/layout/Sidebar';
import { PhotoGrid } from './components/library/PhotoGrid';
import { PhotoViewer } from './components/library/PhotoViewer';
import { PhotoEditor } from './components/library/PhotoEditor';
import { PeopleView } from './components/library/PeopleView';
import { KeyboardShortcutsModal } from './components/ui/KeyboardShortcutsModal';
import { OnboardingModal } from './components/ui/OnboardingModal';
import { useLibraryStore } from './store/useLibraryStore';
import { useUIStore } from './store/useUIStore';
import { useClipStore } from './store/useClipStore';
import { usePeopleStore } from './store/usePeopleStore';

function App() {
  const { loadPhotos, loadAlbums, loadTags, loadAvailableYears, activeView, activePersonId, selectedIds, deleteSelectedPhotos } = useLibraryStore();
  const { viewerPhotoId, editorPhotoId, theme } = useUIStore();
  const { initialize: initClip } = useClipStore();
  const { initFaceDetection, loadPersons } = usePeopleStore();

  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(() => !localStorage.getItem('photovault_onboarded'));

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, [theme]);

  useEffect(() => {
    loadPhotos();
    loadAlbums();
    loadTags();
    loadAvailableYears();
    initClip();
    initFaceDetection();
    loadPersons();
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
      if (isInput) return;
      if (e.key === '?') setShowShortcuts(s => !s);
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.size > 0) {
        if (window.confirm(`Remover ${selectedIds.size} foto${selectedIds.size > 1 ? 's' : ''} da biblioteca?`)) {
          deleteSelectedPhotos();
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selectedIds, deleteSelectedPhotos]);

  const handleOnboardingClose = () => {
    localStorage.setItem('photovault_onboarded', '1');
    setShowOnboarding(false);
  };

  const showPeopleGrid = activeView === 'people' && !activePersonId;

  return (
    <div className="flex flex-col h-screen bg-neutral-950 text-neutral-100 overflow-hidden">
      <TopBar />
      <div className="flex flex-1 min-h-0">
        <Sidebar />
        <main className="flex-1 min-w-0 flex flex-col bg-neutral-900">
          {showPeopleGrid ? <PeopleView /> : <PhotoGrid />}
        </main>
      </div>
      {viewerPhotoId && <PhotoViewer />}
      {editorPhotoId && <PhotoEditor />}
      {showShortcuts && <KeyboardShortcutsModal onClose={() => setShowShortcuts(false)} />}
      {showOnboarding && <OnboardingModal onClose={handleOnboardingClose} />}
    </div>
  );
}

export default App;
