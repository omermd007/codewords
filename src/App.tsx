import { useCallback, useMemo, useState } from 'react';
import { useGlobalButtonSounds } from './audio/useSfx';
import { sanitizeAvatar } from './engine/extras';
import { PwaInstallModal } from './components/PwaInstallModal';
import type { PackId } from './engine/types';
import { useHashRoute } from './hooks/useHashRoute';
import { usePwaInstall } from './hooks/usePwaInstall';
import { HomePage } from './pages/HomePage';
import { RoomPage } from './pages/RoomPage';
import { SoloSandboxPage } from './pages/SoloSandboxPage';
import { getRoomTransport } from './transport';

const NAME_STORAGE_KEY = 'codeword_display_name';
const AVATAR_STORAGE_KEY = 'codeword_avatar';

function readSavedAvatar(): string | null {
  try {
    return sanitizeAvatar(window.localStorage.getItem(AVATAR_STORAGE_KEY));
  } catch {
    return null;
  }
}

function readSavedName(): string {
  try {
    return window.localStorage.getItem(NAME_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function App() {
  const transport = useMemo(() => getRoomTransport(), []);
  const { route, goHome, goRoom, goSolo } = useHashRoute();
  const pwa = usePwaInstall();
  useGlobalButtonSounds();

  const [savedName, setSavedName] = useState<string>(readSavedName);
  const [savedAvatar, setSavedAvatar] = useState<string | null>(readSavedAvatar);
  const [soloPacks, setSoloPacks] = useState<PackId[]>(['pop_culture', 'classic']);
  const [installModalOpen, setInstallModalOpen] = useState(false);

  const persistAvatar = useCallback((avatar: string) => {
    const clean = sanitizeAvatar(avatar);
    if (!clean) return;
    setSavedAvatar(clean);
    try {
      window.localStorage.setItem(AVATAR_STORAGE_KEY, clean);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const persistName = useCallback((name: string) => {
    setSavedName(name);
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, name);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const handleCreateRoom = async (name: string, packIds: PackId[]) => {
    persistName(name);
    const { code } = await transport.createRoom(name, packIds, savedAvatar);
    goRoom(code);
  };

  const handleJoinRoom = async (code: string, name: string) => {
    persistName(name);
    await transport.joinRoom(code, name, savedAvatar);
    goRoom(code);
  };

  const handleStartSolo = (name: string, packIds: PackId[]) => {
    if (name.trim()) persistName(name.trim());
    setSoloPacks(packIds.length > 0 ? packIds : ['pop_culture', 'classic']);
    goSolo();
  };

  return (
    <div className="app-shell">
      {route.page === 'home' ? (
        <HomePage
          defaultName={savedName}
          avatar={savedAvatar}
          onAvatarChange={persistAvatar}
          transportMode={transport.mode}
          isInstalled={pwa.isInstalled}
          onOpenInstall={() => setInstallModalOpen(true)}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onStartSolo={handleStartSolo}
        />
      ) : route.page === 'solo' ? (
        <SoloSandboxPage
          initialPacks={soloPacks}
          playerName={savedName}
          playerAvatar={savedAvatar}
          onExitHome={goHome}
        />
      ) : (
        <RoomPage
          key={route.code}
          code={route.code}
          transport={transport}
          savedName={savedName}
          savedAvatar={savedAvatar}
          onSaveName={persistName}
          onSaveAvatar={persistAvatar}
          onExitHome={goHome}
        />
      )}

      {installModalOpen && (
        <PwaInstallModal
          canPromptNative={pwa.canPromptNative}
          isIos={pwa.isIos}
          isInstalled={pwa.isInstalled}
          onTriggerNative={pwa.triggerNativeInstall}
          onClose={() => setInstallModalOpen(false)}
        />
      )}
    </div>
  );
}
